// Learn, Makogonov line of the King's Indian: tap g1 then f3 (another line of the course) and time until the note
// changes. Linux WebKit. From the repository root:
//   taskset -c 0,1 node review/2026-12-flagship/fixes/5/off-line-probe.mjs <main url> <branch url> ...
import { webkit } from 'playwright';
import { COURSES, readLine } from '../../../../src/course.js';
const kid = COURSES.find((c) => c.id === 'kid'), line = readLine(kid, kid.lines.find((l) => l.id === 'makogonov'));
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'x', at: Date.now(), data });
const course = env({ id: 'c', mode: 'course', color: 'w', fen: line.fen, moves: line.uci.slice(0, 8), result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null,
  cs: { course: 'kid', line: 'makogonov', kind: 'learn', uci: line.uci, queue: [], help: 0, missed: false, done: false, fb: null } });
const settings = env({ mode: 'course' });
const b = await webkit.launch();
for (const url of process.argv.slice(2)) {
  const t = []; let note = '';
  for (let r = 0; r < 9; r++) {
    const p = await b.newPage({ viewport: { width: 393, height: 852 } });
    await p.goto(url); await p.evaluate(([c, s]) => { localStorage.clear(); localStorage.setItem('neutrochess:v1:course', c); localStorage.setItem('neutrochess:v1:settings', s); }, [course, settings]); await p.reload();
    await p.waitForSelector('#squares .sq[aria-label^="g1"]'); await p.waitForTimeout(800);
    t.push(await p.evaluate(() => new Promise((res) => {
      const n = document.querySelector('#course-note'), before = n.textContent, s = performance.now();
      new MutationObserver(() => { if (n.textContent !== before) res(performance.now() - s); }).observe(n, { childList: true, characterData: true, subtree: true });
      for (const sq of ['g1', 'f3']) document.querySelector(`#squares .sq[aria-label^="${sq}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    })));
    note = await p.locator('#course-note').textContent();
    await p.close();
  }
  t.sort((a, b) => a - b); console.log(url, 'median', t[4].toFixed(1), 'max', t[8].toFixed(1), '|', note);
}
await b.close();
