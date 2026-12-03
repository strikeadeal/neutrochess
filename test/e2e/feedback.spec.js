// Move feedback (DECISIONS §20): with it on, each of your moves is rated as you play on a line of its own, which
// names the best move; the opponent's moves wait for the review. Off, nothing changes during play.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState, stored, startGame, openSetup } from './helpers.js';

const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
const view = (v) => ({ ...SOUND_OFF, 'neutrochess:v1:view': JSON.stringify({ schema: 1, rev: 1, data: { view: v } }) });
const san = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);
const fb = (page, i) => page.locator(`#feedback > span:nth-child(${i})`); // 1: your move and its category; 2: the best move
const RATED = /book|best|excellent|good|inaccuracy|mistake|missed|blunder|brilliant|great/;
// 1.e4 e5 2.Nf3, you play Black: 2...Qh4?? hangs the queen to the knight, and the game goes on.
const OPENING = ['e2e4', 'e7e5', 'g1f3'];

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
  await page.addInitScript(() => { // everything VoiceOver was given, in order
    window.__said = [];
    new MutationObserver(() => { const t = document.getElementById('announcer')?.textContent; if (t) window.__said.push(t); })
      .observe(document, { subtree: true, childList: true, characterData: true });
  });
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

for (const v of ['3d', '2d']) {
  test(`move feedback rates your moves as you play and names the better move (${v})`, async ({ page }) => {
    await seed(page, savedGame({ opp: 'rosa', color: 'b', chose: 'b', moves: OPENING, feedback: true }), view(v));
    await page.goto('./');
    await waitState(page, 'player');
    // Your earlier move is rated on load; White's moves are not, during play.
    await expect(san(page, 2)).toHaveAttribute('aria-label', 'Move 1, black: pawn to e5, book move.', { timeout: 30000 });
    await expect(fb(page, 1)).toHaveText('1… e5 Book move');
    await expect(fb(page, 1).locator('.kdot.k-book svg')).toHaveCount(1); // its icon
    await expect(fb(page, 2)).toHaveCount(0);
    await expect(page.locator('#opp-say')).not.toHaveText(RATED); // the bubble is the opponent's again
    await expect(san(page, 1)).not.toHaveAttribute('aria-label', RATED);

    await move(page, 'd8', 'h4');
    await expect(san(page, 4).locator('.mk')).toHaveText('??', { timeout: 30000 });
    await expect(san(page, 4)).toHaveAttribute('aria-label', /^Move 2, black: queen to h4, blunder\. Better was .+\.$/);
    await expect(fb(page, 1)).toHaveText('2… Qh4 Blunder');
    await expect(fb(page, 1).locator('.kdot.k-blunder')).toHaveAttribute('data-g', '??');
    await expect(fb(page, 2)).toHaveText(/^\S+ Best$/);
    await expect(fb(page, 2).locator('.kdot.k-best svg')).toHaveCount(1);
    const best = (await fb(page, 2).textContent()).split(' ')[0];
    const label = await san(page, 4).getAttribute('aria-label');
    await expect.poll(() => page.evaluate(() => window.__said)).toContain(label); // VoiceOver hears it

    // The opponent replies at its usual pace; the rating stays until your next move and theirs isn't rated.
    await waitState(page, 'player');
    await expect(fb(page, 1)).toHaveText('2… Qh4 Blunder');
    await expect(san(page, 5)).not.toHaveAttribute('aria-label', RATED);
    await expect(san(page, 5).locator('.mk')).toHaveCount(0);

    // Tapping the move shows the engine's move on the board, with the full caption.
    await san(page, 4).click();
    await expect(page.locator('#arrows.better line')).toHaveCount(1);
    await expect(page.locator('#opp-say')).toHaveText(`Blunder. ${best} was better.`); // the same move as the line names
    await page.click('#return-live');
    await expect(page.locator('#arrows line')).toHaveCount(0);

    // Undo takes the move and its rating back; the line goes back to your previous move.
    await page.click('#btn-undo');
    await expect(san(page, 4)).toHaveCount(0);
    await expect(fb(page, 1)).toHaveText('1… e5 Book move');
  });
}

test('without move feedback nothing is rated during play', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa', color: 'b', chose: 'b', moves: OPENING }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'd8', 'h4');
  await waitState(page, 'player');
  await page.waitForTimeout(1500);
  await expect(page.locator('#moves .mk')).toHaveCount(0);
  await expect(san(page, 4)).not.toHaveAttribute('aria-label', RATED);
  await expect(page.locator('#opp-say')).not.toHaveText(RATED);
  await expect(page.locator('#feedback')).toBeHidden(); // and the layout is as before
});

test('the Move feedback switch on the set-up Options sheet applies to new games and is remembered', async ({ page }) => {
  await seed(page, null, SOUND_OFF);
  await page.goto('./');
  await openSetup(page, 'solo');
  await page.click('#solo-options');
  await expect(page.locator('#home-feedback')).not.toBeChecked();
  await page.locator('#home-feedback').check();
  await expect(page.locator('#setup-play')).toHaveAttribute('aria-label', 'Play Pip as White. Move feedback on.');
  await page.click('#setup-play'); // the sheet starts the game too
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  expect((await stored(page)).data.feedback).toBe(true);
  await move(page, 'e2', 'e4');
  await expect(fb(page, 1)).toHaveText('1. e4 Book move', { timeout: 30000 });
  const settings = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:settings')).data);
  expect(settings.feedback).toBe(true);
});
