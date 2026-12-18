// Puzzles (DECISIONS §22) end to end, in all three themes, by touch and the VoiceOver-style path, with
// and without reduced motion: one-move and multi-move puzzles, mates, promotion, castling, an alternative accepted by
// the rules core and by the engine, a wrong move, every kind of help, Retry and Next, quitting and resuming, the puzzle
// of the day, theme practice, two tabs and the engine watchdog. Puzzles are seeded as saves (crafted ones, and real
// rows of the Lichess database), so the tests don't depend on what a rebuild of the set ships.
import { test, expect } from '@playwright/test';
import { seed, savedGame, sq, move as tapMove } from './helpers.js';

const env = (data) => JSON.stringify({ schema: 1, rev: 1, data });
const setup = ({ theme = 'sage', progress = null } = {}) => ({
  'neutrochess:v1:settings': env({ sound: false, theme, mode: 'puzzle' }),
  ...(progress ? { 'neutrochess:v1:puzzles': env(progress) } : {}),
});
// Crafted: two rooks against a king; after 1...Kh8 both Rb8# and Ra8# mate.
const TWO_MATES = { id: 'T2MAT', fen: '6k1/RR6/8/8/8/8/8/4K3 b - - 0 1', line: ['g8h8', 'b7b8'], rating: 600, themes: ['mate', 'mateIn1'] };
// Crafted: mate in 2 (2.Rb8+ Kh7 3.Rh2#); 2.Ra8+ mates in 2 as well.
const MATE2 = { id: 'TMAT2', fen: '7k/8/5K2/8/8/8/R7/1R6 b - - 0 1', line: ['h8g8', 'b1b8', 'g8h7', 'a2h2'], rating: 900, themes: ['mate', 'mateIn2'] };
// Crafted: a rook up, Black's queen drops to d5. 2.Rxd5 is the line; 2.Qxd5 is as good; 2.f3 is a blunder.
const HANGING = { id: 'THANG', fen: '6k1/5ppp/2q5/R7/8/8/5PPP/3Q2K1 b - - 0 1', line: ['c6d5', 'a5d5'], rating: 1000, themes: ['crushing', 'hangingPiece'] };
// Real puzzles from the Lichess database (CC0).
const BACKRANK3 = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 451, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const PROMOTE_B = { id: 'us82F', fen: '7B/8/4K3/3p4/3P4/2pk4/8/8 w - - 0 74', line: ['e6d5', 'c3c2', 'h8f6', 'c2c1q'], rating: 489, themes: ['advancedPawn', 'crushing', 'endgame', 'promotion'] };
const PROMOTE_W = { id: '9OVqg', fen: '8/2P5/8/2r5/p1k2R2/8/4K3/8 b - - 1 56', line: ['c4b5', 'f4f5', 'c5f5', 'c7c8q'], rating: 1188, themes: ['advancedPawn', 'crushing', 'deflection', 'endgame', 'pin', 'promotion'] };
const CASTLE_MATE = { id: 'YYFFU', fen: 'r3r1k1/p5Rp/1n6/3pB3/8/8/P5PP/4K2R b K - 0 29', line: ['g8f8', 'e1g1'], rating: 904, themes: ['discoveredAttack', 'endgame', 'mate', 'mateIn1'] };

// A puzzle as the app saves it, not started yet (the opponent's move plays first).
const save = (p, pz = {}, extra = {}) => ({
  id: 'pz-test-' + p.id, mode: 'puzzle', color: p.fen.split(' ')[1] === 'w' ? 'b' : 'w', fen: p.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
  pz: { id: p.id, line: p.line, rating: p.rating, themes: p.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null, ...pz },
  ...extra,
});

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
  await page.addInitScript(() => {
    window.__said = [];
    new MutationObserver(() => { const t = document.getElementById('announcer')?.textContent; if (t && window.__said.at(-1) !== t) window.__said.push(t); })
      .observe(document, { subtree: true, childList: true, characterData: true });
    window.__asks = []; // every engine request the app makes ({ game, opts }), logged by the app under webdriver
  });
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

