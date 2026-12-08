// REVIEW.md rank 8 before/after stills (DECISIONS §29): in check after 1.e4 e5 2.f3? Qh4+, with move feedback on, the
// knight is tapped and then c3, a knight move that doesn't answer the check. Playwright WebKit, 2D board (flat, so exact),
// 393x852 at 3x with the iPhone 14 Pro's 59/34 pt insets.
//   node tools/r8-shots.mjs <site URL> <output prefix>     writes <prefix>.jpg
import { webkit } from 'playwright';
import { move } from '../test/e2e/helpers.js';

const [url = 'http://localhost:4173/neutrochess/', out = 'r8'] = process.argv.slice(2);
const at = url + (url.includes('?') ? '&' : '?') + 'debugsafe=59,34';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'shots', at: 0, data });
const game = { id: 'shots', opp: 'rosa', color: 'w', chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e2e4', 'e7e5', 'f2f3', 'd8h4'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: true };
const browser = await webkit.launch();
try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await context.addInitScript((keys) => { if (!localStorage.length) for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v); }, {
    'neutrochess:v1:game': env(game), 'neutrochess:v1:settings': env({ sound: false }), 'neutrochess:v1:view': env({ view: '2d' }),
  });
  const page = await context.newPage();
  await page.goto(at);
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  await page.waitForTimeout(800);
  await move(page, 'b1', 'c3');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}.jpg`, type: 'jpeg', quality: 85 });
} finally {
  await browser.close();
}
