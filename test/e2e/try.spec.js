// Try again (DECISIONS §28, REVIEW.md rank 6): after the game, at one of your mistakes that a deeper search confirms, the
// board goes back to the position before it and you look for a better move. The move from the game and a worse one are
// taken back; the engine's move or one as good is accepted. Nothing is saved: no game, no puzzle rating or history.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, sq, noClipping, reachable } from './helpers.js';

const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
// 2...Qg5?? hangs the queen to the knight and the bishop alike; 3.a3? lets it go. Then White resigned.
const QUEEN = () => savedGame({ opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now() });
const san = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);
const storage = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).sort()));

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

test(`Try again at a mistake that stands: the game's move and a worse one are taken back, one as good as the engine's is accepted, nothing is saved`, async ({ page }) => {
  await seed(page, QUEEN(), SOUND_OFF);
  await page.goto('./');
  await page.click('#continue-game');
  await expect(page.locator('#btn-hint')).toBeHidden(); // after the game, Try again takes Hint's place
  await expect(page.locator('#btn-try')).toBeVisible();
  await expect(page.locator('#btn-try')).toBeDisabled(); // the final position: nothing to try
  await expect(san(page, 5)).toHaveAttribute('aria-label', /^Move 3, white: pawn to a3, (blunder|missed chance)\. Better was (knight|bishop) takes g5\.$/, { timeout: 60000 });
  const better = (await san(page, 5).getAttribute('aria-label')).includes('knight') ? 'Nxg5' : 'Bxg5';
  const [alt, altFrom] = better === 'Nxg5' ? ['Bxg5', 'c1'] : ['Nxg5', 'f3'];

  // Black's blunder isn't yours to try; your move is, once the deeper search has confirmed it.
  await san(page, 4).click();
  await expect(page.locator('#btn-try')).toBeDisabled();
  await san(page, 5).click();
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 20000 });
  const before = await storage(page);

  await page.click('#btn-try');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.');
  await expect(page.locator('#announcer')).toHaveText('Try again. White to move. Find a better move than pawn to a3.');
  await expect(page.locator('#moves [aria-current="true"]')).toHaveAttribute('data-ply', '4'); // the position before it
  await expect(page.locator('#arrows line')).toHaveCount(0); // no answer drawn
  await expect(page.locator('#btn-try')).toBeFocused(); // it stays: during a try, it starts over
  await expect(page.locator('#return-live')).toBeVisible();

  // The move from the game: wrong at once, and taken back.
  await move(page, 'a2', 'a3');
  await expect(page.locator('#opp-say')).toHaveText('a3 is the move from the game. Try again.');
  await expect(sq(page, 'a3')).toHaveClass(/pz-no/);
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.', { timeout: 5000 });
  await expect(sq(page, 'a2')).toHaveAttribute('aria-label', 'a2, white pawn');
  // A worse move: judged by the engine, wrong, taken back.
  await move(page, 'h2', 'h3');
  await expect(page.locator('#opp-say')).toHaveText('Not h3. Try again.', { timeout: 10000 });
  await expect(page.locator('#announcer')).toHaveText('Not pawn to h3. Try again.');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.', { timeout: 5000 });
  // The capture the engine didn't name: as good, accepted, and it stays.
  await move(page, altFrom, 'g5');
  // 18 December rank 1: taking the queen also stops the recorded reply, a queen move, so the right move says so.
  await expect(page.locator('#opp-say')).toHaveText(`${alt} works too, as good as ${better}. It takes the queen on g5.`, { timeout: 10000 });
  await expect(sq(page, 'g5')).toHaveClass(/pz-ok/);
  await expect(sq(page, 'g5')).toHaveAttribute('aria-label', `g5, white ${alt[0] === 'N' ? 'knight' : 'bishop'}`);
  await page.waitForTimeout(1500); // no take-back comes
  await expect(sq(page, 'g5')).toHaveAttribute('aria-label', `g5, white ${alt[0] === 'N' ? 'knight' : 'bishop'}`);

  // Try again starts over: the position before your move, and the bubble asks again.
  await page.click('#btn-try');
  await expect(sq(page, 'g5')).toHaveAttribute('aria-label', 'g5, black queen');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.');

  // Nothing was saved: not the game, not puzzle progress.
  expect(await storage(page)).toEqual(before);
  expect(before['neutrochess:v1:puzzles']).toBeUndefined();

  // Any step leaves it: the game's own position and moves come back. Since 18 December rank 1 the button first returns to
  // the played move, then to the game.
  await page.click('#return-live');
  await expect(page.locator('#moves [aria-current="true"]')).toHaveAttribute('data-ply', '5');
  await page.click('#return-live');
  await expect(page.locator('#return-live')).toBeHidden();
  await expect(sq(page, 'g5')).toHaveAttribute('aria-label', 'g5');
  await expect(sq(page, 'g6')).toHaveAttribute('aria-label', 'g6, black queen');
  await expect(sq(page, 'g5')).not.toHaveClass(/pz-ok/);

  // Try again, the engine's own move this time: right at once.
  await san(page, 5).click();
  await page.click('#btn-try');
  await move(page, better === 'Nxg5' ? 'f3' : 'c1', 'g5');
  await expect(page.locator('#opp-say')).toHaveText("That's it. It takes the queen on g5.");
  await page.click('#next-move'); // a step: the review again, and its answer
  await expect(page.locator('#opp-say')).toContainText(`${better} was better.`);
  expect(await storage(page)).toEqual(before);
});

test('Try again in the action bar at SE with large text: nothing clips, every key at least 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page, QUEEN(), SOUND_OFF);
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
  await page.goto('./');
  await page.click('#continue-game');
  await san(page, 5).click();
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 60000 });
  await noClipping(page, '.actions');
  await reachable(page, '.actions');
  await page.click('#btn-try');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.');
  await noClipping(page, '#opp-panel');
});
