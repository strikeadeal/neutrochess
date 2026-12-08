// Pass-and-play (DECISIONS §21): complete two-player games through the UI in both views and all three themes, by touch
// and the VoiceOver-style path, with and without reduced motion. Also: the board turns to the player to move and the
// panels follow; undo takes back one move; resign, draw, rematch with colours swapped, the review and records; and the
// computer never moves, including after a reload, the watchdog and a stale tab.
import { test, expect } from '@playwright/test';
import { seed, savedGame, duoGame, sq, stored, waitState, move as tapMove } from './helpers.js';

const env = (data) => JSON.stringify({ schema: 1, rev: 1, data });
const setup = ({ view = '3d', theme = 'sage', turn = true } = {}) => ({
  'neutrochess:v1:settings': env({ sound: false, theme, turn }),
  'neutrochess:v1:view': env({ view }),
});
const FOOLS = ['f2f3', 'e7e5', 'g2g4', 'd8h4']; // Black mates
const SCHOLARS = ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']; // White mates
const STALEMATE = ['e2e3', 'a7a5', 'd1h5', 'a8a6', 'h5a5', 'h7h5', 'h2h4', 'a6h6', 'a5c7', 'f7f6', 'c7d7', 'e8f7', 'd7b7', 'd8d3', 'b7b8', 'd3h7', 'b8c8', 'f7g6', 'c8e6']; // Loyd
const REPEAT = ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']; // threefold
// En passant (5.exd6, 10...bxc3), promotion (11.cxb8=Q, 14...bxa1=N) and castling (17.O-O, 20...O-O), for both sides.
const SPECIAL = ['e2e4', 'g8f6', 'e4e5', 'd7d5', 'e5d6', 'b7b5', 'd6c7', 'b5b4', 'c2c4', 'b4c3', 'c7b8q', 'c3b2', 'g1f3', 'b2a1n', 'f1e2', 'e7e6', 'e1g1', 'f8e7', 'b8a7', 'e8g8'];

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
  await page.addInitScript(() => {
    window.__said = []; // everything VoiceOver was given
    new MutationObserver(() => { const t = document.getElementById('announcer')?.textContent; if (t) window.__said.push(t); })
      .observe(document, { subtree: true, childList: true, characterData: true });
    window.__asks = []; // every request sent to an engine worker
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (m) { window.__asks.push(JSON.parse(JSON.stringify(m))); return post.call(this, m); };
  });
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

// Requests for a computer move: neither a hint nor the review's analysis.
const moveAsks = (page) => page.evaluate(() => window.__asks.filter((m) => m.opts && !m.opts.hint && !m.opts.analyse && !m.opts.judge).length); // judge: Try again's checks (§28), as in puzzles.spec.js
const said = (page) => page.evaluate(() => window.__said);
const facing = (page, c) => page.waitForFunction((want) => window.__nc && window.__nc.facing() === want, c, { timeout: 10000 });
const geo = (page, name) => page.evaluate((n) => window.__nc.squareGeometry().find((q) => q.name === n), name);
const rank = (page, name) => geo(page, name).then((g) => g.cy);

// One move through the UI. how: 'touch' (a finger on the piece where it's drawn, then on the square), 'vo' (focus and
// activate the square buttons, as VoiceOver does) or 'click'.
async function input(page, uci, how) {
  const from = uci.slice(0, 2), to = uci.slice(2, 4);
  if (how === 'vo') {
    for (const n of [from, to]) { await sq(page, n).focus(); await page.keyboard.press('Enter'); }
  } else if (how === 'touch') {
    for (const n of [from, to]) { const g = await geo(page, n), p = g.aim || { x: g.cx, y: g.cy }; await page.touchscreen.tap(p.x, p.y); }
  } else await tapMove(page, from, to);
  if (uci[4]) {
    const name = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[uci[4]], b = page.locator(`#promo [aria-label="Promote to ${name}"]`);
    await expect(page.locator('#promo')).toHaveClass(/open/);
    if (how === 'vo') { await b.focus(); await page.keyboard.press('Enter'); }
    else if (how === 'touch') { const r = await b.boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); }
    else await b.click();
  }
}