const said = (page) => page.evaluate(() => window.__said);
const heard = (page, re) => expect.poll(async () => (await said(page)).some((t) => re.test(t)), { timeout: 10000 }).toBe(true);
const judgeAsks = (page) => page.evaluate(() => window.__asks.filter((m) => m.opts && m.opts.judge).length);
const moveAsks = (page) => page.evaluate(() => window.__asks.filter((m) => m.opts && !m.opts.hint && !m.opts.analyse && !m.opts.judge).length);
const puz = (page) => page.evaluate(() => window.__nc.puzzle());
const progress = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:puzzles') || 'null')?.data);
const yourMove = (page) => page.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 15000 });
const geo = (page, name) => page.evaluate((n) => window.__nc.squareGeometry().find((q) => q.name === n), name);

// One move through the UI: 'touch' (a finger on the piece where it's drawn, then on the square), 'vo' (focus and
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

const puzzleKey = (p, opts) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data: save(p, opts.pz, opts.extra) });
async function open(page, p, opts = {}) {
  if (opts.reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, opts.game || null, { ...setup(opts), 'neutrochess:v1:puzzle': puzzleKey(p, opts) });
  await page.goto('./');
  await expect(page.locator('#game')).toBeVisible();
  await yourMove(page);
}
// Another puzzle in the same test: written to storage (progress kept), then a reload (the app was opened onto it).
async function reopen(page, p, opts = {}) {
  await page.emulateMedia({ reducedMotion: opts.reducedMotion ? 'reduce' : 'no-preference' });
  const { 'neutrochess:v1:settings': st } = setup(opts);
  await page.evaluate((kv) => { for (const [k, v] of kv) localStorage.setItem(k, v); }, [['neutrochess:v1:settings', st], ['neutrochess:v1:puzzle', puzzleKey(p, opts)]]);
  await page.reload();
  await yourMove(page);
}

// Plays the solver's moves of the line from where the puzzle is, checking each verdict, that the board faces the solver,
// and that each reply is spoken before the next move (as a person would hear it).
async function solve(page, p, how, from = 1) {
  for (let i = from; i < p.line.length; i += 2) {
    await yourMove(page);
    expect(await page.evaluate(() => window.__nc.facing())).toBe(p.fen.split(' ')[1] === 'w' ? 'b' : 'w');
    const n = (await said(page)).length;
    await input(page, p.line[i], how);
    await expect(page.locator('#feedback')).toContainText('Best move');
    if (i + 1 < p.line.length) await expect.poll(async () => (await said(page)).slice(n).some((t) => / played .+\. Your move\.$/.test(t)), { timeout: 10000 }).toBe(true);
  }
}

test('from Home: the Puzzles module, Start, the opponent\'s move first, a solve is rated, and Next is one tap (Sage, touch)', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa', moves: ['e2e4', 'e7e5'] }), { 'neutrochess:v1:settings': env({ sound: false, mode: 'puzzle' }) });
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/); // launched with puzzles last and none in progress: Home (§37)
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  await page.click('#tab-puzzle');
  await expect(page.locator('#puzzle-setup')).toBeVisible();
  await expect(page.locator('#pz-rating')).toHaveText('1,200?');
  await expect(page.locator('#diff-pick [data-diff="normal"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#color-pick')).toBeHidden();
  await expect(page.locator('#play-label')).toHaveText('Start a puzzle');
  await expect(page.locator('#play-sub')).toHaveText('Normal · any theme');
  await expect(page.locator('#continue-puzzle')).toBeHidden(); // no puzzle to go back to
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', /^Continue vs Rosa\. Move 2 · Your move\.$/); // the game in progress is one tap away
  await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await yourMove(page);
  const p = await puz(page);
  expect(Math.abs(p.rating - 1100)).toBeLessThanOrEqual(150); // Normal: 100 below the starting 1,200
  expect(p.moves).toEqual([p.line[0]]); // the opponent's move has been played
  await heard(page, /^Puzzle, rated \d+\. (White|Black) played .+\. (White|Black) to play: (mate in \d|find the win)\.$/);
  await expect(page.locator('#moves .san')).toHaveCount(1);
  await expect(page.locator('#status')).toHaveText('Your move');
  await expect(page.locator('#opp-name')).toHaveText('Puzzle');
  await expect(page.locator('#opp-rating')).toHaveText(`Rated ${p.rating}`);
  await expect(page.locator('#feedback .pz-goal')).toHaveText(/^(Mate in \d|Find the win|Checkmate)$/);
  // The keys: Solution and Next in Resign's and Undo's places.
  expect(await page.evaluate(() => [...document.querySelectorAll('.actions .action:not([hidden])')].map((b) => b.id))).toEqual(['btn-options', 'btn-solution', 'btn-plan', 'btn-hint', 'btn-next']);
  await solve(page, p, 'touch');
  await expect(page.locator('#status')).toHaveText(/^Solved \+\d+$/);
  await expect(page.locator('#feedback')).toContainText('Solved');
  await expect(page.locator('#btn-next')).toHaveClass(/ready/);
  await expect(page.locator('#btn-retry')).toBeVisible();
  await heard(page, /Solved! Rating 1,?\d+, up \d+\./);
  const d = await progress(page);
  expect(Object.keys(d.att)).toEqual([p.id]);
  expect(d.att[p.id][1]).toBe(1);
  expect(await moveAsks(page)).toBe(0); // the computer never plays a move in a puzzle
  // The game in progress against Rosa was never touched.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves)).toEqual(['e2e4', 'e7e5']);
  await page.click('#btn-next');
  await yourMove(page);
  const q = await puz(page);
  expect(q.id).not.toBe(p.id);
  await expect(page.locator('#feedback')).not.toContainText('Best move'); // a fresh line
  await expect(page.locator('#btn-next')).not.toHaveClass(/ready/);
});

