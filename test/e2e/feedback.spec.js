// Move feedback (DECISIONS §20): with it on, each of your moves is rated as you play on a line of its own, which
// names the best move; the opponent's moves wait for the review. Off, nothing changes during play.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState, stored, startGame, tap, sq } from './helpers.js';

const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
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

test(`move feedback rates your moves as you play and names the better move`, async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa', color: 'b', chose: 'b', moves: OPENING, feedback: true }), SOUND_OFF);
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
  await expect.poll(() => page.evaluate((l) => window.__said.some((t) => t.includes(l)), label)).toBe(true); // VoiceOver hears it, alone or with the reply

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

test('a reply that lands with the rating of your move: VoiceOver hears both (21 December rank 4)', async ({ page }) => {
  await page.addInitScript(() => { // the announcer's 60 ms wait stretched, so the two always meet
    const later = window.setTimeout;
    window.setTimeout = (f, ms, ...a) => later(f, ms === 60 ? 2000 : ms, ...a);
    Math.random = () => 0.5; // a quick reply
  });
  await seed(page, savedGame({ opp: 'rosa', color: 'b', chose: 'b', moves: OPENING, feedback: true }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'd8', 'h4');
  const said = () => page.evaluate(() => window.__said.join(' '));
  await expect.poll(said, { timeout: 15000 }).toContain('Rosa played');
  await expect.poll(said).toContain('queen to h4, blunder.');
});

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

test('the Move feedback switch on Home applies to new games and is remembered', async ({ page }) => {
  await seed(page, null, SOUND_OFF);
  await page.goto('./');
  await page.click('#tab-solo');
  await expect(page.locator('#home-feedback')).not.toBeChecked();
  await page.locator('#home-feedback').check();
  await startGame(page, 'Pip', 'White');
  expect((await stored(page)).data.feedback).toBe(true);
  await move(page, 'e2', 'e4');
  await expect(fb(page, 1)).toHaveText('1. e4 Book move', { timeout: 30000 });
  const settings = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:settings')).data);
  expect(settings.feedback).toBe(true);
});

// Saying why (DECISIONS §29, REVIEW.md rank 8): a move the piece could make, refused because the king would be in check,
// says so on the toast (a polite live region). Any other refusal, and a game without move feedback, stays quiet.
// 1.e4 e5 2.f3? Qh4+: White is in check; g3 and Ke2 are the only answers.
const QH4 = ['e2e4', 'e7e5', 'f2f3', 'd8h4'];
const toast = (page) => page.locator('#toast');
const quiet = async (page) => { await page.waitForTimeout(400); await expect(toast(page)).not.toHaveClass(/show/); };
async function drag(page, from, to) {
  const a = await sq(page, from).boundingBox(), b = await sq(page, to).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
  await page.mouse.up();
}

test(`in check, a move that doesn't answer it says why, by tap and by drag; a move the piece can't make stays quiet`, async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa', moves: QH4, feedback: true }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await expect(toast(page)).toHaveAttribute('role', 'status');
  await expect(toast(page)).toHaveAttribute('aria-live', 'polite');
  await move(page, 'b1', 'b3'); // not a knight move: quiet, as before
  await quiet(page);
  await expect(sq(page, 'b1')).toHaveAttribute('aria-label', 'b1, white knight');
  await move(page, 'b1', 'c3'); // a knight move, but the queen still checks
  await expect(toast(page)).toHaveText('Your king would still be in check.');
  await expect(toast(page)).toHaveClass(/show/);
  await expect(sq(page, 'b1')).toHaveAttribute('aria-label', 'b1, white knight'); // deselected, not moved
  expect((await stored(page)).data.moves).toEqual(QH4);
  await expect(toast(page)).not.toHaveClass(/show/, { timeout: 5000 });
  await drag(page, 'g1', 'e2'); // the same by drag
  await expect(toast(page)).toHaveText('Your king would still be in check.');
  await expect(toast(page)).toHaveClass(/show/);
  await expect(sq(page, 'g1')).toHaveAttribute('aria-label', /^g1, white knight/); // back on its square (still selected after a drag, as before)
  await move(page, 'g2', 'g3'); // the answer is played as usual
  await expect(sq(page, 'g3')).toHaveAttribute('aria-label', 'g3, white pawn');
});

test('a pinned piece, by the VoiceOver path: it would put the king in check; a legal move says nothing', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa', fen: '4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1', feedback: true }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  for (const n of ['e2', 'c3']) { await sq(page, n).focus(); await page.keyboard.press('Enter'); } // as VoiceOver does
  await expect(toast(page)).toHaveText('That would put your king in check.');
  await expect(toast(page)).toHaveClass(/show/);
  await expect(sq(page, 'e2')).toHaveAttribute('aria-label', 'e2, white knight');
  await expect(toast(page)).not.toHaveClass(/show/, { timeout: 5000 });
  await move(page, 'e1', 'f2'); // the king steps aside: legal, nothing said
  await quiet(page);
  await expect(sq(page, 'f2')).toHaveAttribute('aria-label', /^f2, white king/);
});

test('without move feedback, a refused move stays quiet, as before', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa', moves: QH4 }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'b1', 'c3');
  await quiet(page);
  await expect(sq(page, 'b1')).toHaveAttribute('aria-label', 'b1, white knight');
  await drag(page, 'g1', 'e2');
  await quiet(page);
});

// The other places moves are rated as you play: a puzzle (§22), and Try again (§28).
test('a puzzle says why too: in check after the opponent\'s move', async ({ page }) => {
  const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
  const pz = { id: 'pz-why', mode: 'puzzle', color: 'w', fen: '6k1/3r4/8/8/8/8/8/1N2K3 b - - 0 1', moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
    pz: { id: 'WHY1', line: ['d7e7', 'e1d2'], rating: 900, themes: ['endgame'], open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } };
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false, mode: 'puzzle' }), 'neutrochess:v1:puzzle': env(pz) });
  await page.goto('./');
  await expect(sq(page, 'e7')).toHaveAttribute('aria-label', 'e7, black rook', { timeout: 10000 }); // Re7+
  await waitState(page, 'player');
  await move(page, 'b1', 'c3');
  await expect(toast(page)).toHaveText('Your king would still be in check.');
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:puzzles'))).toBeNull(); // not counted as an attempt
});

test('Try again says why too: the king can\'t step into the queen\'s diagonal', async ({ page }) => {
  // 1.d3 e5 2.Nf3 Qg5?? 3.a3? (Try again's game, §28): before 3.a3 the queen on g5 covers d2.
  await seed(page, savedGame({ opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now() }), SOUND_OFF);
  await page.goto('./');
  await page.click('#continue-game');
  await san(page, 5).click();
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 60000 });
  await page.click('#btn-try');
  await move(page, 'e1', 'd2');
  await expect(toast(page)).toHaveText('That would put your king in check.');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.'); // not an attempt
});