// Plays moves from a position with White to move. Before each move it checks that the board faces the player to move
// (turn on) or stays with White at the bottom (turn off), and that the bottom panel is that player's.
async function play(page, ucis, { how = 'click', names = ['White', 'Black'], turn = true, startPly = 0 } = {}) {
  for (let i = 0; i < ucis.length; i++) {
    const mover = (startPly + i) % 2, bottom = turn ? mover : 0;
    await facing(page, 'wb'[bottom]);
    await expect(page.locator('#me-name')).toHaveText(names[bottom]);
    await expect(page.locator('#opp-name')).toHaveText(names[bottom ^ 1]);
    expect(await rank(page, bottom ? 'a8' : 'a1')).toBeGreaterThan(await rank(page, bottom ? 'a1' : 'a8')); // that army is at the bottom
    await expect(page.locator(turn || !mover ? '#me-panel' : '#opp-panel')).toHaveClass(/to-move/);
    await expect(page.locator('#status')).toHaveText(new RegExp(turn || !mover ? 'Your move$' : `${names[mover]} to move$`));
    const n = await page.locator('#moves .san').count();
    await input(page, ucis[i], how);
    await expect(page.locator('#moves .san')).toHaveCount(n + 1);
  }
}

async function open(page, game, opts = {}) {
  if (opts.reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, game, setup(opts));
  await page.goto('./');
  await expect(page.locator('#game')).toBeVisible();
}

async function resultCard(page, title, reason) {
  await expect(page.locator('#sheet-over')).toHaveClass(/open/, { timeout: 10000 });
  await expect(page.locator('#over-title')).toHaveText(title);
  await expect(page.locator('#over-reason')).toHaveText(reason);
}

