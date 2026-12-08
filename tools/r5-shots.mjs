// REVIEW.md rank 5 before/after stills (DECISIONS §26): a finished game stepped back in review (where Play here is), and
// Home with the import sheet when the build has one. Playwright WebKit, 2D board (flat, so exact), 393x852 at 3x with
// the iPhone 14 Pro's 59/34 pt insets.
//   node tools/r5-shots.mjs <site URL> <output prefix>     writes <prefix>-review.jpg, <prefix>-home.jpg (and -import.jpg)
import { webkit } from 'playwright';

const [url = 'http://localhost:4173/neutrochess/', out = 'r5'] = process.argv.slice(2);
const at = url + (url.includes('?') ? '&' : '?') + 'debugsafe=59,34';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'shots', at: 0, data });
const game = {
  id: 'shots', opp: 'rosa', color: 'w', chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5', 'd7d5', 'e4d5', 'f6d5', 'g5f7'],
  result: { result: '0-1', reason: 'resign' }, hints: 0, undos: 0, startedAt: 1, endedAt: 2,
};
const shot = (page, name) => page.screenshot({ path: `${out}-${name}.jpg`, type: 'jpeg', quality: 85 });
const browser = await webkit.launch();
try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await context.addInitScript((keys) => { if (!localStorage.length) for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v); }, {
    'neutrochess:v1:game': env(game), 'neutrochess:v1:settings': env({ sound: false }), 'neutrochess:v1:view': env({ view: '2d' }),
  });
  const page = await context.newPage();
  await page.goto(at);
  await page.waitForSelector('#home.open'); // a finished game: launch opens Home
  await page.waitForTimeout(400);
  await shot(page, 'home');
  if (await page.locator('#go-import').count()) {
    await page.click('#go-import');
    await page.fill('#import-text', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 *');
    await page.waitForTimeout(400);
    await shot(page, 'import');
    await page.keyboard.press('Escape');
  }
  await page.click('#continue-game'); // the last game
  await page.waitForFunction(() => !document.getElementById('home').classList.contains('open'));
  await page.click('#moves .san[data-ply="9"]'); // review: after 5. exd5, before Black recaptures
  await page.waitForTimeout(600);
  await shot(page, 'review');
} finally {
  await browser.close();
}
