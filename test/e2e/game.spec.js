import { test, expect } from '@playwright/test';
import { Position } from '../../src/chess.js';
import { seed, savedGame, duoGame, tap, move, sq, waitState, moves, stored, startGame, reachable, noClipping } from './helpers.js';

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => {
  expect(page.errors, 'no console errors').toEqual([]);
});

test('first launch: pick an opponent, move by taps, computer replies', async ({ page }) => {
  await seed(page, null);
  await page.goto('./');
  await startGame(page, 'Rosa', 'White');
  await expect(page.locator('#opp-name')).toHaveText('Rosa');
  await move(page, 'e2', 'e4');
  await expect(sq(page, 'e4')).toHaveAttribute('aria-label', /white pawn/);
  await waitState(page, 'player');
  const m = await moves(page);
  expect(m.length).toBe(2);
  expect(m[0]).toBe('e4');
  // The announcer speaks both moves for VoiceOver
  await expect(page.locator('#announcer')).toContainText('Rosa played');
  const g = await stored(page);
  expect(g.data.moves.length).toBe(2);
});

test('drag and drop makes a move; illegal drop snaps back', async ({ page }) => {
  await seed(page, savedGame());
  await page.goto('./');
  const from = await sq(page, 'g1').boundingBox(), to = await sq(page, 'f3').boundingBox(), bad = await sq(page, 'g4').boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(bad.x + bad.width / 2, bad.y + bad.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(sq(page, 'g1')).toHaveAttribute('aria-label', /white knight/);
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(sq(page, 'f3')).toHaveAttribute('aria-label', /white knight/);
  expect((await moves(page))[0]).toBe('Nf3');
});

test('promotion offers queen, knight, rook and bishop', async ({ page }) => {
  await seed(page, savedGame({ fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', opp: 'neutro' }));
  await page.goto('./');
  await move(page, 'a7', 'a8');
  const promo = page.locator('#promo');
  await expect(promo).toHaveClass(/open/);
  for (const p of ['queen', 'knight', 'rook', 'bishop']) await expect(promo.locator(`[aria-label="Promote to ${p}"]`)).toBeVisible();
  await promo.locator('[aria-label="Promote to knight"]').click();
  await expect(sq(page, 'a8')).toHaveAttribute('aria-label', /white knight/);
  expect((await moves(page))[0]).toBe('a8=N');
});

test('castling: king to g1, or king onto its rook by tap or drag (both colours)', async ({ page }) => {
  // The game from the bug report: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d5 5.exd5 Nxd5, White to move.
  const italian = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'd7d5', 'e4d5', 'f6d5'];
  await seed(page, savedGame({ opp: 'aiko', moves: italian }));
  await page.goto('./');
  // Queenside isn't legal here (b1-d1 occupied): king then a1 just selects the rook.
  await move(page, 'e1', 'a1');
  await expect(sq(page, 'a1')).toHaveClass(/sel/);
  expect((await moves(page)).length).toBe(10);
  await move(page, 'e1', 'h1');
  await expect(sq(page, 'g1')).toHaveAttribute('aria-label', /white king/);
  await expect(sq(page, 'f1')).toHaveAttribute('aria-label', /white rook/);
  expect((await moves(page))[10]).toBe('O-O');
});

test('castling queenside as Black by dragging the king onto the rook (flipped board)', async ({ page }) => {
  const london = ['d2d4', 'd7d5', 'b1c3', 'b8c6', 'c1f4', 'c8f5', 'd1d2', 'd8d7', 'e2e3'];
  await seed(page, savedGame({ opp: 'aiko', color: 'b', chose: 'b', moves: london }));
  await page.goto('./');
  const from = await sq(page, 'e8').boundingBox(), to = await sq(page, 'a8').boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(sq(page, 'c8')).toHaveAttribute('aria-label', /black king/);
  await expect(sq(page, 'd8')).toHaveAttribute('aria-label', /black rook/);
  expect((await moves(page))[9]).toBe('O-O-O');
});

test.describe('installed app on iOS 26: viewport reported one status bar short', () => {
  // The state from the bug report: 852 pt screen, 793 pt viewport, standalone. iOS only paints what the
  // document covers, so the document must span the whole app frame (Chromium can't reproduce the clipping).
  test.use({ viewport: { width: 393, height: 793 } });
  test('the document covers the full-height app frame', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { value: true });
      Object.defineProperty(screen, 'height', { get: () => 852 }); // mobile emulation pins screen to the viewport
    });
    await seed(page, savedGame());
    await page.goto('./');
    const h = await page.evaluate(() => ({
      app: document.getElementById('app').getBoundingClientRect().bottom,
      doc: document.documentElement.getBoundingClientRect().bottom,
      bar: document.querySelector('.actions').getBoundingClientRect().bottom,
    }));
    expect(h.app).toBe(852);
    expect(h.bar).toBe(852);
    expect(h.doc).toBeGreaterThanOrEqual(h.app);
  });
});