test('a mate in one with two mates: the other mate is accepted at once (2D, Walnut, VoiceOver path, reduced motion)', async ({ page }) => {
  await open(page, TWO_MATES, { theme: 'walnut', reducedMotion: true });
  await heard(page, /^Puzzle, rated 600\. Black played king to h8\. White to play: mate in 1\.$/);
  await input(page, 'a7a8', 'vo'); // not the line's Rb8#
  await expect(page.locator('#feedback')).toContainText('Ra8#');
  await expect(page.locator('#feedback')).toContainText('Best move');
  await expect(page.locator('#feedback')).toContainText('Solved');
  await expect(page.locator('#status')).toHaveText(/^Solved \+\d+$/);
  await heard(page, /^You played rook to a8, checkmate\. Best move\. Solved! Rating /);
  expect(await judgeAsks(page)).toBe(0); // a checkmate needs no engine
  await expect(page.locator('.sq.pz-ok')).toHaveCount(1);
  await expect(page.locator('.sq.pz-ok')).toHaveAttribute('aria-label', /^a8/);
});

test('a mate in three by touch: replies play from the line, the board faces the solver, the solver mates (Slate)', async ({ page }) => {
  await open(page, BACKRANK3, { theme: 'slate' });
  await solve(page, BACKRANK3, 'touch');
  await expect(page.locator('#feedback')).toContainText('Solved');
  await expect(page.locator('#moves .san')).toHaveCount(6);
  await expect(page.locator('#moves .san span').last()).toHaveText('Rxe8#');
  const words = await said(page);
  expect(words).toContain('Black played bishop to d8. Your move.');
  expect(await judgeAsks(page)).toBe(0);
});

test('promotion and castling: Black promotes by the VoiceOver path (2D, Slate); White by touch (Walnut); castling mates (2D, Sage)', async ({ page }) => {
  await open(page, PROMOTE_B, { theme: 'slate' });
  expect(await page.evaluate(() => window.__nc.facing())).toBe('b'); // the solver's side at the bottom
  await solve(page, PROMOTE_B, 'vo');
  await expect(page.locator('#feedback')).toContainText('c1=Q');
  await expect(page.locator('#feedback')).toContainText('Solved');
  await reopen(page, PROMOTE_W, { theme: 'walnut' });
  await solve(page, PROMOTE_W, 'touch');
  await expect(page.locator('#feedback')).toContainText('c8=Q');
  await expect(page.locator('#feedback')).toContainText('Solved');
  await reopen(page, CASTLE_MATE, { theme: 'sage' });
  await input(page, 'e1g1', 'click');
  await expect(page.locator('#feedback')).toContainText('O-O#');
  await expect(page.locator('#feedback')).toContainText('Solved');
});