test('start from Home with names: the save is a two-player game (schema 2) and the computer is never asked to move', async ({ page }) => {
  await seed(page, null, setup({ view: '2d', theme: 'walnut' }));
  await page.goto('./');
  await page.click('#mode-pick [data-mode="duo"]');
  await expect(page.locator('#duo-setup')).toBeVisible();
  await expect(page.locator('#solo-setup')).toBeHidden();
  await expect(page.locator('#home-fb-row')).toBeHidden(); // no live move feedback between two people
  await page.fill('#name-1', '  Alice ');
  await page.fill('#name-2', 'Bob');
  await page.locator('#color-pick button', { hasText: 'Black' }).click(); // Player 1 plays Black
  await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  const env0 = await stored(page);
  expect(env0.schema).toBe(2);
  expect(env0.data.mode).toBe('duo');
  expect(env0.data.players).toEqual({ w: 'Bob', b: 'Alice' });
  expect(env0.data.opp).toBeUndefined();
  await expect.poll(async () => (await said(page)).at(-1)).toBe('New game. Bob plays white, Alice plays black. Bob to move.');
  // Scholar's mate by the VoiceOver path; every move is announced with the names and whose move is next.
  await play(page, SCHOLARS, { how: 'vo', names: ['Bob', 'Alice'] });
  await resultCard(page, 'Bob won', 'By checkmate.');
  await expect.poll(async () => (await said(page)).at(-1)).toContain('checkmate');
  const words = await said(page);
  expect(words).toContain('Bob played pawn to e4. Alice to move.');
  expect(words).toContain('Alice played knight to c6. Bob to move.');
  expect(words).toContain('Bob played queen takes f7, checkmate. Bob won, by checkmate.');
  await expect(page.locator('#over-say')).toBeHidden(); // no personality lines
  await expect(page.locator('#over-stats')).toHaveText('4 moves · no hints or takebacks');
  expect(await moveAsks(page)).toBe(0);
  // Settings remember the tab and the names; Home shows the head-to-head.
  await page.click('#over-new');
  await expect(page.locator('#mode-pick [data-mode="duo"]')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#name-1')).toHaveValue('Alice');
  await expect(page.locator('#duo-h2h')).toHaveText('Alice 0 · Bob 1 · 0 draws');
  const recs = await page.evaluate(() => [localStorage.getItem('neutrochess:v1:records'), JSON.parse(localStorage.getItem('neutrochess:v1:duo-records'))]);
  expect(recs[0]).toBeNull(); // the records against the computer are untouched
  expect(Object.values(recs[1].data.games)).toEqual([expect.objectContaining({ w: 'Bob', b: 'Alice', res: '1-0', reason: 'checkmate', plies: 7 })]);
});

test.describe('by touch', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('checkmate by Black (3D, Sage): the board turns each move, and the mating move doesn\'t turn it', async ({ page }) => {
    await open(page, duoGame({ players: { w: 'Alice', b: 'Bob' } }), { view: '3d', theme: 'sage' });
    await play(page, FOOLS, { how: 'touch', names: ['Alice', 'Bob'] });
    await resultCard(page, 'Bob won', 'By checkmate.');
    await facing(page, 'b'); // still facing Black, who delivered mate
    await expect(page.locator('#pieces .pc.fallen')).toHaveCount(1);
    expect(await moveAsks(page)).toBe(0);
  });

  test('threefold repetition (2D, Sage, reduced motion)', async ({ page }) => {
    await open(page, duoGame(), { view: '2d', theme: 'sage', reducedMotion: true });
    await play(page, REPEAT, { how: 'touch' });
    await resultCard(page, 'Draw', 'By threefold repetition.');
  });

  test('draw by agreement (2D, Slate), and it counts in the head-to-head', async ({ page }) => {
    await open(page, duoGame({ players: { w: 'Alice', b: 'Bob' } }), { view: '2d', theme: 'slate' });
    await play(page, ['e2e4', 'e7e5'], { how: 'touch', names: ['Alice', 'Bob'] });
    await page.click('#btn-resign');
    await expect(page.locator('#sheet-end')).toHaveClass(/open/);
    await expect(page.locator('#end-resign-w')).toHaveText('Alice resigns');
    await expect(page.locator('#end-resign-b')).toHaveText('Bob resigns');
    await page.click('#end-draw');
    await resultCard(page, 'Draw', 'By agreement.');
    expect((await stored(page)).data.result).toEqual({ result: '1/2-1/2', reason: 'agreed' });
    await page.click('#over-new');
    await page.fill('#name-1', 'bob'); // either order, any case
    await page.fill('#name-2', 'ALICE');
    await expect(page.locator('#duo-h2h')).toHaveText('bob 0 · ALICE 0 · 1 draw');
    await page.fill('#name-2', '');
    await expect(page.locator('#duo-h2h')).toBeHidden(); // unnamed: not tallied
  });

  test('castling, en passant and promotion for both sides (3D, Walnut)', async ({ page }) => {
    await open(page, duoGame(), { view: '3d', theme: 'walnut' });
    await play(page, SPECIAL, { how: 'touch' });
    expect(await page.locator('#moves .san span').allTextContents()).toEqual(['e4', 'Nf6', 'e5', 'd5', 'exd6', 'b5', 'dxc7', 'b4', 'c4', 'bxc3', 'cxb8=Q', 'cxb2', 'Nf3', 'bxa1=N', 'Be2', 'e6', 'O-O', 'Be7', 'Qxa7', 'O-O']);
    await expect(sq(page, 'g1')).toHaveAttribute('aria-label', /white king/);
    await expect(sq(page, 'g8')).toHaveAttribute('aria-label', /black king/);
    await expect(sq(page, 'a1')).toHaveAttribute('aria-label', /black knight/);
    expect(await moveAsks(page)).toBe(0);
  });
});

