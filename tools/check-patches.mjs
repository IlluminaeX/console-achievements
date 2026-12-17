// Run after a Steam update:  node tools/check-patches.mjs
// Tests every patch in backend/main.lua against Steam's steamui chunk files and
// reports which hooks still match. Patches that say "NO MATCH" need their regexes updated.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const lua = fs.readFileSync(path.join(here, '..', 'backend', 'main.lua'), 'utf8').replace(/\r\n/g, '\n');
const steamui = process.argv[2] || path.join(here, '..', '..', '..', '..', 'steamui');
const files = fs.readdirSync(steamui).filter(f => /^(sp|chunk~[0-9a-f]+)\.js$/.test(f));
const entries = [...lua.matchAll(/file = \[\[(.*?)\]\],\nfind = \[\[(.*?)\]\],\ntransforms = \{([\s\S]*?)\n\},\n\},/g)];
const names = ['setOverlayMonitor', 'queueBlocked', 'TestAchievement', 'ProcessNotification', 'displayAlone',
  'PlayNotificationSound', 'AchievementToast', 'desktopSize (window)', 'desktopSize (height)', 'desktopPosition'];
const data = files.map(f => [f, fs.readFileSync(path.join(steamui, f), 'utf8')]);
let bad = 0;
entries.forEach((e, i) => {
  const fileRe = new RegExp(e[1]), find = new RegExp(e[2]);
  const hits = [];
  for (const [f, c] of data) {
    if (!fileRe.test(f)) continue;
    const m = find.exec(c);
    if (!m) continue;
    const ok = [...e[3].matchAll(/match = \[\[(.*?)\]\]/g)].every(t => new RegExp(t[1]).test(m[0]));
    hits.push(f + (ok ? '' : ' (find ok, transform FAILS)'));
  }
  const good = hits.length && hits.every(h => !h.includes('FAILS'));
  if (!good) bad++;
  console.log((good ? 'OK       ' : 'BROKEN   ') + (names[i] || 'patch ' + (i + 1)) + '  ' + (hits.join(', ') || 'NO MATCH'));
});
console.log(bad ? `\n${bad} patch(es) need attention.` : '\nAll patches match the current Steam files.');