test('a wrong move: judged in the worker, named, tinted red, taken back, and counted as a miss at once (Sage)', async ({ page }) => {
  await open(page, HANGING);
  await input(page, 'f2f3', 'click');
  await expect(page.locator('#status')).toHaveText(/Checking…|Try again/);
  await expect(page.locator('#feedback')).toContainText('f3', { timeout: 10000 });
  await expect(page.locator('#feedback')).toContainText('Blunder');
  await expect(page.locator('.sq.pz-no')).toHaveCount(1);
  await expect(page.locator('#status')).toHaveText('Try again');
  await heard(page, /^You played pawn to f3\. Blunder\. Try again\.$/);
  // Counted as a miss straight away, so quitting now can't undo it.
  let d = await progress(page);
  expect(d.att.THANG[1]).toBe(0);
  // Then it's taken back, and the line still works; solving now shows the change the miss made.
  await expect(page.locator('#moves .san')).toHaveCount(1, { timeout: 5000 });
  await yourMove(page);
  await expect(page.locator('.sq.pz-no')).toHaveCount(0);
  await input(page, 'a5d5', 'click');
  await expect(page.locator('#feedback')).toContainText('Solved');
  await expect(page.locator('#status')).toHaveText(/^First try missed · −\d+$/);
  d = await progress(page);
  expect(d.att.THANG[1]).toBe(0); // the first result stands
  expect(await judgeAsks(page)).toBe(1);
});

test('the engine accepts a move as good as the line\'s: on the last move it solves; earlier it\'s taken back without a penalty', async ({ page }) => {
  await open(page, HANGING, { theme: 'slate' });
  await input(page, 'd1d5', 'click'); // Qxd5: as good as Rxd5 (it even mates)
  await expect(page.locator('#feedback')).toContainText('Excellent', { timeout: 10000 });
  await expect(page.locator('#feedback')).toContainText('Solved');
  await expect(page.locator('#status')).toHaveText(/^Solved \+\d+$/);
  expect((await progress(page)).att.THANG[1]).toBe(1);
  await reopen(page, MATE2, { theme: 'sage' });
  await input(page, 'a2a8', 'click'); // Ra8+ also mates in 2, but it isn't the line's move
  await expect(page.locator('#feedback')).toContainText('Also good', { timeout: 10000 });
  await expect(page.locator('#opp-say')).toHaveText('That works too, but the puzzle has another line.');
  await heard(page, /^You played rook to a8, check\. That works too, but the puzzle has another line\. Try again\.$/);
  await expect(page.locator('#moves .san')).toHaveCount(1, { timeout: 5000 }); // taken back
  expect((await progress(page)).att.TMAT2).toBeUndefined(); // no penalty
  await solve(page, MATE2, 'click');
  await expect(page.locator('#status')).toHaveText(/^Solved \+\d+$/);
  expect((await progress(page)).att.TMAT2[1]).toBe(1);
});