test('castling, en passant and promotion for both sides by the VoiceOver path (2D, Slate, reduced motion)', async ({ page }) => {
  await open(page, duoGame(), { view: '2d', theme: 'slate', reducedMotion: true });
  await play(page, SPECIAL, { how: 'vo' });
  expect((await stored(page)).data.moves).toEqual(SPECIAL);
});

test('stalemate (3D, Slate, reduced motion, VoiceOver path)', async ({ page }) => {
  await open(page, duoGame(), { view: '3d', theme: 'slate', reducedMotion: true });
  await play(page, STALEMATE, { how: 'vo' });
  await resultCard(page, 'Draw', 'By stalemate.');
  // Reduced motion: no orbit; the board just changed sides with a short fade.
  expect(await page.evaluate(() => document.getElementById('board').classList.contains('spinning'))).toBe(false);
});

test('checkmate by White, a rematch with colours swapped, a resignation, and the review for both players (3D, Walnut)', async ({ page }) => {
  await open(page, duoGame({ players: { w: 'Alice', b: 'Bob' } }), { view: '3d', theme: 'walnut' });
  await play(page, SCHOLARS, { names: ['Alice', 'Bob'] });
  await resultCard(page, 'Alice won', 'By checkmate.');
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: Alice \d+\.\d%, Bob \d+\.\d%\.$/, { timeout: 60000 });
  await expect(page.locator('#over-rematch')).toHaveAttribute('aria-label', 'Rematch, with colours swapped');
  // Rematch: Bob has White now, and is to move at the bottom.
  await page.click('#over-rematch');
  await expect.poll(async () => (await stored(page)).data.players).toEqual({ w: 'Bob', b: 'Alice' });
  await expect(page.locator('#moves .san')).toHaveCount(0);
  await play(page, ['e2e4', 'e7e5', 'd2d4'], { names: ['Bob', 'Alice'] });
  await facing(page, 'b');
  // Bob resigns although it's Alice's move: either player can.
  await page.click('#btn-resign');
  await page.click('#end-resign-w');
  await resultCard(page, 'Alice won', 'Bob resigned.');
  await expect(page.locator('#pieces .pc.fallen')).toHaveCount(1); // his king lies down
  await expect.poll(async () => (await said(page)).at(-1)).toBe('Bob resigned. Alice won.');
  // The review: both players' accuracy by name, and the report with a column each (White first).
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: Bob \d+\.\d%, Alice \d+\.\d%\.$/, { timeout: 60000 });
  await page.click('#over-review');
  await expect(page.locator('#sheet-report')).toHaveClass(/open/);
  await expect(page.locator('#report-me')).toHaveText('Bob');
  await expect(page.locator('#report-opp')).toHaveText('Alice');
  await expect(page.locator('#report-rows tr')).toHaveCount(11);
  await page.click('#report-start'); // the game's first key moment, whoever played it (else move 1)
  await expect(page.locator('#return-live')).toBeVisible();
  await facing(page, 'b'); // reviewing doesn't turn the board
  await page.click('#return-live');
  const recs = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('neutrochess:v1:duo-records')).data.games).map((r) => [r.w, r.b, r.res, r.reason]).sort());
  expect(recs).toEqual([['Alice', 'Bob', '1-0', 'checkmate'], ['Bob', 'Alice', '0-1', 'resign']]);
  expect(await moveAsks(page)).toBe(0);
});

