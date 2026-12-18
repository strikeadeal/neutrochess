// The paired coach probe from review/2026-12-flagship/EVIDENCE.md#timing-protocol, kept so it can be repeated.
// Two builds served side by side; Linux WebKit; run under `taskset -c 0,1`. A proxy, not A16 or ProMotion.
//   taskset -c 0,1 node tools/coach-probe.mjs http://localhost:4274/neutrochess/ http://localhost:4275/neutrochess/ > out.jsonl
// Per trial: launch (navigation start to the g1 tap), highlight (tap to .sq.sel and .sq.tgt in the DOM), reply (first to
// second move in the list, pacing included), caption (move to any #feedback text) and verdict (move to a category icon).
import { webkit } from 'playwright';

const [A, B] = process.argv.slice(2);
const FEN = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2';
const ROUNDS = Number(process.env.ROUNDS || 4);
const env = (data, schema) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const browser = await webkit.launch();

async function trial(base, opp, feedback) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const game = { id: `g-probe-${Date.now()}`, opp, color: 'w', chose: 'w', fen: FEN, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null, feedback, evalBar: false };
  await page.addInitScript(([g, s]) => {
    Math.random = () => 0.5;
    localStorage.setItem('neutrochess:v1:settings', s);
    localStorage.setItem('neutrochess:v1:game', g);
    const t = window.probe = {};
    addEventListener('pointerdown', (e) => { if (t.down == null) t.down = e.timeStamp; }, true);
    new MutationObserver(() => {
      const now = performance.now();
      if (t.down != null && t.highlight == null && document.querySelector('.sq.sel') && document.querySelector('.sq.tgt')) t.highlight = now - t.down;
      const n = document.querySelectorAll('#moves .san').length;
      if (n >= 1 && t.move == null) t.move = now;
      if (n >= 2 && t.reply == null) t.reply = now - t.move;
      const fb = document.getElementById('feedback');
      if (t.move != null && fb && fb.textContent.trim() && t.caption == null) t.caption = now - t.move;
      if (t.move != null && fb && fb.querySelector('.kdot') && t.verdict == null) t.verdict = now - t.move;
    }).observe(document, { subtree: true, childList: true, attributes: true });
  }, [env(game, ['femi', 'margit', 'joon'].includes(opp) ? 4 : 1), env({ sound: false, evalBar: false, feedback }, 1)]);
  await page.goto(`${base}?debugsafe=59,34`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 30000 });
  await page.tap('.sq[aria-label^="g1"]');
  const launch = await page.evaluate(() => window.probe.down);
  await page.waitForFunction(() => window.probe.highlight != null);
  await page.waitForTimeout(1500);
  await page.tap('.sq[aria-label^="f3"]');
  await page.waitForFunction((fb) => window.probe.reply != null && (!fb || window.probe.verdict != null), feedback, { timeout: 30000 });
  const t = await page.evaluate(() => window.probe);
  await ctx.close();
  return { build: base, opp, feedback, launch: Math.round(launch), highlight: t.highlight, reply: Math.round(t.reply), caption: t.caption == null ? null : Math.round(t.caption), verdict: t.verdict == null ? null : Math.round(t.verdict) };
}

for (let r = 0; r < ROUNDS; r++) {
  for (const opp of ['femi', 'neutro']) for (const feedback of [false, true]) {
    for (const base of r % 2 ? [B, A] : [A, B]) console.log(JSON.stringify({ round: r, ...(await trial(base, opp, feedback)) }));
  }
}
await browser.close();