test('hint shows a move; undo takes back your move and the reply', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa' }));
  await page.goto('./');
  await page.click('#btn-hint');
  await expect(page.locator('#squares .sq.hint')).toHaveCount(2);
  await expect(page.locator('#arrows line')).toHaveCount(1);
  await move(page, 'd2', 'd4');
  await waitState(page, 'player');
  expect((await moves(page)).length).toBe(2);
  await page.click('#btn-undo');
  await expect(page.locator('#moves .san')).toHaveCount(0);
  await expect(sq(page, 'd2')).toHaveAttribute('aria-label', /white pawn/);
  const g = (await stored(page)).data;
  expect(g.moves).toEqual([]);
  expect(g.hints).toBe(1);
  expect(g.undos).toBe(1);
});

test('undo while the computer is thinking cancels the search', async ({ page }) => {
  await seed(page, savedGame({ opp: 'neutro' }));
  await page.goto('./');
  await move(page, 'e2', 'e4');
  await waitState(page, 'thinking');
  await page.click('#btn-undo');
  await waitState(page, 'player');
  await page.waitForTimeout(3000); // a stale reply must not arrive later
  expect(await moves(page)).toEqual([]);
});

test('checkmate ends the game, shows the result and records it', async ({ page }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }));
  await page.goto('./');
  await move(page, 'h5', 'f7');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-title')).toHaveText('You won');
  await expect(page.locator('#over-reason')).toContainText('checkmate');
  await page.click('#over-new');
  await expect(page.locator('.opp-card', { hasText: 'Pip' })).toHaveAttribute('aria-label', /Your record: 1 win, 0 draws, 0 losses\./);
  await expect(page.locator('#plate-rec')).toHaveText('Your record: 1 win'); // Pip is chosen: his plate has the record
  await page.click('#tab-home'); // Records is on Home (§37)
  await page.click('#go-records');
  await expect(page.locator('#records tbody tr', { hasText: 'Pip' }).locator('td')).toHaveText(['1', '0', '0']);
});

