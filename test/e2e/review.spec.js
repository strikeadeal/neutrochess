// Post-game review (DECISIONS §18-19): every move gets a category after the game, the report shows accuracy and
// counts, the engine's move is drawn, VoiceOver hears it, and leaving the game, undo or a new game cancel cleanly.
import { test, expect } from '@playwright/test';
import { Position } from '../../src/chess.js';
import { seed, savedGame, move, waitState, stored } from './helpers.js';

const uci = (pgn) => {
  const p = new Position();
  return pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/).map((s) => { const m = p.moveFromSan(s); const u = p.uci(m); p.make(m); return u; });
};
// Game 3 from REVIEW.md (Dr. Ofori won with 39...Nc4#).
const G3 = uci(`1. e4 Nc6 2. Nf3 e6 3. d4 Nf6 4. Nc3 Bb4 5. Bd3 d5 6. e5 Bxc3+ 7. bxc3 Ne4
8. Bxe4 dxe4 9. Ng5 Qd5 10. Qh5 g6 11. Qh4 Qd8 12. Qxe4 Qd5 13. Qf3 Qxf3 14. Nxf3 a5
15. Ba3 b6 16. O-O h5 17. Nd2 a4 18. Ne4 Ba6 19. Nf6+ Kd8 20. Rfd1 Kc8 21. d5 Nxe5
22. dxe6 fxe6 23. Re1 Nc4 24. Bb4 c5 25. Rxe6 cxb4 26. cxb4 Rd8 27. Ne4 Bb7 28. Nc3 g5
29. Rh6 h4 30. Rh5 Rg8 31. Rd1 Kc7 32. Rd4 Na3 33. Rd2 Rad8 34. Re2 Rd7 35. f3 Rgg7
36. Ne4 Bxe4 37. fxe4 Rd1+ 38. Kf2 Rf7+ 39. Ke3 Nc4#`);
const G3_OVER = savedGame({ opp: 'ofori', moves: G3, result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() });
const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
const view = (v) => ({ ...SOUND_OFF, 'neutrochess:v1:view': JSON.stringify({ schema: 1, rev: 1, data: { view: v } }) });
const marks = (page) => page.locator('#moves .mk').count();
const san = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);
const KF2 = 'Move 38, white: king to f2, mistake, allows mate in 2. Better was rook to e1.';

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

