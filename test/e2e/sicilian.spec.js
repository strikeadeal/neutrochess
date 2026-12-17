import { test, expect } from '@playwright/test';
import { seed, savedGame } from './helpers.js';

// The same position after 5…g6 occurs in both lessons.
const moves = ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'g7g6'];
for (const [color, name, variation, id] of [
  ['w', 'White', 'Yugoslav Attack', 'yugoslav'],
  ['b', 'Black', 'Dragon', 'dragon'],
]) {
  test(`the Sicilian report opens the ${variation} as ${name}`, async ({ page }) => {
    await seed(page, savedGame({ moves, color, result: { result: '0-1', reason: 'resign' }, endedAt: 1 }));
    await page.goto('./?debugsafe=59,34');
    await page.click('#continue-game');
    await page.click('#btn-options');
    await page.click('#opt-report');
    await expect(page.locator('#report-course-name')).toHaveText(variation);
    await expect(page.locator('#report-course-sub')).toHaveText(`Open the Sicilian Defence course (for ${name})`);
    await page.click('#report-course');
    const match = page.locator(`#cs-${color} + ul [data-line="${id}"]`);
    await expect(match).toBeInViewport();
    await expect(match).toHaveAccessibleName(new RegExp('^From your game.*Play as ' + name));
    await match.click();
    await expect(page.locator('#me-name')).toHaveText('You · ' + name);
    expect(await page.evaluate(() => window.__nc.course())).toMatchObject({ line: id, flipped: color === 'b' });
  });
}