// REVIEW.md rank 7 (DECISIONS §27): the result card covers the finish. See the board shows it; Result brings the card back,
// with its actions, however it was closed, after a review, and after Home.
const onBoard = (page, name) => sq(page, name).evaluate((el) => { // nothing covers the square's centre
  const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!hit && !!hit.closest('#board');
});
test(`the final board: See the board shows the mate, and Result brings the card back with its actions`, async ({ page }) => {
  const env = (data) => JSON.stringify({ schema: 1, rev: 1, data });
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }), { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await move(page, 'h5', 'f7');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-review')).toBeFocused(); // the card still opens on Review
  expect(await onBoard(page, 'c4')).toBe(false); // the card covers the bishop behind the mate

  const see = page.locator('#over-board');
  await expect(see).toHaveAccessibleName('See the board');
  await see.click();
  await expect(page.locator('#sheet-over')).not.toHaveClass(/open/);
  const result = page.locator('#show-result');
  await expect(result).toHaveText('Result');
  await expect(result).toBeFocused();
  await expect(page.locator('#status')).toHaveText('You won');
  expect(await page.evaluate(() => document.getElementById('scene').getAnimations().length)).toBe(0); // the board is settled
  for (const s of ['c4', 'f7', 'e8']) expect(await onBoard(page, s), s).toBe(true);

  await result.click();
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-title')).toHaveText('You won');
  await page.locator('#scrim').click({ position: { x: 20, y: 20 } }); // a tap above the card closes it too
  await expect(page.locator('#sheet-over')).not.toHaveClass(/open/);
  await expect(result).toBeVisible();

  // Through the review and back: Result again, and the card's actions still work.
  await result.click();
  await page.click('#over-review');
  await page.click('#report-start');
  await expect(page.locator('#return-live')).toBeVisible();
  await expect(result).toBeHidden(); // in the review, the way back is Back to game
  await page.click('#return-live');
  await expect(result).toBeVisible();
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#continue-game'); // the last game, from Home
  await expect(result).toBeVisible();
  await result.click();
  await page.click('#over-rematch');
  await expect(page.locator('#sheet-over')).not.toHaveClass(/open/);
  await expect(result).toBeHidden();
  expect((await stored(page)).data.moves).toEqual([]);
});

test('the result card with See the board, at SE with large text: nothing clips, every control at least 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page, savedGame({ opp: 'ofori', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }), { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
  await page.goto('./');
  await move(page, 'h5', 'f7');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#sheet-over')).toHaveCSS('transform', 'none'); // risen
  await noClipping(page, '#sheet-over');
  await reachable(page, '#sheet-over');
  await page.click('#over-board');
  await expect(page.locator('#show-result')).toBeVisible();
  await noClipping(page, '#me-panel'); // Result is a .pill like Back to game: 34 px drawn, 44 px to the finger (its ::after)
});

test('resign asks first, then records a loss', async ({ page }) => {
  await seed(page, savedGame({ opp: 'marco' }));
  await page.goto('./');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#over-title')).toHaveText('You lost');
  await page.click('#over-new');
  await expect(page.locator('.opp-card', { hasText: 'Marco' })).toHaveAttribute('aria-label', /Your record: 0 wins, 0 draws, 1 loss\./);
  await page.locator('.opp-card', { hasText: 'Marco' }).click(); // the remembered choice is still Pip: this game was seeded
  await expect(page.locator('#plate-rec')).toHaveText('Your record: 1 loss');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Marco as White. Evaluation and feedback off.');
  await page.click('#tab-home');
  await page.click('#go-records');
  await expect(page.locator('#records tbody tr', { hasText: 'Marco' }).locator('td')).toHaveText(['0', '0', '1']);
});

test('reload resumes exactly, including when killed mid-think', async ({ page }) => {
  await seed(page, savedGame({ opp: 'tomasz' }));
  await page.goto('./');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  await move(page, 'g1', 'f3');
  await waitState(page, 'thinking');
  await page.reload(); // like iOS killing the app while the computer thinks
  await waitState(page, 'player');
  const m = await moves(page);
  expect(m.length).toBe(4);
  expect(m[0]).toBe('e4'); expect(m[2]).toBe('Nf3');
  // Backgrounding and returning doesn't lose or duplicate anything
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  expect((await moves(page)).length).toBe(4);
});

test('resume keeps the legal prefix of a saved line from a custom position', async ({ page }) => {
  const fen = '7k/p7/5K2/8/6Q1/8/8/8 b - - 0 23';
  await seed(page, savedGame({ fen, moves: ['a7a6', 'h8h7'] }));
  await page.goto('./');

  await expect(sq(page, 'a6')).toHaveAttribute('aria-label', /black pawn/);
  expect(await moves(page)).toEqual(['a6']);
  await move(page, 'g4', 'g7');
  await expect(sq(page, 'g7')).toHaveAttribute('aria-label', /white queen/);
  expect(await moves(page)).toEqual(['a6', 'Qg7#']);
  expect((await stored(page)).data.moves).toEqual(['a7a6', 'g4g7']);
});