test('help: the nudge, the piece, the move and the solution, each announced and scored; Retry is unrated (Walnut)', async ({ page }) => {
  await open(page, MATE2, { theme: 'walnut' });
  await page.click('#btn-hint'); // 1: the nudge
  await expect(page.locator('#opp-say')).toHaveText('There\'s a forced mate. Look at checks first.');
  await heard(page, /^Hint: There's a forced mate\. Look at checks first\.$/);
  await expect(page.locator('.sq.hint')).toHaveCount(0);
  await page.click('#btn-hint'); // 2: the piece
  await expect(page.locator('.sq.hint')).toHaveCount(1);
  await expect(page.locator('.sq.hint')).toHaveAttribute('aria-label', /^b1, white rook/);
  await expect(page.locator('#arrows line')).toHaveCount(0);
  await heard(page, /^Hint: the rook on b1\.$/);
  await page.click('#btn-hint'); // 3: the move
  await expect(page.locator('.sq.hint')).toHaveCount(2);
  await expect(page.locator('#arrows line')).toHaveCount(1);
  await heard(page, /^Hint: rook to b8, check\.$/);
  await input(page, 'b1b8', 'click');
  await yourMove(page);
  await page.click('#btn-hint'); // the next move starts again from the piece (the nudge was already given)
  await expect(page.locator('.sq.hint')).toHaveAttribute('aria-label', /^a2, white rook/);
  await input(page, 'a2h2', 'click');
  await expect(page.locator('#status')).toHaveText(/^First try missed · −\d+$/); // solved with the piece shown: a miss
  expect((await progress(page)).att.TMAT2[1]).toBe(0);
  // Retry: the same puzzle again, unrated.
  await page.click('#btn-retry');
  await yourMove(page);
  expect((await puz(page)).rated).toBe(false);
  await solve(page, MATE2, 'click');
  await expect(page.locator('#status')).toHaveText('Practice · unrated');
  await heard(page, /Solved! Practice. Unrated./);
  expect((await progress(page)).att.TMAT2[1]).toBe(0);
  // The nudge alone: half a win.
  await reopen(page, TWO_MATES);
  await page.click('#btn-hint');
  await input(page, 'b7b8', 'click');
  await expect(page.locator('#feedback')).toContainText('Solved');
  await expect(page.locator('#status')).toHaveText(/^Half credit · [−+]\d+$/);
  await heard(page, /Solved with help! Half credit. Rating/);
  expect((await progress(page)).att.T2MAT[1]).toBe(0.5);
  // The solution: the rest of the line plays, Missed.
  await reopen(page, BACKRANK3, { reducedMotion: true });
  await input(page, 'c1c8', 'click');
  await yourMove(page);
  await page.click('#btn-solution');
  await expect(page.locator('#moves .san')).toHaveCount(6, { timeout: 10000 });
  await expect(page.locator('#feedback')).toContainText('Solution');
  await expect(page.locator('#status')).toHaveText(/^Missed −\d+$/);
  await heard(page, /That was the solution\./);
  expect((await progress(page)).att.Pkr3J[1]).toBe(0);
  await expect(page.locator('#btn-hint')).toBeDisabled();
});

test('quitting and resuming mid-puzzle: a reload, a reply that was due, Home and back, and the game in progress is kept', async ({ page }) => {
  // WebKit reports an interrupted Stockfish WASM download as a CORS error. Wait for
  // the UCI handshake before each move, so the reload still interrupts the reply or verdict.
  const ready = () => page.waitForFunction(() => window.__nc.engineReady());
  await open(page, BACKRANK3, { game: savedGame({ opp: 'pip', moves: ['d2d4'] }) });
  await ready();
  await input(page, 'c1c8', 'click');
  await yourMove(page);
  await page.reload(); // killed mid-puzzle: it comes back exactly where it was
  await yourMove(page);
  expect((await puz(page)).moves).toEqual(BACKRANK3.line.slice(0, 3));
  await expect(page.locator('#feedback')).toContainText('Rc8+');
  await heard(page, /^Puzzle, rated 451\. White to play: mate in 3\. Your move\.$/);
  // Killed with the opponent's reply still to come: it plays after the reload.
  await ready();
  await input(page, 'c8d8', 'click');
  await page.reload();
  await yourMove(page);
  expect((await puz(page)).moves).toEqual(BACKRANK3.line.slice(0, 5));
  // A wrong move (waiting for its verdict, or judged and about to be taken back) is gone after a reload.
  await ready();
  await input(page, 'd8d7', 'click');
  await page.reload();
  await yourMove(page);
  expect((await puz(page)).moves).toEqual(BACKRANK3.line.slice(0, 5));
  // Home: Continue goes back to the game in progress or the puzzle; the Puzzles module's button continues the puzzle.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  // Both are in progress: the puzzle on screen comes first, the game second.
  await expect(page.locator('#resume .resume-card:not([hidden])')).toHaveCount(1);
  await expect(page.locator('#resume .resume-card:not([hidden])').first()).toHaveAttribute('id', 'continue-puzzle');
  await expect(page.locator('#continue-puzzle')).toHaveAttribute('aria-label', /^Resume puzzle\. Rated \d+\. Mate in 3/);
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', /^Continue vs Pip\./);
  await page.click('#tab-puzzle');
  await expect(page.locator('#play-label')).toHaveText('Continue the puzzle');
  await page.click('#tab-home');
  await expect(page.locator('#continue-game')).toBeVisible();
  await page.click('#continue-game');
  await expect(page.locator('#opp-name')).toHaveText('Pip');
  await expect(page.locator('#moves .san span').first()).toHaveText('d4');
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#home-feature > button')).toHaveAttribute('id', 'continue-game'); // the game is on screen now
  await page.click('#continue-puzzle'); // one tap back to the puzzle
  await yourMove(page);
  expect((await puz(page)).moves).toEqual(BACKRANK3.line.slice(0, 5));
  await input(page, 'd8e8', 'click');
  await expect(page.locator('#feedback')).toContainText('Solved');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves[0])).toBe('d2d4');
});

