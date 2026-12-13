// Recent games (DECISIONS.md#history, REVIEW.md December rank 1): every finished game is kept, with its review scores once
// they're checked, and reopens from Records into the same review. A reopened game is history: it never replaces the game
// in progress, never changes records or Story progress, and isn't saved.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, stored } from './helpers.js';

const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
// 2...Qg5?? hangs the queen; 3.a3? lets it go (try.spec.js). White, the player, resigns next.
const QUEEN = ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'];
const san = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);
const history = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:history') || 'null')?.data.games ?? {});
const raw = (page, keys) => page.evaluate((ks) => ks.map((k) => localStorage.getItem('neutrochess:v1:' + k)), keys);

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

async function resignQueenGame(page) {
  const g = savedGame({ opp: 'ofori', moves: QUEEN });
  await seed(page, g, SOUND_OFF);
  await page.goto('./'); // a game in progress: launch opens it
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  return g.id;
}
// The check is done (accuracy, and Try again's confirmation of 3.a3) and kept with the game.
const kept = (page, id) => expect.poll(async () => (await history(page))[id]?.s?.checked?.['5'] !== undefined, { timeout: 60000 }).toBe(true);

test('a finished game is kept with its check, and reopens from Records in review without touching the game in progress', async ({ page }) => {
  const id = await resignQueenGame(page);
  await kept(page, id);
  const h = (await history(page))[id];
  expect(h.g.moves).toEqual(QUEEN);
  expect(h.s.evals).toHaveLength(QUEEN.length + 1);

  // A relaunch: the last game's review is back at once, not checked again.
  await page.reload();
  await page.click('#continue-game');
  await page.click('#show-result');
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: you \d+\.\d%, Dr\. Ofori \d+\.\d%\.$/, { timeout: 1000 });

  // A new game, under way.
  await page.click('#over-rematch');
  await move(page, 'e2', 'e4');
  await expect.poll(async () => (await stored(page))?.data.moves.length, { timeout: 30000 }).toBe(2);
  const live = await stored(page), before = await raw(page, ['game', 'records', 'history', 'story']);

  // Records lists the resigned game; it opens on the result card, its review ready.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#go-records');
  const row = page.locator('#records-body .past').first();
  await expect(row).toHaveAttribute('aria-label', /^Your game against Dr\. Ofori: You lost, 3 moves, .+\.$/);
  await row.click();
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-title')).toHaveText('You lost');
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: you \d+\.\d%/, { timeout: 1000 });
  await page.click('#over-board');
  await expect(page.locator('#btn-undo')).toBeHidden(); // history: nothing to take back
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // back from the background: the stored game stays stored
  await expect(page.locator('#moves .san')).toHaveCount(QUEEN.length);
  await san(page, 5).click();
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 1000 }); // confirmed before, not checked again
  await page.click('#btn-try');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.');
  await san(page, 5).click(); // ends the try

  // Play here would replace the game in progress: it asks first.
  await page.click('#btn-here');
  await expect(page.locator('#sheet-abandon')).toHaveClass(/open/);
  await page.locator('#sheet-abandon [data-close]').click();
  expect(await raw(page, ['game', 'records', 'history', 'story'])).toEqual(before);

  // Home's Continue brings the game in progress back, as it was.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#continue-game'); // Home's featured row: the game in progress
  await expect(page.locator('#moves .san')).toHaveCount(2);
  expect((await stored(page)).data.id).toBe(live.data.id);
  expect(await raw(page, ['game', 'records', 'history', 'story'])).toEqual(before);
});

test('Undo after the game takes it out of Recent games until it ends again', async ({ page }) => {
  const id = await resignQueenGame(page);
  await expect.poll(async () => !!(await history(page))[id]).toBe(true);
  await page.click('#over-board');
  await page.click('#btn-undo');
  await expect.poll(async () => !!(await history(page))[id]).toBe(false);
  await page.click('#btn-options');
  await page.click('#opt-records');
  await expect(page.locator('#records-body .past')).toHaveCount(0);
  await expect(page.locator('#records-body')).toContainText('Your finished games show here');
});

test('a reopened Story game changes nothing: no ladder, record or save, and no Rematch', async ({ page }) => {
  const g = savedGame({ mode: 'story', opp: 'pip', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], color: 'b', chose: 'b', result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() - 86400000 });
  const hist = { schema: 1, rev: 1, tab: 'seed', at: 0, data: { games: { [g.id]: { at: g.endedAt, g } } } };
  await seed(page, null, { ...SOUND_OFF, 'neutrochess:v1:history': JSON.stringify(hist) });
  await page.goto('./');
  const keys = ['game', 'story-game', 'story', 'records', 'history'], before = await raw(page, keys);
  await page.click('#go-records');
  await page.locator('#records-body .past').first().click();
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-title')).toHaveText('You won');
  await expect(page.locator('#over-rematch')).toBeHidden(); // the ladder has moved on: The ladder says what's next
  await expect(page.locator('#over-new')).toHaveText('The ladder');
  await page.click('#over-board');
  await page.reload(); // nothing was saved: launch opens Home, with no game to continue
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#continue-game')).toBeHidden();
  expect(await raw(page, keys)).toEqual(before);
});