test('a second tab follows the first; an old version never overwrites a newer save', async ({ page, context }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  const other = await context.newPage();
  await other.goto('./');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  await expect.poll(async () => (await moves(other)).length).toBe(2);
  // A "newer version" writes schema 2; this (older) app must refuse to write over it.
  await page.evaluate(() => localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 2, rev: 99, tab: 'future', data: { future: true } })));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('#toast')).toContainText('newer version');
  const raw = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')));
  expect(raw.data.future).toBe(true);
});

test('VoiceOver path: every square is a labelled button and moves work by activation alone', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  await expect(page.locator('#squares button.sq')).toHaveCount(64);
  await expect(sq(page, 'e1')).toHaveAttribute('aria-label', 'e1, white king');
  // Keyboard activation goes through the same click path assistive tech uses
  await sq(page, 'b1').focus();
  await page.keyboard.press('Enter');
  await expect(sq(page, 'b1')).toHaveAttribute('aria-label', /selected/);
  await expect(sq(page, 'c3')).toHaveAttribute('aria-label', /move here/);
  await sq(page, 'c3').focus();
  await page.keyboard.press('Enter');
  await expect(sq(page, 'c3')).toHaveAttribute('aria-label', /white knight/);
  expect((await moves(page))[0]).toBe('Nc3');
});

test('complete game: the strongest level converts a won endgame to checkmate', async ({ page }) => {
  // Player is black with a lone king; Neutro (level 8) has K+Q and must finish the game.
  await seed(page, savedGame({ opp: 'neutro', color: 'b', fen: '8/8/8/3k4/8/8/8/4KQ2 w - - 0 1' }));
  await page.goto('./');
  for (let i = 0; i < 40; i++) {
    await waitState(page, ['player', 'over'], 60000);
    if ((await page.evaluate(() => document.body.dataset.state)) === 'over') break;
    const g = (await stored(page)).data;
    const pos = new Position(g.fen);
    for (const u of g.moves) pos.make(pos.moveFromUci(u));
    const legal = pos.legalMoves();
    const m = legal[Math.floor(Math.random() * legal.length)];
    await move(page, pos.uci(m).slice(0, 2), pos.uci(m).slice(2, 4));
  }
  await expect(page.locator('#over-title')).toHaveText('You lost');
  await expect(page.locator('#over-reason')).toContainText('checkmate');
});

// B7 (REVIEW rank 3): the PGN that Share sends has the seven-tag roster in order, a Termination from the PGN standard
// ("unterminated" while it goes on, "normal" for a game that ended by the rules or a resignation), the reason in words as
// a comment, and player names escaped. It reads back move for move; a finished game reads back to its very end.
const ROSTER = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
function strict(text, want) { // the export format, checked as a strict reader would
  const [head, body] = text.split('\n\n');
  const tags = head.split('\n').map((l) => { const m = /^\[([A-Za-z]+) "((?:[^"\\]|\\["\\])*)"\]$/.exec(l); expect(m, l).toBeTruthy(); return [m[1], m[2].replace(/\\(.)/g, '$1')]; });
  expect(tags.slice(0, 7).map(([k]) => k)).toEqual(ROSTER);
  const t = Object.fromEntries(tags);
  expect(t.Round).toBe('-');
  expect(t.Date).toMatch(/^\d{4}\.\d\d\.\d\d$/);
  expect(t.Result).toBe(want.result);
  expect(t.Termination).toBe(want.termination);
  expect(body.trim().split(/\s+/).pop()).toBe(want.result); // the movetext ends with the same result
  expect(body.split('\n').every((l) => l.length <= 80)).toBe(true);
  return t;
}
const sharedPgn = (page) => page.evaluate(() => window.__nc.pgn());
const readBack = (page, text) => page.evaluate(async (t) => (await import('./pgn.js')).readPgn(t), text);

