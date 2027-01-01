import { test, expect } from '@playwright/test';
import { seed, savedGame } from './helpers.js';

// A game's report opens the lesson for the colour you played. Each position here is in a line of both colours.
const DRAGON = 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6';
const SCANDI = 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c7c6 f1c4 c8f5';
const QGD = 'f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 b7b6'; // the rest of one Queen's Gambit Declined, after each move order
for (const [course, color, line, id, moves] of [
  ['Sicilian Defence', 'w', 'Yugoslav Attack', 'yugoslav', DRAGON],
  ['Sicilian Defence', 'b', 'Dragon', 'dragon', DRAGON],
  ['Scandinavian Defence', 'w', 'Against 3…Qa5', 'vs-qa5', SCANDI],
  ['Scandinavian Defence', 'b', '2…Qxd5, 3…Qa5', 'qa5', SCANDI],
  // One position by …d5 first and by …Nf6 first (#123). It's the Nimzo-Indian course's only when 3.Nf3 avoided …Bb4.
  ['Queen’s Gambit', 'w', 'Exchange, 4.cxd5', 'exchange', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3 ' + QGD],
  ['Queen’s Gambit', 'b', 'Declined, 4.Bg5', 'bg5', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3 ' + QGD],
  ['Queen’s Gambit', 'w', 'Exchange, 4.cxd5', 'exchange', 'd2d4 g8f6 c2c4 e7e6 b1c3 d7d5 g1f3 ' + QGD],
  ['Nimzo-Indian Defence', 'b', '3.Nf3: a Queen’s Gambit Declined', 'qgd', 'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 ' + QGD],
]) {
  const name = color === 'w' ? 'White' : 'Black';
  test(`the ${course} report opens “${line}” as ${name}${moves.startsWith('d2d4 g8f6') ? ' after 1…Nf6' : ''}`, async ({ page }) => {
    await seed(page, savedGame({ moves: moves.split(' '), color, result: { result: '0-1', reason: 'resign' }, endedAt: 1 }));
    await page.goto('./?debugsafe=59,34');
    await page.click('#continue-game');
    await page.click('#btn-options');
    await page.click('#opt-report');
    await expect(page.locator('#report-course-name')).toHaveText(line);
    await expect(page.locator('#report-course-sub')).toHaveText(`Open the ${course} course` + (id === 'qgd' ? '' : ` (for ${name})`));
    await page.click('#report-course');
    const match = page.locator(`#cs-${color} + ul [data-line="${id}"]`);
    await expect(match).toBeInViewport();
    await expect(match).toHaveAccessibleName(new RegExp('^From your game.*Play as ' + name));
    await match.click();
    await expect(page.locator('#me-name')).toHaveText('You · ' + name);
    expect(await page.evaluate(() => window.__nc.course())).toMatchObject({ line: id, flipped: color === 'b' });
  });
}
