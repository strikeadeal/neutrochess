// The review's budget (DECISIONS.md#review-budget): move feedback during play, the report after it and Try again give
// one verdict on one move. Feedback and the report read the same search of the same position; Try again offers the
// move only once its own deeper check confirms it, and accepts the move feedback named as better.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState } from './helpers.js';
import { Position } from '../../src/chess.js';

const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
const san = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);
const fb = (page, i) => page.locator(`#feedback > span:nth-child(${i})`);

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

test('feedback, the report and Try again agree on 2…Qh4: a blunder, with the same better move', async ({ page }) => {
  test.setTimeout(180000);
  // 1.e4 e5 2.Nf3, you play Black against Rosa with move feedback on.
  await seed(page, savedGame({ opp: 'rosa', color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3'], feedback: true }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'd8', 'h4');
  await expect(fb(page, 1)).toHaveText('2… Qh4 Blunder', { timeout: 30000 });
  const better = (await fb(page, 2).textContent()).split(' ')[0];
  const live = await san(page, 4).getAttribute('aria-label');
  expect(live).toMatch(/^Move 2, black: queen to h4, blunder\. Better was .+\.$/);

  // Resign after Rosa's reply: the review finishes the game's check.
  await waitState(page, 'player');
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: you \d+\.\d%, Rosa \d+\.\d%\.$/, { timeout: 120000 });

  // The report: the same label on the move, and it's your one Blunder (your other move, 1…e5, is book).
  await expect(san(page, 4)).toHaveAttribute('aria-label', live);
  await page.click('#over-review');
  const rows = page.locator('#report-rows tr');
  await expect(rows.nth(10).locator('th')).toHaveText('Blunder');
  await expect(rows.nth(10).locator('td').first()).toHaveText('1');
  await expect(rows.nth(6).locator('th')).toHaveText('Book move');
  await expect(rows.nth(6).locator('td').first()).toHaveText('1');
  await page.keyboard.press('Escape');

  // Try again: offered (its deeper check confirms the blunder), the game's move is wrong and feedback's better move right.
  await san(page, 4).click();
  await expect(page.locator('#opp-say')).toHaveText(`Blunder. ${better} was better.`);
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 30000 });
  await page.click('#btn-try');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than Qh4.');
  await move(page, 'd8', 'h4');
  await expect(page.locator('#opp-say')).toHaveText('Qh4 is the move from the game. Try again.');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than Qh4.', { timeout: 5000 });
  const p = new Position();
  for (const u of ['e2e4', 'e7e5', 'g1f3']) p.make(p.moveFromUci(u));
  const u = p.uci(p.moveFromSan(better));
  await move(page, u.slice(0, 2), u.slice(2, 4));
  await expect(page.locator('#opp-say')).toHaveText(`${better}: that's it.`);
});
