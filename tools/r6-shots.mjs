// REVIEW.md rank 6 before/after stills (DECISIONS §28): a finished game reviewed at your mistake (3.a3?, letting 2...Qg5??
// go), then, where the build has Try again, the try (the position before it) and an accepted move. Playwright WebKit,
// 2D board (flat, so exact), 393x852 at 3x with the iPhone 14 Pro's 59/34 pt insets.
//   node tools/r6-shots.mjs <site URL> <output prefix>     writes <prefix>-review.jpg, and -try.jpg and -right.jpg if it can
import { webkit } from 'playwright';
import { move } from '../test/e2e/helpers.js';

const [url = 'http://localhost:4173/neutrochess/', out = 'r6'] = process.argv.slice(2);
const at = url + (url.includes('?') ? '&' : '?') + 'debugsafe=59,34';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'shots', at: 0, data });
const game = { id: 'shots', opp: 'ofori', color: 'w', chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, hints: 0, undos: 0, startedAt: 1, endedAt: 2 };
const browser = await webkit.launch();
try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await context.addInitScript((keys) => { if (!localStorage.length) for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v); }, {
    'neutrochess:v1:game': env(game), 'neutrochess:v1:settings': env({ sound: false }), 'neutrochess:v1:view': env({ view: '2d' }),
  });
  const page = await context.newPage();
  await page.goto(at);
  await page.click('#continue-game');
  await page.waitForSelector('#moves .san[data-ply="5"] .mk', { timeout: 60000 });
  await page.click('#moves .san[data-ply="5"]');
  const has = await page.locator('#btn-try').count();
  if (has) await page.waitForSelector('#btn-try:not([disabled])', { timeout: 30000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}-review.jpg`, type: 'jpeg', quality: 85 });
  if (has) {
    await page.click('#btn-try');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}-try.jpg`, type: 'jpeg', quality: 85 });
    await move(page, 'c1', 'g5');
    await page.waitForFunction(() => /that's it|works too/.test(document.getElementById('opp-say').textContent), null, { timeout: 15000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}-right.jpg`, type: 'jpeg', quality: 85 });
  }
} finally {
  await browser.close();
}
