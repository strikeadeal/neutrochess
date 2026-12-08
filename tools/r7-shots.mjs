// REVIEW.md rank 7 before/after stills (DECISIONS §27): a mate, the result card over it, then the final board with the
// card closed (See the board where the build has it, else a tap above the card). Playwright WebKit, 2D board (flat, so
// exact), 393x852 at 3x with the iPhone 14 Pro's 59/34 pt insets.
//   node tools/r7-shots.mjs <site URL> <output prefix>     writes <prefix>-card.jpg and <prefix>-board.jpg
import { webkit } from 'playwright';
import { move } from '../test/e2e/helpers.js';

const [url = 'http://localhost:4173/neutrochess/', out = 'r7'] = process.argv.slice(2);
const at = url + (url.includes('?') ? '&' : '?') + 'debugsafe=59,34';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'shots', at: 0, data });
const game = { id: 'shots', opp: 'pip', color: 'w', chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null };
const browser = await webkit.launch();
try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await context.addInitScript((keys) => { if (!localStorage.length) for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v); }, {
    'neutrochess:v1:game': env(game), 'neutrochess:v1:settings': env({ sound: false }), 'neutrochess:v1:view': env({ view: '2d' }),
  });
  const page = await context.newPage();
  await page.goto(at);
  await move(page, 'h5', 'f7');
  await page.waitForSelector('#sheet-over.open');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}-card.jpg`, type: 'jpeg', quality: 85 });
  if (await page.locator('#over-board').count()) await page.click('#over-board');
  else await page.locator('#scrim').click({ position: { x: 20, y: 20 } });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}-board.jpg`, type: 'jpeg', quality: 85 });
} finally {
  await browser.close();
}
