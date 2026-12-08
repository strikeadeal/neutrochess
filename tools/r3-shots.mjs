// Plan marks and file promotion at iPhone 14 Pro dimensions.
//   node tools/r3-shots.mjs <site URL> <output prefix>     writes <prefix>-marks.jpg and <prefix>-promotion.jpg
import { webkit } from 'playwright';
import { move } from '../test/e2e/helpers.js';

const [url = 'http://localhost:4173/neutrochess/', out = 'r3'] = process.argv.slice(2);
const at = url + (url.includes('?') ? '&' : '?') + 'debugsafe=59,34';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'shots', at: 0, data });
const game = (fen) => ({ id: 'shots', opp: 'neutro', color: 'w', chose: 'w', fen, moves: [], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null });
const browser = await webkit.launch();
async function shot(name, fen, act) {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await context.addInitScript((keys) => { if (!localStorage.length) for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v); }, {
    'neutrochess:v1:game': env(game(fen)), 'neutrochess:v1:settings': env({ sound: false }),
  });
  const page = await context.newPage();
  await page.goto(at);
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  await page.waitForTimeout(800);
  await act(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}-${name}.jpg`, type: 'jpeg', quality: 85 });
  await context.close();
}
try {
  await shot('marks', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', async (page) => {
    await page.click('#btn-plan');
    for (const n of ['d4', 'e4']) { await page.focus(`#squares .sq[aria-label^="${n}"]`); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); }
  });
  await shot('promotion', 'k7/7P/8/8/8/8/8/K7 w - - 0 1', (page) => move(page, 'h7', 'h8'));
} finally {
  await browser.close();
}
