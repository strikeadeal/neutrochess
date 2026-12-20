import { test, expect } from '@playwright/test';
import { openResult } from './rating-game.js';
import { seed, savedGame } from './helpers.js';
import { gameRating } from '../../src/rating.js';

test('a checked game reopens offline with Black first, both ranges spoken and the actions pinned', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  const history = await openResult(page, './?debugsafe=59,34');
  const { g, s } = Object.values(JSON.parse(history).data.games)[0];
  const [white, black] = gameRating(g, s).ranges.map(range => range.join(' to '));
  expect([white, black]).toEqual(['1150 to 2050', '950 to 1850']);
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: you/);
  await page.context().setOffline(true);
  await page.evaluate(() => document.documentElement.style.fontSize = '28px');
  await page.click('#over-review');
  const section = page.locator('#game-rating');
  await expect(section.locator('dt')).toHaveText(['You', 'Aiko']);
  await expect(section.locator('dd')).toHaveText([black, white]);
  await expect(section).toContainText('Lichess rapid');
  await expect(section).toContainText('106 of 134 human ratings');
  await expect(section).toContainText('Computer play may differ');
  const spoken = await section.ariaSnapshot();
  expect(spoken).toContain(black);
  expect(spoken).toContain(white);
  const start = page.locator('#report-start');
  await page.locator('#sheet-report').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const box = await start.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(818);
  const body = page.locator('#sheet-report .report-body');
  expect(await body.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await body.evaluate(el => el.scrollTop = el.scrollHeight);
  await expect(page.locator('#report-rows tr').last()).toBeInViewport();
  expect(await start.boundingBox()).toEqual(box);
  await start.click();
  await expect(page.locator('#sheet-report')).not.toHaveClass(/open/);
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:history'))).toBe(history);
});

test('two players keep White first, with their own names and the same comparison', async ({ page }) => {
  const history = await openResult(page, './', { mode: 'duo', players: { w: 'Sam', b: 'Jo' } });
  const { g, s } = Object.values(JSON.parse(history).data.games)[0];
  await page.click('#over-review');
  await expect(page.locator('#game-rating dt')).toHaveText(['Sam', 'Jo']);
  await expect(page.locator('#game-rating dd')).toHaveText(gameRating(g, s).ranges.map(range => range.join(' to ')));
  await expect(page.locator('#game-rating')).not.toContainText('Computer');
});

test('help withholds both ranges and leaves accuracy and counts alone', async ({ page }) => {
  await openResult(page, './', { feedback: true });
  await page.click('#over-review');
  await expect(page.locator('#game-rating')).toContainText('No estimate for games with help');
  await expect(page.locator('#game-rating dd')).toHaveCount(0);
  await expect(page.locator('#report-rows tr')).toHaveCount(11);
});

test('an open report waits for the check and explains a short mate', async ({ page }) => {
  await seed(page, savedGame({ moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
    result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() }));
  const { promise, resolve } = Promise.withResolvers();
  await page.route('**/stockfish/**', async route => { await promise; await route.continue(); });
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#btn-options');
  await page.click('#opt-report');
  await expect(page.locator('#report-status')).toContainText('Checking');
  await expect(page.locator('#game-rating')).toBeHidden();
  resolve();
  await expect(page.locator('#game-rating')).toContainText('Too few close decisions', { timeout: 30000 });
  await expect(page.locator('#game-rating dd')).toHaveCount(0);
});
