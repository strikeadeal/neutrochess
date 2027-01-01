import { test, expect } from '@playwright/test';
import { seed, savedGame } from './helpers.js';

// A game's report opens the lesson for the colour you played. Each position here is in a line of both colours.
const DRAGON = 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6';
const SCANDI = 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c7c6 f1c4 c8f5';
for (const [course, color, line, id, moves] of [
  ['Sicilian Defence', 'w', 'Yugoslav Attack', 'yugoslav', DRAGON],
  ['Sicilian Defence', 'b', 'Dragon', 'dragon', DRAGON],
  ['Scandinavian Defence', 'w', 'Against 3…Qa5', 'vs-qa5', SCANDI],
  ['Scandinavian Defence', 'b', '2…Qxd5, 3…Qa5', 'qa5', SCANDI],
]) {
  const name = color === 'w' ? 'White' : 'Black';
  test(`the ${course} report opens “${line}” as ${name}`, async ({ page }) => {
    await seed(page, savedGame({ moves: moves.split(' '), color, result: { result: '0-1', reason: 'resign' }, endedAt: 1 }));
    await page.goto('./?debugsafe=59,34');
    await page.click('#continue-game');
    await page.click('#btn-options');
    await page.click('#opt-report');
    await expect(page.locator('#report-course-name')).toHaveText(line);
    await expect(page.locator('#report-course-sub')).toHaveText(`Open the ${course} course (for ${name})`);
    await page.click('#report-course');
    const match = page.locator(`#cs-${color} + ul [data-line="${id}"]`);
    await expect(match).toBeInViewport();
    await expect(match).toHaveAccessibleName(new RegExp('^From your game.*Play as ' + name));
    await match.click();
    await expect(page.locator('#me-name')).toHaveText('You · ' + name);
    expect(await page.evaluate(() => window.__nc.course())).toMatchObject({ line: id, flipped: color === 'b' });
  });
}