test('the shared PGN, ongoing: seven tags, Termination "unterminated", and it reads back', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5', 'g1f3'] }));
  await page.goto('./');
  await expect(page.locator('#moves .san')).toHaveCount(3);
  const text = await sharedPgn(page), t = strict(text, { result: '*', termination: 'unterminated' });
  expect([t.White, t.Black]).toEqual(['You', 'Pip (200)']);
  expect((await readBack(page, text)).moves).toEqual(['e2e4', 'e7e5', 'g1f3']);
});

test('the shared PGN, resigned, two players with awkward names: escaped, "normal", the reason in words', async ({ page }) => {
  const players = { w: 'Ann "A" \\B', b: '{Cy}' };
  await seed(page, duoGame({ players, moves: ['e2e4', 'e7e5'], result: { result: '1-0', reason: 'resign' }, endedAt: Date.now() }));
  await page.goto('./');
  await expect(page.locator('#moves .san')).toHaveCount(2);
  const text = await sharedPgn(page), t = strict(text, { result: '1-0', termination: 'normal' });
  expect(text).toContain('[White "Ann \\"A\\" \\\\B"]');
  expect([t.White, t.Black]).toEqual([players.w, players.b]);
  expect(text.replace(/\s+/g, ' ')).toContain('1. e4 e5 {Ann "A" \\B won, by resignation.} 1-0'); // a comment can't hold a brace: Cy's are dropped there
  const r = await readBack(page, text);
  expect([r.moves, r.tags.White, r.tags.Black]).toEqual([['e2e4', 'e7e5'], players.w, players.b]);
});

test('the shared PGN, checkmate: "normal", and a strict reader replays it to the mate', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() }));
  await page.goto('./');
  await expect(page.locator('#moves .san')).toHaveCount(4);
  const text = await sharedPgn(page);
  strict(text, { result: '0-1', termination: 'normal' });
  expect(text.replace(/\s+/g, ' ')).toContain('2. g4 Qh4# {You lost, by checkmate.} 0-1');
  expect((await readBack(page, text)).error).toMatch(/already over there: checkmate/); // every move read, and the last one mates
});

test('Finding 8: Random alternates over four rematches and stays Random for a new game', async ({ page }) => {
  await seed(page, null);
  await page.addInitScript(() => { Math.random = () => 0.25; }); // a fresh draw always picks White
  await page.goto('./');
  await startGame(page, 'Pip', 'Random');
  await page.addStyleTag({ content: 'html{font-size:28px!important}' });
  await waitState(page, 'player');
  expect((await stored(page)).data.color).toBe('w');
  for (const color of ['b', 'w', 'b', 'w']) {
    await page.click('#btn-resign');
    await page.click('#resign-confirm');
    const label = color === 'w' ? 'Rematch as White' : 'Rematch as Black';
    await expect(page.locator('#over-rematch')).toHaveText(label);
    await noClipping(page, '#sheet-over');
    await page.getByRole('button', { name: label, exact: true }).click();
    expect((await stored(page)).data).toMatchObject({ color, chose: 'r', opp: 'pip', result: null });
    await waitState(page, 'player');
  }
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-solo');
  await expect(page.locator('#color-pick [data-color="r"]')).toHaveAttribute('aria-checked', 'true');
  const previous = (await stored(page)).data.id;
  await page.click('#play');
  const fresh = (await stored(page)).data;
  expect(fresh.id).not.toBe(previous);
  expect(fresh).toMatchObject({ chose: 'r', color: 'w' });
});

test('a chosen computer colour stays fixed on Rematch', async ({ page }) => {
  await seed(page, savedGame({ chose: 'b', color: 'b', moves: ['e2e4'] }));
  await page.goto('./');
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#over-rematch')).toHaveAccessibleName('Rematch');
  await page.click('#over-rematch');
  expect((await stored(page)).data).toMatchObject({ color: 'b', chose: 'b', result: null });
});
