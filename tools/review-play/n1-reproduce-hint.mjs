// Run npm ci, npx playwright install webkit, npm run build, then npm run serve in another terminal.
// node tools/reproduce-hint.mjs [site URL]. A temporary browser profile isolates the two clients.
import assert from 'node:assert/strict';
import { webkit } from '@playwright/test';
import { startGame } from '../../test/e2e/helpers.js';

const url = process.argv[2] || 'http://localhost:4173/neutrochess/?debugsafe=59,34';
const browser = await webkit.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 393, height: 852 }, deviceScaleFactor: 3,
    isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  const active = await context.newPage();
  const sibling = await context.newPage();
  const hintCount = () => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.hints;
  await active.goto(url);
  await startGame(active);
  await sibling.goto(url);
  await sibling.waitForSelector('#btn-hint');
  await sibling.evaluate(() => {
    window.hintWasSaved = new Promise(resolve => {
      addEventListener('storage', function changed(event) {
        if (event.key === 'neutrochess:v1:game' && JSON.parse(event.newValue)?.data.hints === 1) {
          removeEventListener('storage', changed);
          resolve(true);
        }
      });
    });
  });
  await active.click('#btn-hint');
  await sibling.waitForFunction(() => window.hintWasSaved);
  assert.equal(await active.evaluate(hintCount), 1);
  await sibling.goto('about:blank');
  assert.equal(await active.evaluate(hintCount), 1, 'Leaving a second tab must preserve the hint count');
} finally {
  await browser.close();
}