test('undo takes back one move, whoever made it, and the board turns back to that player', async ({ page }) => {
  await open(page, duoGame({ players: { w: 'Alice', b: 'Bob' } }), { view: '3d' });
  await play(page, ['e2e4', 'e7e5', 'g1f3'], { names: ['Alice', 'Bob'] });
  await facing(page, 'b');
  await page.click('#btn-undo');
  await expect(page.locator('#moves .san')).toHaveCount(2);
  await expect.poll(async () => (await said(page)).at(-1)).toBe('Move taken back. Alice to move.');
  await facing(page, 'w');
  await expect(page.locator('#me-name')).toHaveText('Alice');
  await page.click('#btn-undo');
  await expect(page.locator('#moves .san')).toHaveCount(1);
  await facing(page, 'b');
  let g = (await stored(page)).data;
  expect(g.moves).toEqual(['e2e4']);
  expect(g.undosBy).toEqual([1, 1]);
  expect(g.undos).toBe(2);
  // Hints work for either player and are counted per player.
  await page.click('#btn-hint');
  await expect(page.locator('#squares .sq.hint')).toHaveCount(2);
  g = (await stored(page)).data;
  expect(g.hintsBy).toEqual([0, 1]);
  // After a checkmate, undo removes the result and its record.
  await page.click('#btn-undo'); // back to the start
  await facing(page, 'w');
  await play(page, FOOLS, { names: ['Alice', 'Bob'] });
  await resultCard(page, 'Bob won', 'By checkmate.');
  await expect(page.locator('#over-stats')).toHaveText('2 moves · hints: Alice 0, Bob 1 · takebacks: Alice 2, Bob 1');
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('neutrochess:v1:duo-records')).data.games).length)).toBe(1);
  await page.click('#over-review');
  await page.click('#sheet-report [data-close]');
  await page.click('#btn-undo');
  await expect(page.locator('#moves .san')).toHaveCount(3);
  expect((await stored(page)).data.result).toBeNull();
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('neutrochess:v1:duo-records')).data.games).length)).toBe(0);
  await facing(page, 'b');
  expect(await moveAsks(page)).toBe(0);
});

test('a fixed board: White stays at the bottom, the player at the top is marked, and Turn the board can be switched on mid-game', async ({ page }) => {
  await open(page, duoGame({ players: { w: 'Alice', b: 'Bob' } }), { view: '2d', turn: false });
  await play(page, ['e2e4', 'e7e5', 'g1f3'], { names: ['Alice', 'Bob'], turn: false });
  await expect(page.locator('#opp-panel')).toHaveClass(/to-move/);
  await expect(page.locator('#status')).toHaveText('Bob to move');
  await page.click('#btn-options');
  await expect(page.locator('#opt-turn-row')).toBeVisible();
  await page.click('#opt-turn-row');
  await page.click('#sheet-options [data-close]');
  await facing(page, 'b');
  await expect(page.locator('#me-name')).toHaveText('Bob');
  await expect(page.locator('#status')).toHaveText('Your move');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:settings'))).data.turn).toBe(true);
});

test('plan mode and move review are drawn for the player holding the phone', async ({ page }) => {
  await open(page, duoGame(), { view: '2d' });
  await play(page, ['e2e4'], { how: 'vo' });
  await facing(page, 'b');
  await page.click('#btn-plan');
  await sq(page, 'e7').focus(); await page.keyboard.press('Enter'); // VoiceOver path: from, then to
  await sq(page, 'e5').focus(); await page.keyboard.press('Enter');
  // Black at the bottom: e7 is column 3 (from the left), row 6 (from the top).
  await expect(page.locator('#arrows g.plan path[fill="none"]')).toHaveAttribute('d', /^M3\.5 6\.5L3\.5 /);
  await page.click('#btn-plan');
  await play(page, ['e7e5'], { how: 'vo', startPly: 1 });
  await facing(page, 'w');
  await expect(page.locator('#arrows g.plan')).toHaveCount(0); // a new position starts a clean plan
  await page.click('#moves .san[data-ply="1"]'); // reviewing an earlier move keeps the board facing the player to move
  await expect(page.locator('#return-live')).toBeVisible();
  await page.waitForTimeout(800);
  await facing(page, 'w');
  await page.click('#return-live');
});