for (const v of ['3d', '2d']) {
  test(`after the game: every move gets a category, the report shows accuracy, key moments are drawn and spoken (${v})`, async ({ page, browserName }) => {
    // Black's side of Game 3, one move from the end, so the player delivers the mate and the result card opens.
    await seed(page, savedGame({ opp: 'ofori', color: 'b', chose: 'b', moves: G3.slice(0, -1) }), view(v));
    await page.goto('./');
    await waitState(page, 'player');
    await move(page, 'a3', 'c4');
    await expect(page.locator('#sheet-over')).toHaveClass(/open/, { timeout: 10000 });
    await expect(page.locator('#over-marks')).toHaveText('Checking the game for key moments…');
    const t0 = Date.now();
    await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: you \d+\.\d%, Dr\. Ofori \d+\.\d%\.$/, { timeout: 90000 });
    console.log(`[${browserName} ${v}] analysed ${G3.length + 1} positions in ${((Date.now() - t0) / 1000).toFixed(1)} s (from the result card opening)`);
    await expect(san(page, 75).locator('.mk')).toHaveText('?');
    await expect(san(page, 75)).toHaveAttribute('aria-label', KF2);
    await expect(san(page, 73).locator('.mk')).toHaveText('??'); // 37.fxe4: this is where White lost
    await expect(san(page, 1)).toHaveAttribute('aria-label', 'Move 1, white: pawn to e4, book move.');

    // Review opens the report: accuracy and a count per category for each side.
    await page.click('#over-review');
    await expect(page.locator('#sheet-report')).toHaveClass(/open/);
    await expect(page.locator('#report-status')).toHaveText(/^Accuracy is how close/);
    const rows = page.locator('#report-rows tr');
    await expect(rows).toHaveCount(11);
    await expect(rows.nth(0)).toHaveText(/^Accuracy\d+\.\d\d+\.\d$/);
    await expect(rows.nth(10).locator('th')).toHaveText('Blunder');
    await expect(rows.nth(10).locator('.kdot.k-blunder')).toHaveAttribute('data-g', '??'); // its icon
    await expect(rows.nth(3).locator('.kdot.k-best svg')).toHaveCount(1); // the pictures: best, excellent, good, book
    const total = await rows.evaluateAll((trs) => trs.slice(1).map((tr) => [...tr.querySelectorAll('td')].map((td) => +td.textContent)));
    expect(total.reduce((a, [me]) => a + me, 0)).toBe(39); // every one of Black's 39 moves has a category
    expect(total.reduce((a, [, them]) => a + them, 0)).toBe(39);
    expect(total[9][1]).toBeGreaterThan(0); // White blundered (37.fxe4)

    // Start review: straight to a key moment.
    await page.click('#report-start');
    await expect(page.locator('#return-live')).toBeVisible();
    await expect(page.locator('#moves [aria-current="true"] .mk')).toHaveCount(1);

    // Next key moment walks them; at 38.Kf2 the caption names Re1, its arrow is drawn and VoiceOver hears it.
    for (let i = 0; i < 30 && (await page.locator('#moves [aria-current="true"]').getAttribute('data-ply')) !== '75'; i++) await page.click('#next-mark');
    await expect(page.locator('#opp-say')).toHaveText('Allows mate in 2. Re1 was better.');
    await expect(page.locator('#arrows.better line')).toHaveCount(1);
    await expect(page.locator('#announcer')).toHaveText(KF2);
    await page.click('#return-live');
    await expect(page.locator('#arrows line')).toHaveCount(0); // the mating move was the best one
    // The report stays a tap away.
    await page.click('#btn-options'); await page.click('#opt-report');
    await expect(page.locator('#sheet-report')).toHaveClass(/open/);
    await page.locator('#sheet-report [data-close]').click();
    await expect(page.locator('#sheet-report')).not.toHaveClass(/open/);
  });
}

test('leaving the game pauses analysis; undo and a new game cancel it cleanly', async ({ page }) => {
  await seed(page, G3_OVER, SOUND_OFF);
  await page.goto('./');
  await page.click('#continue-game'); // a finished game opens on Home; closing it starts the analysis
  await expect.poll(() => marks(page), { timeout: 60000 }).toBeGreaterThan(0);
  // Home pauses it...
  await page.click('#btn-options'); await page.click('#opt-home');
  await expect(page.locator('#home')).toHaveClass(/open/);
  const paused = await page.evaluate(() => document.querySelectorAll('#moves .mk').length);
  await page.waitForTimeout(1500);
  expect(await marks(page)).toBe(paused);
  // ...and closing Home resumes it.
  await page.click('#continue-game');
  await expect(page.locator('#next-mark')).toBeVisible();
  // Undo after the game: the result and every mark go, and the game carries on.
  await page.click('#btn-undo');
  await expect(page.locator('#moves .mk')).toHaveCount(0);
  await expect(page.locator('#next-mark')).toBeHidden();
  expect((await stored(page)).data.result).toBeNull();
  await waitState(page, 'player', 30000);
  await page.waitForTimeout(1000);
  expect(await marks(page)).toBe(0);
  // A new game starts clean.
  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#play'); await page.click('#abandon-confirm');
  await expect(page.locator('#moves .empty')).toBeVisible();
  await expect(page.locator('#next-mark')).toBeHidden();
});

test('review works offline', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit cannot reload in offline emulation');
  await seed(page, savedGame({ opp: 'rosa', moves: uci('1. e4 c5 2. Qh5 b6 3. Bc4 Bb7 4. Qxf7#'), result: { result: '1-0', reason: 'checkmate' }, endedAt: Date.now() }), SOUND_OFF);
  await page.goto('./');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await page.click('#continue-game');
  // G1a: 3...Bb7 allowed 4.Qxf7#.
  await expect(san(page, 6).locator('.mk')).toHaveText('??', { timeout: 30000 });
  await expect(san(page, 6)).toHaveAttribute('aria-label', /^Move 3, black: bishop to b7, blunder, allows mate in 1\. Better was .+\.$/);
  await context.setOffline(false);
});