test('the puzzle of the day, theme practice and difficulty', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false, mode: 'puzzle' }) });
  await page.goto('./');
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-daily-sub')).toHaveText(/^(Mate in \d|Checkmate|Find the win)$/); // today's goal, as on Home (18 December review QW3)
  await page.click('#pz-daily');
  await yourMove(page);
  const p = await puz(page);
  expect(p.daily).toBe(await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }));
  await expect(page.locator('#opp-name')).toHaveText('Daily puzzle'); // one name (18 December review QW3)
  await page.click('#btn-solution');
  await expect(page.locator('#feedback')).toContainText('Solution', { timeout: 10000 });
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#next-puzzle .rc-title')).toHaveText('Start a puzzle'); // Home's row: today's is done
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-daily')).toHaveClass(/done/);
  await expect(page.locator('#pz-daily')).toContainText('Done today');
  // Theme practice and difficulty, remembered.
  await page.selectOption('#pz-theme', 'fork');
  await page.click('#diff-pick [data-diff="harder"]');
  await expect(page.locator('#diff-pick [data-diff="harder"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#play-sub')).toHaveText('Harder · Fork');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:settings')).data);
  expect([s.ptheme, s.pdiff, s.mode]).toEqual(['fork', 'harder', 'puzzle']);
  await page.click('#play');
  await yourMove(page);
  const q = await puz(page);
  expect(q.themes).toContain('fork');
  await page.reload();
  await page.click('#btn-next'); // a fork again
  await yourMove(page);
  expect((await puz(page)).themes).toContain('fork');
});

test('the engine watchdog: no verdict in time is a miss, the board is never stuck, and the move can be tried again', async ({ page }) => {
  await open(page, HANGING);
  await page.evaluate(() => { window.__holdJudge = true; }); // the engine never answers
  await input(page, 'h2h3', 'click');
  await expect(page.locator('#status')).toHaveText('Checking…');
  await page.evaluate(() => window.__nc.failEngine()); // the watchdog fires
  await expect(page.locator('#feedback')).toContainText('Mistake');
  await expect(page.locator('#moves .san')).toHaveCount(1, { timeout: 5000 });
  await yourMove(page);
  expect((await progress(page)).att.THANG[1]).toBe(0);
  await input(page, 'a5d5', 'click');
  await expect(page.locator('#feedback')).toContainText('Solved');
});

test('two tabs: both tabs\' results are kept', async ({ page, context }) => {
  await open(page, TWO_MATES);
  const other = await context.newPage();
  await other.goto('./');
  await yourMove(other);
  await input(page, 'b7b8', 'click');
  await expect(page.locator('#feedback')).toContainText('Solved');
  // The other tab follows (same puzzle key), then solves a different puzzle of its own.
  await other.evaluate(() => { localStorage.setItem('neutrochess:v1:puzzle', JSON.stringify({ schema: 1, rev: 99, tab: 'x', at: 0, data: { id: 'pz-x', mode: 'puzzle', color: 'w', fen: '7k/8/5K2/8/8/8/R7/1R6 b - - 0 1', moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, pz: { id: 'TMAT2', line: ['h8g8', 'b1b8', 'g8h7', 'a2h2'], rating: 900, themes: ['mate', 'mateIn2'], open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } } })); });
  await other.reload();
  await yourMove(other);
  for (const u of ['b1b8', 'a2h2']) { await yourMove(other); await input(other, u, 'click'); }
  await expect(other.locator('#feedback')).toContainText('Solved');
  const d = await progress(page);
  expect(Object.keys(d.att).sort()).toEqual(['T2MAT', 'TMAT2']);
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-solved')).toHaveText('2');
  await expect(page.locator('#pz-streak')).toHaveText('2');
  await other.close();
});