test.describe('the computer never moves in a two-player game', () => {
  test('not for either side, not after a reload, and not after the app is backgrounded', async ({ page }) => {
    await open(page, duoGame(), { view: '3d' });
    await waitState(page, 'player');
    await page.waitForTimeout(2500); // White to move: longer than any opponent's think time
    await play(page, ['e2e4']);
    await page.waitForTimeout(2500); // Black to move
    await page.reload();
    await waitState(page, 'player');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(2500);
    expect((await stored(page)).data.moves).toEqual(['e2e4']);
    await expect(page.locator('#moves .san')).toHaveCount(1);
    expect(await moveAsks(page)).toBe(0);
    await expect(page.locator('#status')).toHaveText('Your move');
  });

  test('not when the watchdog retries a search from a solo game that a two-player game replaced', async ({ page }) => {
    await seed(page, savedGame({ opp: 'neutro', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6'] }), setup());
    await page.goto('./');
    await waitState(page, 'player');
    await tapMove(page, 'b5', 'a4');
    await waitState(page, 'thinking');
    const asked = await moveAsks(page);
    expect(asked).toBeGreaterThan(0);
    // The watchdog fires (its retry comes 200 ms later), and meanwhile another tab saved a two-player game.
    await page.evaluate((g) => {
      window.__nc.failEngine();
      localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 2, rev: 99, tab: 'other', at: 0, data: g }));
      document.dispatchEvent(new Event('visibilitychange'));
    }, duoGame({ moves: ['d2d4', 'd7d5'] })); // White to move, as in the solo game it replaced
    await expect(page.locator('#moves .san')).toHaveCount(2);
    await page.waitForTimeout(4000); // past the retry and any reply
    expect(await moveAsks(page)).toBe(asked);
    expect((await stored(page)).data.moves).toEqual(['d2d4', 'd7d5']);
    await expect(page.locator('#status')).toHaveText('Your move');
  });

  test('not from a stale tab that was searching when the other tab started a two-player game', async ({ page, context }) => {
    await seed(page, savedGame({ opp: 'neutro', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] }), setup());
    await page.goto('./');
    const other = await context.newPage();
    await other.goto('./');
    await waitState(other, 'player');
    await tapMove(other, 'f1', 'b5');
    await waitState(other, 'thinking'); // the stale tab is searching
    await page.click('#btn-options');
    await page.click('#opt-home');
    await page.click('#mode-pick [data-mode="duo"]');
    await page.click('#play');
    await page.click('#abandon-confirm');
    await expect(page.locator('#moves .san')).toHaveCount(0);
    await expect(other.locator('#moves .san')).toHaveCount(0); // it followed the new game
    await other.waitForTimeout(4000);
    const g = await stored(page);
    expect(g.schema).toBe(2);
    expect(g.data.moves).toEqual([]);
    await expect(other.locator('#status')).toHaveText('Your move');
    await other.close();
  });
});

test('the PGN names both players (escaped) and counts hints and takebacks per player', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); navigator.clipboard.writeText = async (t) => { window.__pgn = t; }; });
  await open(page, duoGame({ players: { w: 'Al "Ace" \\ {x}', b: 'Bob' }, moves: FOOLS, result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now(), hintsBy: [2, 0], undosBy: [0, 1], hints: 2, undos: 1 }), { view: '2d' });
  await page.click('#continue-game');
  await page.click('#btn-options');
  await page.click('#opt-share');
  await expect.poll(() => page.evaluate(() => window.__pgn)).toContain('[White "Al \\"Ace\\" \\\\ {x}"]');
  const pgn = (await page.evaluate(() => window.__pgn)).replace(/\s+/g, ' '); // the movetext is wrapped at 80 columns
  expect(pgn).toContain('[Black "Bob"]');
  expect(pgn).toContain('[Result "0-1"]');
  expect(pgn).toContain('{Pass and play. Hints: Al "Ace" \\ x 2, Bob 0; takebacks: Al "Ace" \\ x 0, Bob 1} 1. f3 e5 2. g4 Qh4# {Bob won, by checkmate.} 0-1'); // how it ended, as announced (DECISIONS §30)
});
