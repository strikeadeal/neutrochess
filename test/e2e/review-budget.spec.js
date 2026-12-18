import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState } from './helpers.js';

test('live feedback, report and Try again agree on the same queen blunder', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa', color: 'b', chose: 'b', feedback: true, evalBar: true,
    moves: ['e2e4', 'e7e5', 'g1f3'] }));
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'd8', 'h4');
  await expect(page.locator('#feedback > span').first()).toHaveText('2… Qh4 Blunder', { timeout: 30000 });
  const san = page.locator('#moves .san[data-ply="4"]');
  const label = await san.getAttribute('aria-label');
  expect(label).toContain('queen to h4, blunder');
  await waitState(page, 'player');
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await page.click('#over-review');
  await expect(page.locator('#report-status')).toHaveText(/^Accuracy is how close/, { timeout: 30000 });
  await expect(page.locator('#report-rows tr').filter({ hasText: 'Blunder' }).locator('td').first()).toHaveText('1');
  await page.click('#report-start');
  await expect(san).toHaveAttribute('aria-label', label);
  await san.click();
  await page.click('#btn-try');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than Qh4.');
  await move(page, 'd8', 'h4');
  await expect(page.locator('#opp-say')).toHaveText('Qh4 is the move from the game. Try again.');
});
