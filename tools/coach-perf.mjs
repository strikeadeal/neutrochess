// From your move to what the coach says about it, and to her reply, against Move feedback in the build before (DECISIONS.md#coach).
// The same twelve positions against Marco's setting, and how quickly Options opens while the engines are busy. Alternate the builds:
//   for i in 1 2 3; do BASE_URL=<main> taskset -c 0,1 node tools/coach-perf.mjs --before; BASE_URL=<this> taskset -c 0,1 node tools/coach-perf.mjs; done
// Playwright WebKit on two CPUs is a proxy, not A16 or ProMotion.
import * as playwright from 'playwright';

const before = process.argv.includes('--before'), base = process.env.BASE_URL || 'http://localhost:4173/neutrochess/';
const K = 'neutrochess:v1:', START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const OPEN = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'd2d3', 'g8f6', 'c1g5', 'h7h6', 'g5h4', 'd7d6', 'b1c3', 'g7g5', 'h4g3', 'c8g4', 'h2h3', 'g4h5', 'c3d5', 'f6d5', 'c4d5', 'd8f6', 'c2c3', 'e8c8'];
// your move at each even ply of that game, as White: what is seeded, and what is played
const PLAYS = Array.from({ length: 12 }, (_, i) => ({ moves: OPEN.slice(0, 2 * i), move: OPEN[2 * i] }));
const stats = (v) => { v = v.filter((x) => x != null).sort((a, b) => a - b); const at = (p) => Math.round(v[Math.ceil(v.length * p) - 1]); return v.length ? { n: v.length, median: at(0.5), p90: at(0.9), max: at(1) } : { n: 0 }; };

const browser = await playwright[process.env.BROWSER || 'webkit'].launch();
const verdict = [], reply = [], busy = [];
for (const { moves, move } of PLAYS) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const g = { id: 'p', color: 'w', chose: 'w', fen: START, moves, result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: true };
  await page.addInitScript((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, before
    ? { [`${K}settings`]: env({ sound: false }), [`${K}game`]: env({ ...g, opp: 'marco' }) }
    : { [`${K}settings`]: env({ sound: false, mode: 'coach', withCoach: true }), [`${K}coach-game`]: env({ ...g, mode: 'coach', opp: 'bea', plays: 'marco', hi: '', said: {}, slips: [], stop: null }, 8) });
  await page.goto(base);
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  await page.waitForTimeout(3000 + 500 * moves.length); // the earlier moves are checked first, as they would be in a game
  const at = (n) => page.locator(`#squares .sq[aria-label="${n}"], #squares .sq[aria-label^="${n},"]`);
  await page.evaluate(([n, sel]) => {
    const T = window.__t = {}, seen = document.querySelector(sel)?.textContent;
    document.querySelector('#board').addEventListener('pointerup', (e) => { T.tap = e.timeStamp; }, true);
    const look = () => {
      const now = performance.now(), said = document.querySelector(sel)?.textContent || '';
      if (T.verdict == null && said !== seen && !/Looking/.test(said) && /Book|Best|Excellent|Good|Inaccuracy|Mistake|Missed|Blunder|Brilliant|Great/i.test(said)) T.verdict = now;
      if (T.reply == null && document.querySelectorAll('#moves .san').length >= n + 2) T.reply = now;
    };
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  }, [moves.length, before ? '#feedback' : '#coach-head']);
  await at(move.slice(0, 2)).tap();
  await at(move.slice(2, 4)).tap();
  // a tap while both engines work: from the finger to the first frame with the sheet on its way
  await page.evaluate(() => document.querySelector('#btn-options').addEventListener('click', (e) => requestAnimationFrame(() => { window.__t.busy = performance.now() - e.timeStamp; }), { once: true }));
  await page.tap('#btn-options');
  await page.waitForSelector('#sheet-options.open');
  await page.locator('#sheet-options [data-close]').tap();
  await page.waitForFunction(() => window.__t.reply != null || window.__nc.coach?.()?.stopped, null, { timeout: 30000 });
  await page.waitForFunction(() => window.__t.verdict != null, null, { timeout: 30000 }).catch(() => {});
  const t = await page.evaluate(() => window.__t);
  verdict.push(t.verdict == null ? null : t.verdict - t.tap); reply.push(t.reply == null ? null : t.reply - t.tap); busy.push(t.busy);
  await ctx.close();
}
console.log(JSON.stringify({ build: before ? 'before' : 'coach', verdict: stats(verdict), reply: stats(reply), tapWhileBusy: stats(busy), replyBeforeVerdict: verdict.filter((v, i) => v != null && reply[i] != null && reply[i] < v).length }));
await browser.close();
