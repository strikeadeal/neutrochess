// Puzzles tab tap-to-paint with a full 50-game history (checks padded to 80 plies), Linux WebKit.
// From the repository root: taskset -c 0,1 node review/2026-12-flagship/fixes/3/puzzles-tab-probe.mjs <main url> <branch url> ...
import { webkit } from 'playwright';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'x', at: Date.now(), data });
const pad = (a, n) => Array.from({ length: n }, (_, i) => a[i % a.length]);
const S = {"evals":[29,12,-2,3,965,-56,228],"best":["d2d4","d7d5","g1f3","b8c6","c1g5","g5e7","f3e5"],"second":[32,9,-2,-9,923,-100,74],"book":[false,true,true,false,false,false,false],"checked":{"5":{"best":"c1g5","sb":916}}};
const s = { ...S, evals: [...S.evals, ...pad([40, -30], 74)], best: [...S.best, ...pad(['e2e4', 'e7e5'], 74)], second: [...S.second, ...pad([20, -20], 74)], book: [...S.book, ...pad([false], 74)] };
const games = {};
for (let i = 0; i < 50; i++) games['g' + i] = { at: Date.now() - i * 1000, s, g: { id: 'g' + i, opp: 'ofori', color: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now() } };
const hist = env({ games });
console.log('history bytes', hist.length);
const b = await webkit.launch();
for (const url of process.argv.slice(2)) {
  const t = [];
  for (let r = 0; r < 9; r++) {
    const p = await b.newPage({ viewport: { width: 393, height: 852 } });
    await p.goto(url); await p.evaluate((h) => { localStorage.setItem('neutrochess:v1:history', h); }, hist); await p.reload();
    await p.waitForSelector('#tab-puzzle');
    await p.waitForTimeout(500);
    t.push(await p.evaluate(() => new Promise((res) => { const s = performance.now(); document.querySelector('#tab-puzzle').click(); requestAnimationFrame(() => requestAnimationFrame(() => res(performance.now() - s))); })));
    if (r === 0) console.log(url, 'row', await p.locator('#pz-mine-sub').textContent().catch(() => '-'));
    await p.close();
  }
  t.sort((a, b) => a - b); console.log(url, 'median', t[4].toFixed(1), 'max', t[8].toFixed(1));
}
await b.close();
