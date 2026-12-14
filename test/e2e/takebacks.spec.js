import { test, expect } from '@playwright/test';
import { move, seed, savedGame, stored, waitState } from './helpers.js';

test('Computer remembers Takebacks, but a running game keeps its own rule', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('./?debugsafe=59,34');
  await page.click('#tab-solo');
  const option = page.getByRole('switch', { name: /Takebacks/ });
  await expect(option).toBeChecked();
  await page.click('#tab-duo');
  await expect(option).toBeHidden();
  await page.click('#tab-solo');
  await expect(page.locator('#solo-setup #color-field')).toBeVisible();
  await option.uncheck();
  await expect(page.locator('#play-sub')).toContainText('Takebacks off');
  await page.reload();
  await expect(page.locator('#play')).toHaveAccessibleName(/Takebacks off/);
  await page.click('#play');
  await waitState(page, 'player');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  const saved = await stored(page);
  expect(saved).toMatchObject({ schema: 7, data: { takebacks: false } });
  await expect(page.locator('#btn-undo')).toBeHidden();
  await expect(page.locator('#btn-hint')).toBeEnabled();
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-solo');
  await expect(option).not.toBeChecked();
  await option.check();
  await page.reload();
  await waitState(page, 'player');
  await expect(page.locator('#btn-undo')).toBeHidden();
  await page.evaluate(() => document.getElementById('btn-undo').dispatchEvent(new Event('click')));
  expect((await stored(page)).data.moves).toEqual(saved.data.moves);
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await page.click('#over-board');
  await expect(page.locator('#btn-undo')).toBeHidden();
  await page.click('#show-result');
  await page.click('#over-rematch');
  await waitState(page, 'player');
  await move(page, 'd2', 'd4');
  await waitState(page, 'player');
  await page.click('#btn-undo');
  expect((await stored(page)).data.moves).toEqual([]);
});

test('a game from before the switch still allows undo with the new preference off', async ({ page }) => {
  await seed(page, savedGame({ moves: ['e2e4','e7e5'] }), {
    'neutrochess:v1:settings': JSON.stringify({ schema: 1, data: { takebacks: false } }),
  });
  await page.goto('./');
  await page.click('#btn-undo');
  expect((await stored(page)).data.moves).toEqual([]);
});
