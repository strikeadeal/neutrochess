// Puzzles tab tap-to-paint with 1,000 first tries saved (a third missed), Linux WebKit.
// From the repository root: taskset -c 0,1 node review/2026-12-flagship/fixes/4/puzzles-tab-probe.mjs <main url> <branch url> ...
import { webkit } from 'playwright';
import { readFileSync } from 'node:fs';
import { parseSet } from '../../../../src/puzzle.js';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'x', at: Date.now(), data });
const set = parseSet(readFileSync(new URL('../../../../src/puzzles.txt', import.meta.url), 'utf8'));
const att = Object.fromEntries(set.slice(0, 1000).map((p, i) => [p.id, [Date.now() - 864e5 + i, [1, 0.5, 0][i % 3], p.rating]]));
const puzzles = env({ att, daily: {} }); // Any theme: every first try counted
console.log('attempts bytes', puzzles.length);
const b = await webkit.launch();
for (const url of process.argv.slice(2)) {
  const t = [];
  for (let r = 0; r < 9; r++) {
    const p = await b.newPage({ viewport: { width: 393, height: 852 } });
    await p.goto(url); await p.evaluate((a) => { localStorage.setItem('neutrochess:v1:puzzles', a); }, puzzles); await p.reload();
    await p.waitForSelector('#tab-puzzle'); await p.waitForTimeout(500);
    t.push(await p.evaluate(() => new Promise((res) => { const s = performance.now(); document.querySelector('#tab-puzzle').click(); requestAnimationFrame(() => requestAnimationFrame(() => res(performance.now() - s))); })));
    if (r === 0) console.log(url, 'line', await p.locator('#pz-tries-text').textContent().catch(() => '-'));
    await p.close();
  }
  t.sort((a, b) => a - b); console.log(url, 'median', t[4].toFixed(1), 'max', t[8].toFixed(1));
}
await b.close();
