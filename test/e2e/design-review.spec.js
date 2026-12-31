// The design review (Design Review.md, DECISIONS §38): each action says what it does before you tap it. Its "checks
// for a revision" are the first three tests; the rest are its other findings.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { seed, savedGame, duoGame, waitState, move, sq, noClipping, reachable, START } from './helpers.js';
import { COURSES, readLine } from '../../src/course.js';
import { dateKey, parseSet, inTheme } from '../../src/puzzle.js';
import { RUNGS } from '../../src/story.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const SET = (extra = {}) => ({ 'neutrochess:v1:settings': env({ sound: false, ...extra }) });
const onBoard = (page) => expect(page.locator('#home')).not.toHaveClass(/open/);
const homeQuietly = async (page) => { await page.click('#btn-options'); await page.click('#opt-home'); await expect(page.locator('#home')).toHaveClass(/open/); };
const stored = (page, k = 'game') => page.evaluate((key) => (JSON.parse(localStorage.getItem(`neutrochess:v1:${key}`) || 'null') || {}).data, k);
const big = (page) => page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));

test('a game in progress: Home\'s button continues it and New game is its own row, each named before the tap', async ({ page }) => {
  await seed(page, savedGame({ id: 'g-aiko', opp: 'aiko', color: 'b', chose: 'b', feedback: true, moves: ['e2e4', 'e7e5', 'g1f3'] }), SET({ opp: 'aiko', color: 'b', feedback: true }));
  await page.goto('./');
  await waitState(page, 'player'); // a game in progress opens on the board
  await homeQuietly(page);
  // One resume target, plus a separate action for replacing the game.
  await expect(page.locator('#play')).toBeHidden();
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Continue vs Aiko. Move 2 · Your move.');
  await expect(page.locator('#next-game')).toHaveAttribute('aria-label', 'New game vs Aiko. Computer · as Black · Evaluation off · Feedback on.');
  await expect(page.locator('.tables button:visible').last()).toHaveId('next-game');
  // Continue: 1 tap, the same game.
  await page.click('#continue-game');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(await stored(page)).toMatchObject({ id: 'g-aiko', moves: ['e2e4', 'e7e5', 'g1f3'] });
  // New game: 1 tap and the confirmation that names what goes; Cancel keeps the game, and Home.
  await homeQuietly(page);
  await page.click('#next-game');
  await expect(page.locator('#sheet-abandon')).toHaveClass(/open/);
  await expect(page.locator('#abandon-title')).toHaveText('Start a new game?');
  await page.locator('#sheet-abandon [data-close]').click();
  await expect(page.locator('#home')).toHaveClass(/open/);
  expect((await stored(page)).id).toBe('g-aiko');
  await page.click('#next-game'); await page.click('#abandon-confirm');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Aiko');
  const fresh = await stored(page);
  expect(fresh.id).not.toBe('g-aiko');
  expect(fresh).toMatchObject({ opp: 'aiko', chose: 'b', feedback: true });
  // Finished: Home's button is your last computer set-up again, and the row goes.
  await waitState(page, ['player', 'thinking', 'waiting']);
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await homeQuietly(page);
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Aiko as Black. Evaluation off · Feedback on.');
  await expect(page.locator('#next-game')).toBeHidden();
});

test('a two-player game in progress: Home\'s button continues it, named by the players', async ({ page }) => {
  await seed(page, duoGame({ players: { w: 'Ada', b: 'Ben' }, moves: ['e2e4'] }), SET({ names: ['Ada', 'Ben'], opp: 'rosa', color: 'w' }));
  await page.goto('./');
  await waitState(page, 'player');
  await homeQuietly(page);
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Continue Ada v Ben. Move 1 · Ben to move.');
  await expect(page.locator('#next-game')).toHaveAccessibleName(/^New game vs Rosa\. /); // your last computer set-up
  await page.click('#continue-game');
  await onBoard(page);
  expect(await stored(page)).toMatchObject({ mode: 'duo', moves: ['e2e4'] });
});

// REVIEW.md 2026-12 design rank 2: an untouched board is a first move to make, not a save; New game shows its set-up.
test('Home before move one: the featured board invites the first move with its seat and turn, and never says Continue', async ({ page }) => {
  const feature = page.locator('#home-feature #continue-game'), meta = feature.locator('.rc-sub'), title = feature.locator('.rc-title');
  const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8'], rating: 1418, themes: ['mate'] };
  const busy = { // a Story game and a puzzle in progress beside it, as in IMG_8267.png
    'neutrochess:v1:story-game': env({ id: 's-pip', mode: 'story', opp: 'pip', color: 'w', chose: 'w', fen: START, moves: ['e2e4', 'e7e5'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null }, 3),
    'neutrochess:v1:puzzle': env({ id: 'pz', mode: 'puzzle', color: 'b', fen: P.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
      pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } }),
  };
  await page.route('**/stockfish/**', (r) => r.abort()); // the computer never replies, so Black's board stays untouched
  await seed(page, savedGame({ opp: 'rosa', color: 'w', moves: [] }), { ...SET({ opp: 'rosa', color: 'w' }), ...busy });
  await page.goto('./');
  await waitState(page, 'player');
  await homeQuietly(page);
  await expect(title).toHaveText('Play Rosa');
  await expect(meta).toHaveText('White · Your move');
  await expect(feature).toHaveAttribute('aria-label', 'Play Rosa. White · Your move.'); // visible and spoken agree
  await expect(page.locator('#home')).not.toContainText('Not started · Your move');
  await expect(page.locator('#next-game .rc-sub')).toHaveText('You v Rosa');
  await expect(page.locator('#next-game')).toHaveAccessibleName('New game vs Rosa. Computer · as White · Evaluation and feedback off.'); // what a new game would be
  await expect(page.locator('#continue-story')).toBeVisible(); await expect(page.locator('#continue-puzzle')).toBeVisible();
  await feature.focus(); await page.keyboard.press('Enter'); // the same route, by keyboard: back to that board
  await onBoard(page);
  // A move made: Continue, with the move number.
  await move(page, 'e2', 'e4');
  await homeQuietly(page);
  await expect(title).toHaveText('Continue vs Rosa');
  await expect(meta).toHaveText('Move 1 · Rosa to move');
});

for (const [name, game, setup, want] of [
  ['as Black, with the computer to move', savedGame({ opp: 'rosa', color: 'b', chose: 'b' }), { color: 'b' }, ['Play Rosa', '', 'Black · Rosa to move', 'as Black · Evaluation and feedback off']],
  ['an imported position', savedGame({ opp: 'rosa', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', from: { by: 'fen', ply: 0 } }), {}, ['Play Rosa', 'Imported position', 'White · Your move', 'as White · Evaluation and feedback off']],
  ['a Play here game, before its first new move', savedGame({ opp: 'rosa', moves: ['e2e4', 'e7e5'], from: { by: 'review', ply: 2 } }), {}, ['Play Rosa', 'Set position', 'White · Your move', 'as White · Evaluation and feedback off']],
  ['two players', duoGame({ players: { w: 'Ada', b: 'Ben' } }), { names: ['Ada', 'Ben'] }, ['Play Ada v Ben', '', 'Ada moves first as White', 'as White · Evaluation and feedback off']],
]) {
  test(`Home before move one, ${name}`, async ({ page }) => {
    await page.route('**/stockfish/**', (r) => r.abort());
    await seed(page, game, SET({ opp: 'rosa', color: 'w', ...setup }));
    await page.goto('./');
    await expect(page.locator('#home')).not.toHaveClass(/open/);
    await homeQuietly(page);
    const card = page.locator('#home-feature #continue-game');
    await expect(card.locator('.rc-title')).toHaveText(want[0]);
    const said = `${want[1] ? `${want[1]} · ` : ''}${want[2]}`;
    await expect(card.locator('.rc-sub')).toHaveText(said);
    await expect(card).toHaveAttribute('aria-label', `${want[0]}. ${said}.`);
    await expect(page.locator('#next-game')).toHaveAccessibleName(`New game vs Rosa. Computer · ${want[3]}.`);
  });
}

// REVIEW.md 2026-12 design rank 3: a command that can't work yet looks unavailable and says when it will.
const optRow = async (page, id) => page.locator(`#${id}`).evaluate((b) => {
  const lum = (c) => { const [r, g, bl] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const ink = lum(getComputedStyle(b).color), bg = lum(getComputedStyle(document.getElementById('sheet-options')).backgroundColor);
  const why = document.getElementById(`${b.id}-why`);
  return { disabled: b.disabled, why: why.textContent, shown: why.getClientRects().length > 0, contrast: (Math.max(ink, bg) + 0.05) / (Math.min(ink, bg) + 0.05), h: b.getBoundingClientRect().height };
});
async function expectOptions(page, want) {
  await page.click('#btn-options');
  await expect(page.locator('#sheet-options')).toHaveClass(/open/);
  for (const [id, why] of Object.entries(want)) {
    const r = await optRow(page, id), name = { 'opt-share': 'Share game (PGN)', 'opt-report': 'Game report' }[id];
    expect(r, id).toMatchObject({ disabled: !!why, why, shown: !!why });
    expect(r.h, id).toBeGreaterThanOrEqual(44);
    expect(r.contrast, `${id} ink`).toBeGreaterThanOrEqual(why ? 4.5 : 10); // readable when off, and visibly not the enabled ink
    if (why) expect(r.contrast, `${id} ink`).toBeLessThan(7);
    const button = page.getByRole('button', { name, exact: true }); // the name is the command alone; the reason is its description
    await expect(button).toHaveAttribute('aria-describedby', `${id}-why`);
    if (why) await expect(button).toBeDisabled(); else await expect(button).toBeEnabled();
  }
}

test('Options: Share and Game report look unavailable until they work, and say when', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa' }), SET({ opp: 'rosa' }));
  await page.goto('./');
  await waitState(page, 'player');
  await expectOptions(page, { 'opt-share': 'After a move', 'opt-report': 'After the game' }); // untouched
  await page.locator('#sheet-options [data-close]').click();
  await move(page, 'e2', 'e4');
  await expectOptions(page, { 'opt-share': '', 'opt-report': 'After the game' }); // live
  await page.locator('#sheet-options [data-close]').click();
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await page.click('#over-board');
  await expectOptions(page, { 'opt-share': '', 'opt-report': '' }); // finished: the report opens
  await page.click('#opt-report');
  await expect(page.locator('#sheet-report')).toHaveClass(/open/);
});

test('Options, reopened from Records, two players, a puzzle and a drill: each row says why it is off', async ({ page }) => {
  const done = savedGame({ id: 'g-old', opp: 'rosa', moves: ['e2e4', 'e7e5'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now() });
  await seed(page, duoGame({ players: { w: 'Ada', b: 'Ben' } }), { ...SET(), 'neutrochess:v1:history': env({ games: { 'g-old': { at: Date.now(), g: done } } }) });
  await page.goto('./');
  await waitState(page, 'player');
  await expectOptions(page, { 'opt-share': 'After a move', 'opt-report': 'After the game' }); // two players, untouched
  await page.click('#opt-records');
  await page.locator('#records .past').first().click(); // reopened: history, with its report
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await page.click('#over-board');
  await expectOptions(page, { 'opt-share': '', 'opt-report': '' });
  await page.locator('#sheet-options [data-close]').click();
  // A puzzle and a course line are practice, not games.
  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-puzzle'); await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expectOptions(page, { 'opt-share': 'Games only', 'opt-report': 'Games only' });
  await page.click('#opt-home');
  await page.click('#tab-courses'); await page.click('[data-course="italian"]'); await page.click('#courses-play');
  await expect(page.locator('#courses')).not.toHaveClass(/open/);
  await expectOptions(page, { 'opt-share': 'Games only', 'opt-report': 'Games only' });
});

// REVIEW.md 2026-12 design rank 5 (W73, W78): without the puzzle set, Start used to close Home onto an empty game.
test('Puzzles, the set unreachable: Home stays, Start becomes Try again and says why, and a tap that reaches it starts', async ({ page }) => {
  let block = true;
  await page.route('**/puzzles.txt', (r) => (block ? r.abort() : r.continue()));
  await seed(page, null, SET());
  await page.goto('./');
  await page.click('#tab-puzzle');
  await page.click('#play');
  await expect(page.locator('#play-label')).toHaveText('Try again');
  await expect(page.locator('#play-sub')).toHaveText('Puzzles couldn’t be loaded');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Try again. Puzzles couldn’t be loaded.');
  await expect(page.locator('#announcer')).toHaveText('Puzzles couldn’t be loaded. Try again.'); // polite, once
  await expect(page.locator('#pz-daily-sub')).toHaveText('Couldn’t load. Tap to try again.');
  await page.waitForTimeout(2600); // longer than a toast: nothing has gone
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#play-label')).toHaveText('Try again');
  await expect(page.locator('#play')).toBeFocused(); // where the tap was
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:puzzle'))).toBeNull(); // no empty game saved
  block = false;
  await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await waitState(page, 'player');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:puzzle'))).data.pz.id).toBeTruthy();
});

test('Puzzles, the set unreachable from Home\'s row: the row says why and Home stays', async ({ page }) => {
  await page.route('**/puzzles.txt', (r) => r.abort());
  await seed(page, null, SET());
  await page.goto('./');
  await page.click('#next-puzzle');
  await expect(page.locator('#next-puzzle .rc-sub')).toHaveText('Couldn’t load. Tap to try again.');
  await expect(page.locator('#next-puzzle')).toHaveAttribute('aria-label', /Puzzles couldn’t be loaded\. Tap to try again\.$/);
  await expect(page.locator('#home')).toHaveClass(/open/);
});

test('Puzzles, the set unreachable for Next: the puzzle on the board stays, and isn\'t counted as left', async ({ page }) => {
  const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 1418, themes: ['mate'] };
  await page.route('**/puzzles.txt', (r) => r.abort());
  await seed(page, null, { ...SET({ mode: 'puzzle' }), 'neutrochess:v1:puzzle': env({ id: 'pz-on', mode: 'puzzle', color: 'w', fen: P.fen, moves: ['b8b6', 'c1c8'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
    pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } }) });
  await page.goto('./');
  await waitState(page, 'player');
  await page.click('#btn-next');
  await expect(page.locator('#toast')).toHaveText('Puzzles couldn’t be loaded. Try again.');
  const saved = await page.evaluate(() => ({ g: JSON.parse(localStorage.getItem('neutrochess:v1:puzzle')).data, d: localStorage.getItem('neutrochess:v1:puzzles') }));
  expect(saved.g.id).toBe('pz-on');
  expect(saved.g.pz.failed).toBe(false);
  expect(saved.d && JSON.parse(saved.d).data.att?.[P.id]).toBeFalsy();
});

// REVIEW.md 2026-12 design rank 6 (W70–72, W62): a count is a result only for moves that were checked.
const QUEEN_GAME = () => savedGame({ opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now() });
async function openReport(page) {
  await page.goto('./');
  await page.click('#continue-game');
  if (await page.locator('#sheet-over.open').count()) await page.click('#over-review');
  else { await page.click('#btn-options'); await page.click('#opt-report'); }
  await expect(page.locator('#sheet-report')).toHaveClass(/open/);
}
const cells = (page) => page.locator('#report-rows td').allTextContents();
for (const [name, route, status, help] of [
  ['while nothing is checked yet', (r) => {}, 'Checking move 1 of 6…', 'The evaluation draws here as moves are checked'],
  ['when the game couldn\'t be checked', (r) => r.abort(), 'The game couldn\'t be checked. Try again later.', 'No evaluation for this game'],
]) {
  test(`Game report ${name}: no zeros, no plot hint, and the rows say not checked`, async ({ page }) => {
    await page.route('**/stockfish/**', route);
    await seed(page, QUEEN_GAME(), SET());
    await openReport(page);
    await expect(page.locator('#report-status')).toHaveText(status, { timeout: 30000 });
    await expect(page.locator('#graph-help')).toHaveText(help);
    await expect(page.locator('#graph')).toHaveClass(/bare/);
    await expect(page.locator('#graph-key')).toBeHidden();
    const c = await cells(page);
    expect(c.slice(2).every((t) => t === '–not checked'), c.join('|')).toBe(true); // shown as a dash, spoken as "not checked"
    expect(c.slice(0, 2)).toEqual(status.startsWith('Checking') ? ['…checking', '…checking'] : ['–not checked', '–not checked']);
    await page.click('#report-start'); // review without scores still works
    await expect(page.locator('#sheet-report')).not.toHaveClass(/open/);
  });
}

test('Game report, checked: counts are numbers, the plot has its hint, and its biggest swing is named', async ({ page }) => {
  await seed(page, QUEEN_GAME(), SET());
  await openReport(page);
  await expect(page.locator('#report-status')).toHaveText(/^Accuracy is how close/, { timeout: 90000 });
  await expect(page.locator('#graph')).not.toHaveClass(/bare/);
  await expect(page.locator('#graph-help')).toHaveText('White above · Black below · Tap to review');
  await expect(page.locator('#graph-key')).toHaveText('Biggest swing: 2…Qg5, Dr. Ofori’s blunder'); // the hung queen
  const c = await cells(page);
  expect(c.slice(2).every((t) => /^\d+$/.test(t)), c.join('|')).toBe(true);
});

test('today\'s puzzle done and another unfinished: Continue names that puzzle, whatever the next puzzle\'s settings', async ({ page }) => {
  const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 1418, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
  await seed(page, null, { ...SET({ pdiff: 'normal' }),
    'neutrochess:v1:puzzles': env({ att: { x1: [1, 1, 1200] }, daily: { [today]: 1 } }),
    'neutrochess:v1:puzzle': env({ id: 'pz-left', mode: 'puzzle', color: 'w', fen: P.fen, moves: ['b8b6'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
      pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } }) });
  await page.goto('./');
  await expect(page.locator('#continue-puzzle .rc-sub')).toHaveText('White to play'); // Home's row
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-daily-sub')).toHaveText(/^Done today/); // the daily row keeps its own state
  // Rank 8 (IMG_8271.png): the settings are for the puzzle after this one; the button names the saved puzzle's goal and side.
  await expect(page.locator('#pz-next-head')).toHaveText('For your next puzzle');
  await expect(page.locator('#pz-next-head + .pz-theme #pz-theme')).toHaveCount(1); // the heading is over the settings
  await expect(page.locator('#play-sub')).toHaveText('Mate in 3 · White to play');
  await expect(page.locator('#play-sub')).not.toContainText('Rated');
  const named = 'Continue the puzzle, rated 1418. Mate in 3 · White to play.'; // the rating stays in the spoken name
  await expect(page.locator('#play')).toHaveAttribute('aria-label', named);
  await page.locator('#diff-pick button', { hasText: 'Harder' }).click();
  await page.selectOption('#pz-theme', 'fork');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', named); // the settings are the next puzzle's
  await page.click('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle');
  expect(await stored(page, 'puzzle')).toMatchObject({ id: 'pz-left', fen: P.fen, pz: { id: P.id, rating: 1418 } }); // the position it named
  expect(await stored(page, 'settings')).toMatchObject({ pdiff: 'harder', ptheme: 'fork' });
});

test('no puzzle saved: the settings head is "Next puzzle" and Start names them', async ({ page }) => {
  await seed(page, null, SET({ pdiff: 'harder' }));
  await page.goto('./');
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-next-head')).toHaveText('Next puzzle');
  await expect(page.locator('#play-label')).toHaveText('Start a puzzle');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Start a puzzle. Harder · any theme.');
});

// Courses: the Scotch Gambit and the Italian, each finished before its five new lines (§36), with three due (the
// review's screen); the London finished with nothing due; the Caro-Kann with one due.
const ago = Date.now() - 864e5;
const learnt = (due) => ({ learnt: 1, box: 1, due, done: 1, drills: 1, misses: 0, at: 1 });
const lines = {};
for (const [id, n, due] of [['scotch', 3, 1], ['italian', 'first', 2], ['london', 8, 9e12], ['caro', 1, ago]]) {
  const c = COURSES.find((x) => x.id === id);
  for (const l of n === 'first' ? c.lines.filter((x) => !x.added) : c.lines.slice(0, n)) lines[`${id}/${l.id}`] = learnt(due);
}
for (const large of [false, true]) {
  test(`Courses: every row with work due shows its count at the same edge, and the button names its course${large ? ' (large text)' : ''}`, async ({ page }) => {
    await seed(page, null, { ...SET(), 'neutrochess:v1:courses': env({ lines }) });
    if (large) await big(page);
    await page.goto('./');
    await page.click('#tab-courses');
    await expect(page.locator('#course-status')).toHaveText('7 lines due across all courses.');
    const row = (id) => page.locator(`[data-course="${id}"]`);
    for (const [id, n, prog] of [['scotch', 3, 'Original lines learnt · 5 new · 3 due'], ['italian', 3, 'Original lines learnt · 5 new · 3 due'], ['caro', 1, '1 of 8 lines learnt · 1 due']]) {
      await expect(row(id).locator('.rung-next')).toHaveText(`${n} due`);
      await expect(row(id).locator('.rung-won')).toHaveCount(0); // work due outranks a finished course's check
      await expect(row(id)).not.toHaveClass(/climbed/);
      await expect(row(id).locator('.cr-prog')).toHaveText(prog.split(' · ').slice(0, -1).join(' · ')); // Due is visible once, at the right edge.
      await expect(row(id)).toHaveAccessibleName(new RegExp(prog + '\\.$'));
    }
    await expect(row('london').locator('.rung-won')).toHaveCount(1); // finished, nothing due: the check, and Complete
    await expect(row('london')).toHaveClass(/climbed/);
    await expect(row('london').locator('.cr-prog')).toHaveText('All 8 lines learnt');
    // Rank 9 (IMG_8272.png): the course the pinned button drills is marked, once, without repeating its count.
    await expect(page.locator('#course-setup .cr-mark')).toHaveCount(1);
    await expect(row('scotch').locator('.cr-mark')).toHaveText('Up next');
    await expect(row('scotch')).toHaveAccessibleName(/^Up next\. Scotch Gambit, /);
    await expect(page.locator('#course-setup')).not.toContainText(/Complete/);
    // One edge: the counts' right sides line up (to the pixel), down the whole list.
    const rights = await page.locator('#course-setup .rung-next').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().right)));
    expect(rights).toHaveLength(3);
    expect(new Set(rights).size).toBe(1);
    // The button's scope: the most overdue course, by name; the headline's total is every course's.
    await expect(page.locator('#play-label')).toHaveText('Drill 3 Scotch Gambit lines');
    await expect(page.locator('#play-sub')).toHaveText('White · most overdue first');
    // The last row clears the footer, title, status and tap area, scrolled to the end.
    await page.locator('#home .screen-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight; });
    const last = page.locator('#course-setup .course-row').last();
    const [r, foot] = await Promise.all([last.boundingBox(), page.locator('#home .home-foot').boundingBox()]);
    expect(r.y + r.height).toBeLessThanOrEqual(foot.y);
    await last.click(); // the topmost thing at its centre: opens it
    await expect(page.locator('#courses')).toHaveClass(/open/);
  });
}

// REVIEW.md 2026-12 design rank 4: on the phone the fade over Computer's last row left only Import's letter tops.
// Linux fonts break two lines fewer than the phone (IMG_8268.png), so the test adds those two lines back.
test('Computer at 393×852 with the phone’s line breaks: Import’s title sits clear of the start button’s fade', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await seed(page, null, SET({ oppAdded: 'femi', color: 'w', feedback: false, evalBar: true }));
  await page.goto('./?debugsafe=59,34');
  await page.addStyleTag({ content: '#opponents{padding-bottom:13px}#plate-blurb{min-height:2.6em}' });
  await page.click('#tab-solo');
  await expect(page.locator('#go-import')).toBeVisible();
  const m = await page.evaluate(() => {
    const t = document.createRange(); t.selectNodeContents(document.querySelector('#go-import > span').firstChild);
    const foot = document.querySelector('#home .home-foot').getBoundingClientRect(), play = document.getElementById('play').getBoundingClientRect();
    return { title: t.getBoundingClientRect().bottom, foot: foot.top, play: play.top, h: play.height };
  });
  expect(m.play - m.foot, 'the fade').toBeLessThanOrEqual(16);
  expect(m.title, 'Import’s title above the fade, bar its line spacing').toBeLessThanOrEqual(m.foot + 8);
  expect(m.h).toBeGreaterThanOrEqual(52); // the pinned button keeps its size
});

test('Computer with large text: it scrolls, and its last row stops clear of the start button', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await seed(page, null, SET({ oppAdded: 'femi', color: 'w', feedback: false, evalBar: true }));
  await page.goto('./?debugsafe=59,34');
  await page.addStyleTag({ content: 'html{font-size:28px!important}' });
  await page.click('#tab-solo');
  const scroll = page.locator('#home .screen-scroll');
  expect(await scroll.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true);
  await scroll.evaluate((e) => { e.scrollTop = e.scrollHeight; });
  const [r, foot] = await Promise.all([page.locator('#go-import').boundingBox(), page.locator('#home .home-foot').boundingBox()]);
  expect(r.y + r.height).toBeLessThanOrEqual(foot.y);
  await page.click('#go-import'); // the topmost thing at its centre
  await expect(page.locator('#sheet-import')).toHaveClass(/open/);
});

test('Computer: the tick has a key, the record says whose, and the level is said once', async ({ page }) => {
  await seed(page, null, { ...SET({ opp: 'pip' }), 'neutrochess:v1:records': env({ games: { r1: { opp: 'pip', res: 'win', color: 'w', plies: 40, at: 1 }, r2: { opp: 'pip', res: 'loss', color: 'w', plies: 40, at: 2 } } }) });
  await page.goto('./');
  await page.click('#tab-solo');
  await expect(page.locator('#lineup-key')).toBeVisible();
  await expect(page.locator('#lineup-key')).toHaveText('Beaten: 1 of 11');
  await expect(page.locator('#lineup-key .won')).toBeVisible(); // the same tick as on the portraits
  await expect(page.locator('.opp-card[data-opp="pip"]')).toHaveAttribute('aria-label', /^Pip, rating about 200\. Beaten\. /);
  await expect(page.locator('#plate-rec')).toHaveText('Your record: 1 win · 1 loss');
  await expect(page.locator('#plate-level')).toHaveText('About 200 · Chess.com rapid');
  await expect(page.locator('#opp-plate .pips')).toHaveCount(0);
  await page.locator('.opp-card', { hasText: 'Rosa' }).click();
  await expect(page.locator('#plate-rec')).toHaveText('You haven’t played yet');
});

test('Computer, none beaten yet: no key for a tick that isn\'t there', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  await page.click('#tab-solo');
  await expect(page.locator('#lineup-key')).toBeHidden();
});

test('Story: the heading is progress, the rung and the button name who\'s next', async ({ page }) => {
  const beaten = {}, seen = { prologue: 1 }; // two rungs beaten, every scene up to the third seen
  RUNGS.forEach((r, i) => { if (i <= 2) { seen[`intro:${r.id}`] = 1; seen[`ch:${r.ch}`] = 1; } if (i < 2) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}` }; seen[`onward:${r.id}`] = 1; } });
  await seed(page, null, { ...SET(), 'neutrochess:v1:story': env({ beaten, seen, last: 'b' }) });
  await page.goto('./');
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('2 of 13 rungs climbed.');
  await expect(page.locator('#story-room .rung.climbed')).toHaveCount(2);
  const sizes = await page.locator('#story-room .avatar').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
  expect(new Set(sizes).size).toBe(1); // every portrait one size
  await expect(page.locator('#story-room .rung-next')).toHaveText('Next');
  await expect(page.locator('#play-label')).toHaveText('Play Marco as White');
});

test('Two players: who moves first, under the button and for an imported position; the note names accuracy', async ({ page }) => {
  await seed(page, null, SET({ names: ['Ada', 'Ben'], color: 'b' }));
  await page.goto('./');
  await page.click('#tab-duo');
  await expect(page.locator('#play-sub')).toHaveText('Ben moves first as White');
  await page.locator('#color-pick button', { hasText: 'White' }).click();
  await expect(page.locator('#play-sub')).toHaveText('Ada moves first as White');
  await page.locator('#color-pick button', { hasText: 'Random' }).click();
  await expect(page.locator('#play-sub')).toHaveText('Colours drawn at random');
  await expect(page.locator('#duo-setup .note')).toContainText('accuracy score');
  await page.locator('#color-pick button', { hasText: 'Black' }).click(); // Ada plays Black
  await expect(page.locator('#go-import')).toHaveText(/^Import a position/);
  await expect(page.locator('#go-import')).toContainText('FEN or a PGN');
  await expect(page.locator('#go-import .chev')).toHaveCount(1); // a row that opens something, as The Ladder's is
  await page.click('#go-import');
  await expect(page.locator('#import-title')).toHaveText('Import a position');
  await page.fill('#import-text', 'r3k2r/ppp2ppp/2n5/3qp3/8/2N5/PPP2PPP/R2QK2R b KQkq - 3 9');
  await expect(page.locator('#import-note')).toHaveText('Ada moves first, as Black, at move 9.');
  await page.fill('#import-text', 'r3k2r/ppp2ppp/2n5/3qp3/8/2N5/PPP2PPP/R2QK2R w KQkq - 3 9');
  await expect(page.locator('#import-note')).toHaveText('Ben moves first, as White, at move 9.');
});

for (const large of [false, true]) {
  test(`the bar: one colour for the selected tab, one for the rest, every name on one line${large ? ' (large text)' : ''}`, async ({ page }) => {
    await seed(page, null, SET());
    if (large) await big(page);
    await page.goto('./');
    for (const id of ['home', 'solo', 'duo', 'story', 'puzzle', 'courses']) {
      await page.click(`#tab-${id}`);
      const tabs = await page.locator('#mode-pick [role="tab"]').evaluateAll((els) => els.map((t) => {
        const name = t.querySelector('.seat-name'), art = t.querySelector('.seat-art');
        return { id: t.id, on: t.getAttribute('aria-selected') === 'true', 
          colour: getComputedStyle(name).color, glyph: getComputedStyle(art.querySelector('.glyph')).stroke,
          only: art.children.length === 1 && art.firstElementChild.matches('svg.glyph'), lines: Math.round(name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight)) };
      }));
      expect(tabs.filter((t) => t.on)).toHaveLength(1);
      for (const t of tabs) {
        expect(t.only).toBe(true); // no portrait, no piece art, no coloured star
        expect(t.glyph).toBe(t.colour); // the mark and its name change together
        expect(t.colour === 'rgb(243, 189, 91)').toBe(t.on); // brass marks the choice, in every mode
        expect(t.lines).toBe(1);
      }
      expect(new Set(tabs.filter((t) => !t.on).map((t) => t.colour)).size).toBe(1);
    }
    await expect(page.locator('#tab-duo .seat-name')).toHaveText('2 players');
  });
}

// Rank 10 (IMG_8273.png, W51, W65): at rest, no move or move number is cut by the list's edges, and the current move's
// chip is whole. Walking back through a long game puts the cut at every offset.
const edges = (page) => page.evaluate(() => {
  const ol = document.getElementById('moves'), b = ol.getBoundingClientRect(), x = (r, at) => r.left < at - 0.5 && r.right > at + 0.5;
  const shown = [...ol.querySelectorAll('.num, .san')].filter((e) => getComputedStyle(e).opacity !== '0');
  const cut = shown.filter((e) => { const r = e.getBoundingClientRect(); return x(r, b.left) || x(r, b.right); }).map((e) => e.textContent);
  const c = ol.querySelector('[aria-current="true"]')?.getBoundingClientRect();
  return { cut, whole: !c || (c.left >= b.left - 0.5 && c.right <= b.right + 0.5) };
});
test('the move list: no token cut at its edges at rest, live or reviewing, and the current move stays whole', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  const moves = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6', 'c2c3', 'e8g8', 'h2h3', 'c6a5', 'b3c2', 'c7c5', 'd2d4', 'd8c7'];
  await seed(page, savedGame({ opp: 'femi', moves }), SET({ evalBar: true }));
  await page.goto('./?debugsafe=59,34');
  await waitState(page, 'player');
  const states = [];
  for (let i = 0; i <= moves.length; i++) {
    if (i) { await page.click('#prev-move'); await page.waitForTimeout(120); }
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    states.push({ i, ...(await edges(page)) });
  }
  expect(states.filter((s) => s.cut.length || !s.whole)).toEqual([]);
  // The player's own scroll shows every token at once; a cut token is never hidden while focused.
  await page.locator('#moves').evaluate((e) => { e.scrollLeft += 23; e.scrollTop += 23; }); // sideways on one line, down where it has several
  await expect(page.locator('#moves .cut')).toHaveCount(0);
  await page.keyboard.press('Tab');
  const hidden = await page.locator('#moves .cut').evaluateAll((els) => els.filter((e) => e.matches(':focus-visible') && getComputedStyle(e).opacity === '0').length);
  expect(hidden).toBe(0);
});

// Rank 11 (W21, W96–98): Recent games rows show they open, a date never breaks, and an empty Records leads with its line.
test('Records: recent rows carry a chevron and keep their date whole; tables with no games fold behind their line', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  const games = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.now() - (i + 1) * 864e5); d.setHours(22, 54, 0, 0);
    const g = savedGame({ id: `h${i}`, opp: 'priya', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { result: '0-1', reason: 'checkmate' }, endedAt: +d });
    games[g.id] = { at: g.endedAt, g };
  }
  await seed(page, null, { ...SET(), 'neutrochess:v1:history': env({ games }) });
  await big(page);
  await page.goto('./');
  await page.click('#go-records');
  const rows = page.locator('#records-body .past');
  await expect(rows).toHaveCount(7);
  await expect(page.locator('#records-body .past .chev')).toHaveCount(7); // Earlier games' rows too
  await expect(rows.first()).toHaveAccessibleName(/^Your game against Priya: You lost, 2 moves, /); // names unchanged
  for (const box of await page.locator('#records-body .past-list:not(.past-more *) .when').evaluateAll((els) => els.map((e) => e.getClientRects().length))) expect(box).toBe(1); // one line each
  // With no games against the computer or in Story, each table folds behind its line, closed, every row still there.
  const solo = page.locator('[aria-labelledby="rec-solo"] details');
  await expect(solo.locator('summary')).toHaveText('No games finished yet.');
  await expect(solo).not.toHaveAttribute('open', '');
  await expect(page.locator('[aria-labelledby="rec-solo"] tbody tr')).toHaveCount(11);
  await expect(page.locator('[aria-labelledby="rec-solo"] table')).toBeHidden();
  await solo.locator('summary').click();
  await expect(page.locator('[aria-labelledby="rec-solo"] table')).toBeVisible();
  await expect(page.locator('[aria-labelledby="rec-story"] details summary')).toHaveText('Not started yet. Open Story on Home to begin.');
});

// Rank 15, IMG_8269. Two labelled seats, with the handover separate from the counts.
test('Two players: seats pair or stack and passing the phone comes first', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await seed(page, null, SET({ names: ['Ada', 'Ben'], color: 'b' }));
  await page.goto('./?debugsafe=59,34');
  await page.tap('#tab-duo');
  const a = page.getByRole('textbox', { name: 'Player 1' });
  const b = page.getByRole('textbox', { name: 'Player 2' });
  await expect(a).toHaveValue('Ada');
  await expect(b).toHaveValue('Ben');
  await expect(page.locator('.duo-card .vs')).toHaveCount(0);
  const left = await a.boundingBox(), right = await b.boundingBox();
  expect(left.y).toEqual(right.y);
  expect(left.x + left.width).toBeLessThan(right.x);
  const note = page.locator('#duo-setup .note');
  await expect(note.locator('strong')).toHaveText('Pass the phone after each move.');
  await expect(note).toContainText('Each player gets a hint count, a takeback count and an accuracy score.');
  await page.addStyleTag({ content: 'html{font-size:28px!important}' });
  const top = await a.boundingBox(), bottom = await b.boundingBox();
  expect(top.y + top.height).toBeLessThan(bottom.y);
  expect(top.width).toBeGreaterThan(left.width);
  await b.fill('Maya');
  await expect(page.locator('#play-sub')).toHaveText('Maya moves first as White');
});

// 16 December, rank 1. Composite the actual square paints, including a translucent target on main.
for (const theme of ['sage', 'walnut', 'slate']) {
  test(`square contrast on ${theme} through selection, last move and capture`, async ({ page }) => {
    await seed(page, duoGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'a7a5'] }), SET({ theme, turn: false }));
    await page.goto('./?debugsafe=59,34');
    const square = name => page.locator(`.sq[aria-label^="${name}"]`);
    const contrast = (name, label) => square(name).evaluate((el, selector) => {
      const rgb = s => s.match(/[\d.]+/g).map(Number);
      const over = (bg, [r, g, b, a = 1]) => [r, g, b].map((v, i) => v * a + bg[i] * (1 - a));
      const luminance = c => c.reduce((sum, v, i) => {
        const s = v / 255;
        return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
      }, 0);
      const base = over(rgb(getComputedStyle(el).backgroundColor), rgb(getComputedStyle(el, '::before').backgroundColor));
      const paint = selector ? getComputedStyle(el.querySelector(selector)) : getComputedStyle(el, '::after');
      const surface = over(base, rgb(paint.backgroundColor));
      const a = luminance(selector ? rgb(paint.color) : surface), b = luminance(selector ? surface : base);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }, label);
    await square('a1').tap();
    await expect(square('a1')).toHaveClass(/sel/);
    expect(await contrast('a1', '.cf')).toBeGreaterThanOrEqual(4.5);
    expect(await contrast('a5', '.cr')).toBeGreaterThanOrEqual(4.5);
    await square('b1').tap();
    await expect(square('c3')).toHaveClass(/tgt/);
    expect(await contrast('c3')).toBeGreaterThanOrEqual(3);
    await square('h5').tap();
    await expect(square('f7')).toHaveClass(/tgt.*occ/);
    const dot = await square('g5').evaluate(el => getComputedStyle(el, '::after').backgroundColor);
    const ring = await square('f7').evaluate(el => getComputedStyle(el, '::after').borderTopColor);
    expect(ring).toBe(dot); // the same solid edge surrounds an occupied target
    await page.tap('#btn-plan');
    await square('a5').tap();
    await expect(square('a5')).toHaveClass(/mark/);
    await expect(square('a5').locator('.cr')).toHaveCSS('background-color', 'rgb(255, 250, 240)');
    expect(await contrast('a5', '.cr')).toBeGreaterThanOrEqual(4.5);
  });
}

test('match keeps the club surround, seats and turn through a flip and review', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), SET());
  await page.goto('./?debugsafe=59,34');
  await waitState(page, 'player');
  const board = page.locator('#board'), me = page.locator('#me-panel');
  const rect = await board.boundingBox();
  expect(rect.width).toBe(393);
  const floor = await page.locator('#home').evaluate(el => getComputedStyle(el).backgroundColor);
  await expect(page.locator('#app')).toHaveCSS('background-color', floor);
  await expect(page.locator('#match-mode')).toHaveText('Computer');
  await expect(me).toHaveClass(/to-move/);
  await page.tap('#btn-options');
  await page.tap('#opt-flip');
  await expect(me).toHaveClass(/to-move/);
  expect((await me.boundingBox()).y).toBeLessThan((await board.boundingBox()).y);
  await page.tap('#prev-move');
  await expect(page.locator('.player.to-move')).toHaveCount(0);
  await page.tap('#return-live');
  await expect(me).toHaveClass(/to-move/);
  await page.tap('#btn-options');
  await page.tap('#opt-flip');
  expect(await board.boundingBox()).toEqual(rect);
});

test('fixed two-player seats distinguish both turns without moving the board', async ({ page }) => {
  await seed(page, duoGame(), SET({ turn: false }));
  await page.goto('./?debugsafe=59,34');
  await expect(page.locator('#match-mode')).toHaveText('Two players');
  const board = page.locator('#board');
  const rect = await board.boundingBox();
  await expect(page.locator('#me-panel')).toHaveClass(/to-move/);
  await move(page, 'e2', 'e4');
  await expect(page.locator('#opp-panel')).toHaveClass(/to-move/);
  await expect(page.locator('#me-panel')).not.toHaveClass(/to-move/);
  expect(await board.boundingBox()).toEqual(rect);
});

// 16 December review, rank 3. A nudge still leaves half credit available.
test('puzzle scoring: Next after a nudge and resume asks once, cancellation and relaunch cost nothing', async ({ page }) => {
  await page.goto('./');
  await page.click('#tab-puzzle'); await page.click('#play');
  await waitState(page, 'player');
  await page.click('#btn-hint');
  const before = await stored(page, 'puzzle');
  await homeQuietly(page); await page.click('#continue-puzzle');
  await page.click('#btn-next');
  const keep = page.getByRole('button', { name: 'Keep playing', exact: true });
  await expect(keep).toBeFocused();
  await keep.click();
  await expect(page.locator('#btn-next')).toBeFocused();
  expect(await stored(page, 'puzzle')).toEqual(before);
  expect((await stored(page, 'puzzles'))?.att?.[before.pz.id]).toBeUndefined();
  await page.reload(); await waitState(page, 'player');
  await page.click('#btn-next');
  await expect(keep).toBeFocused();
  await page.locator('#skip-confirm').evaluate(b => { b.click(); b.click(); });
  await waitState(page, 'player');
  const next = await stored(page, 'puzzle');
  expect(next.id).not.toBe(before.id);
  const scores = await stored(page, 'puzzles');
  expect(Object.keys(scores.att)).toEqual([before.pz.id]);
  expect(scores.att[before.pz.id][1]).toBe(0);
  await page.click('#btn-next'); // untouched
  await expect.poll(async () => (await stored(page, 'puzzle')).id).not.toBe(next.id);
  expect(await stored(page, 'puzzles')).toEqual(scores);
});

const scoringPuzzle = {
  id: 'pz-test', mode: 'puzzle', color: 'w', fen: '6k1/5ppp/2q5/R7/8/8/5PPP/3Q2K1 b - - 0 1',
  moves: ['c6d5'], result: null, hints: 1, undos: 0, startedAt: 0, endedAt: null,
  pz: { id: 'THANG', line: ['c6d5', 'a5d5'], rating: 1000, themes: ['crushing', 'hangingPiece'],
    open: null, daily: null, rated: true, help: 1, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null },
};

test('puzzle scoring: the daily protects a saved attempt even with a computer game open', async ({ page }) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), { ...SET(), 'neutrochess:v1:puzzle': env(scoringPuzzle),
    'neutrochess:v1:puzzles': env({ daily: { [dateKey(yesterday)]: 1 } }) });
  await page.goto('./'); await waitState(page, 'player'); await homeQuietly(page);
  await page.click('#tab-puzzle'); await page.click('#pz-daily');
  await expect(page.locator('#sheet-skip')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pz-daily')).toBeFocused();
  expect(await stored(page, 'puzzle')).toEqual(scoringPuzzle);
  await page.click('#pz-daily'); await page.click('#skip-confirm');
  await waitState(page, 'player');
  expect((await stored(page, 'puzzles')).att.THANG[1]).toBe(0);
  const daily = await stored(page, 'puzzle');
  expect(daily.pz.daily).toBeTruthy();
  await page.click('#btn-hint');
  await homeQuietly(page); await page.click('#tab-puzzle'); await page.click('#pz-daily');
  await onBoard(page);
  expect((await stored(page, 'puzzle')).id).toBe(daily.id);
  await page.click('#btn-next'); await page.click('#skip-confirm');
  expect((await stored(page, 'puzzles')).daily[daily.pz.daily]).toBe(0);
  await homeQuietly(page); await page.click('#tab-puzzle');
  await expect(page.locator('#pz-daily')).toContainText('Done today · 2 days in a row');
});

test('puzzle scoring: a wrong first try and a later assisted finish are both explained', async ({ page }) => {
  await seed(page, null, { ...SET({ mode: 'puzzle' }), 'neutrochess:v1:puzzle': env(scoringPuzzle) });
  await page.goto('./'); await waitState(page, 'player');
  await move(page, 'f2', 'f3');
  await expect(page.locator('#feedback')).toContainText('Blunder', { timeout: 10000 });
  await expect(page.locator('#moves .san')).toHaveCount(1);
  const scores = await stored(page, 'puzzles');
  await page.reload(); await waitState(page, 'player');
  await move(page, 'a5', 'd5');
  await expect(page.locator('#feedback')).toContainText('Solved with help');
  await expect(page.locator('#status')).toHaveText(/^First try missed · −\d+$/);
  await expect(page.locator('#announcer')).toContainText('Solved with help! First try missed. Rating');
  expect(await stored(page, 'puzzles')).toEqual(scores);
  await page.click('#btn-retry');
  await waitState(page, 'player');
  await page.click('#btn-hint');
  await page.click('#btn-next'); // a hinted practice attempt is still free to leave
  await expect.poll(async () => (await stored(page, 'puzzle')).pz.id).not.toBe('THANG');
  expect(await stored(page, 'puzzles')).toEqual(scores);
});

// 16 December review, rank 4. White has mate on h8 only on the live board.
const promotionGame = () => duoGame({ fen: 'k7/ppp5/7P/8/8/8/8/4K3 w - - 0 1', moves: ['h6h7', 'c7c6'] });
async function promotionBoard(page, game = promotionGame()) {
  await page.setViewportSize({ width: 393, height: 852 });
  await seed(page, game, SET({ mode: 'duo', turn: false }));
  await page.goto('./?debugsafe=59,34');
  await waitState(page, 'player');
}

test('promotion stays on the live ply through taps on notation, Previous and actions', async ({ page }) => {
  await promotionBoard(page);
  await sq(page, 'h7').tap(); await sq(page, 'h8').tap();
  const queen = page.locator('#promo [data-pr="5"]');
  await expect(queen).toBeFocused();
  for (const key of ['#prev-move', '#moves [data-ply="1"]', '#btn-options', '#btn-plan', '#btn-undo']) {
    const r = await page.locator(key).boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    await expect(page.locator('body')).not.toHaveClass(/reviewing/);
    await expect(page.locator('#moves [aria-current]')).toHaveAttribute('data-ply', '2');
    await expect(page.locator('.sheet.open')).toHaveCount(0);
    await expect(page.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'false');
  }
  await queen.tap();
  await page.tap('#over-board');
  await expect(sq(page, 'h8')).toHaveAttribute('aria-label', /white queen/);
  expect((await stored(page)).moves).toEqual(['h6h7', 'c7c6', 'h7h8q']);
});

test('promotion by drag and keyboard keeps focus inside, cancels and underpromotes for Black', async ({ page }) => {
  await big(page);
  await promotionBoard(page, duoGame({ fen: '4k3/8/8/8/8/p7/8/7K b - - 0 1', moves: ['a3a2', 'h1h2'] }));
  await sq(page, 'a2').dragTo(sq(page, 'a1'));
  const queen = page.locator('#promo [data-pr="5"]');
  await expect(queen).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#promo-cancel')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(queen).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sq(page, 'a2')).toBeFocused();
  await page.tap('#prev-move'); await page.tap('#return-live');
  for (const name of ['a2', 'a1']) { await sq(page, name).focus(); await page.keyboard.press('Enter'); }
  await page.tap('#promo-cancel');
  await expect(sq(page, 'a2')).toBeFocused();
  expect((await stored(page)).moves).toHaveLength(2);
  await move(page, 'a2', 'a1');
  await expect(queen).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#promo [data-pr="2"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(sq(page, 'a1')).toBeFocused();
  expect((await stored(page)).moves.at(-1)).toBe('a2a1n');
});

test('promotion survives a background return only while the original position is current', async ({ page }) => {
  await promotionBoard(page);
  await move(page, 'h7', 'h8');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(page.locator('#promo')).toHaveClass(/open/);
  await page.evaluate(g => {
    localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 2, rev: 99, tab: 'elsewhere', data: g }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  }, duoGame({ moves: ['e2e4', 'e7e5'] }));
  await expect(page.locator('#promo')).not.toHaveClass(/open/);
  await expect(sq(page, 'e5')).toHaveAttribute('aria-label', /black pawn/);
  await page.tap('#prev-move');
  await expect(page.locator('body')).toHaveClass(/reviewing/);
  expect((await stored(page)).moves).toEqual(['e2e4', 'e7e5']);
});

test('promotion rejects a stale choice before the storage event arrives', async ({ page }) => {
  await promotionBoard(page);
  await move(page, 'h7', 'h8');
  await page.locator('#promo').tap({ position: { x: 20, y: 120 } });
  await expect(sq(page, 'h7')).toBeFocused();
  await move(page, 'h7', 'h8');
  const replacement = duoGame({ moves: ['d2d4', 'd7d5'] });
  await page.evaluate(g => {
    localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 2, rev: 99, tab: 'elsewhere', data: g }));
  }, replacement);
  await page.tap('#promo [data-pr="5"]');
  await expect(page.locator('#promo')).not.toHaveClass(/open/);
  await expect(sq(page, 'd5')).toHaveAttribute('aria-label', /black pawn/);
  expect(await stored(page)).toEqual(replacement);
});

// 16 December review, rank 5. The reading view can grow independently of the board.
async function largePhone(page, g = null, extra = SET()) {
  await page.setViewportSize({ width: 393, height: 852 });
  await big(page);
  await seed(page, g, extra);
  await page.goto('./?debugsafe=59,34');
}
const textSize = (page, selector) => page.locator(selector).evaluate(el => parseFloat(getComputedStyle(el).fontSize));
test('teaching text: the result shortcut grows and still reveals the board', async ({ page }) => {
  await largePhone(page, savedGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }));
  await move(page, 'h5', 'f7');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  expect(await textSize(page, '#over-board')).toBeGreaterThanOrEqual(20);
  await noClipping(page, '#sheet-over');
  await page.tap('#over-board');
  await expect(page.locator('#show-result')).toBeFocused();
});

test('teaching text: import scales the pasted position and keeps both actions reachable', async ({ page }) => {
  await largePhone(page);
  await page.tap('#tab-solo'); await page.tap('#go-import');
  await page.fill('#import-text', START);
  expect(await textSize(page, '#import-text')).toBeGreaterThanOrEqual(24);
  await noClipping(page, '#sheet-import');
  await page.locator('#import-play').scrollIntoViewIfNeeded();
  await expect(page.locator('#import-play')).toBeEnabled();
  await page.tap('#sheet-import [data-close]');
  await expect(page.locator('#sheet-import')).not.toHaveClass(/open/);
});

async function petrovBoard(page, kind, ply) {
  const c = COURSES.find(c => c.id === 'italian'), l = c.lines.find(l => l.id === 'petrov'), r = readLine(c, l);
  await largePhone(page, null, { ...SET({ mode: 'course' }), 'neutrochess:v1:course': env({
    ...savedGame({ mode: 'course', moves: r.uci.slice(0, ply) }),
    cs: { course: c.id, line: l.id, kind, uci: r.uci, queue: [], help: 0, missed: false, done: false, fb: null },
  }) });
  await waitState(page, 'player');
}
test('teaching text: read the full lesson and earlier notes without moving the board or showing future moves', async ({ page }) => {
  await petrovBoard(page, 'learn', 12);
  const board = page.locator('#board'), rect = await board.boundingBox(), saved = await stored(page, 'course');
  const read = page.locator('#read-note');
  await expect(read).toBeVisible();
  await read.tap();
  const body = page.locator('#lesson-body');
  await expect(body).toBeFocused();
  expect(await textSize(page, '#lesson-body')).toBe(28);
  await expect(body).toContainText('Black kicks your knight');
  await expect(body).toContainText('Back to f3');
  await expect(body).toContainText('The Petrov');
  await expect(body).not.toContainText('The rook joins');
  await expect(page.locator('#sheet-lesson')).toHaveCSS('transform', 'none');
  await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
  expect(await body.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await noClipping(page, '#sheet-lesson');
  await reachable(page, '#sheet-lesson');
  await page.tap('#sheet-lesson [data-close]');
  await expect(read).toBeFocused();
  expect(await board.boundingBox()).toEqual(rect);
  expect(await stored(page, 'course')).toEqual(saved);
});

test('teaching text: the Petrov drill announces the whole move and keeps its compact summary', async ({ page }) => {
  await petrovBoard(page, 'drill', 14);
  await move(page, 'f1', 'e1');
  await expect(page.locator('#course-note')).toContainText('Against 2…Nf6');
  await expect(page.locator('#announcer')).toContainText('On move two, Black plays knight to f6');
  await page.tap('#read-note');
  await expect(page.locator('#lesson-body')).toContainText('On move two, Black plays knight to f6');
  await page.keyboard.press('Escape');
  await expect(page.locator('#read-note')).toBeFocused();
});

test('teaching text: reading during a drill pauses the reply and keeps the next answer private', async ({ page }) => {
  await petrovBoard(page, 'drill', 6);
  await page.tap('#read-note');
  await expect(page.locator('#lesson-body')).toHaveText(/play the line from memory/);
  await expect(page.locator('#lesson-body')).not.toContainText('Nf3');
  await page.tap('#sheet-lesson [data-close]');
  await move(page, 'e5', 'f3');
  await page.tap('#read-note');
  await expect(page.locator('#lesson-body')).toContainText('Back to f3');
  await page.waitForTimeout(1200); // longer than the scripted reply
  expect((await stored(page, 'course')).moves).toHaveLength(7);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await stored(page, 'course')).moves.length).toBe(8);
  await expect(page.locator('#course-note')).toHaveText('Your move: play the line from memory.');
});

// 18 December review (REVIEW.md), rank 1: Try again names the practice board apart from the game strip, says what a right
// move stops when the rules can show it, replays the recorded punishment only from the played position and returns to it.
const SAMJO = () => duoGame({ players: { w: 'Sam', b: 'Jo' }, moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'], result: { result: '1-0', reason: 'checkmate' }, endedAt: Date.now() });
const tryAtNf6 = async (page) => {
  await page.goto('./');
  await page.click('#continue-game');
  if (await page.locator('#sheet-over.open').count()) await page.click('#over-board');
  await page.click('#moves .san[data-ply="6"]');
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 60000 });
  await page.click('#btn-try');
};
const everything = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).sort()));

test('18 December rank 1: a corrected move is labelled practice, shows what it blocks, and Show mate replays only from 3…Nf6', async ({ page }) => {
  await seed(page, SAMJO(), SET({ mode: 'duo', turn: false }));
  await tryAtNf6(page);
  const before = await everything(page);
  await expect(page.locator('#try-tag')).toHaveText('Practice · Black to move');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than Nf6.');
  await expect(page.locator('#show-why')).toHaveText('Show mate');
  await expect(page.locator('#return-live')).toHaveText('Back to 3…Nf6');
  // The game's move again: named as practice, taken back.
  await move(page, 'g8', 'f6');
  await expect(page.locator('#try-tag')).toHaveText('Practice · 3…Nf6');
  await expect(page.locator('#opp-say')).toHaveText('Nf6 is the move from the game. Try again.');
  await expect(page.locator('#try-tag')).toHaveText('Practice · Black to move', { timeout: 5000 });
  // The right move: the strip still records Nf6, the label names g6, and the rules show the queen's path is blocked.
  await move(page, 'g7', 'g6');
  await expect(page.locator('#try-tag')).toHaveText('Practice · 3…g6');
  await expect(page.locator('#opp-say')).toHaveText("That's it. It blocks the queen's path to f7.");
  await expect(page.locator('#announcer')).toHaveText("That's it. It blocks the queen's path to f7.");
  await expect(page.locator('#moves .san[data-ply="6"]')).toContainText('Nf6');
  await expect(page.locator('#arrows line')).toHaveCount(1);
  // Show mate: back to the position the game reached, then the recorded reply.
  await page.click('#show-why');
  await expect(page.locator('#try-tag')).toHaveText('Game · 3…Nf6 4.Qxf7#');
  await expect(page.locator('#opp-say')).toHaveText('After Nf6, White mates with Qxf7#.');
  await expect(sq(page, 'f7')).toHaveAttribute('aria-label', 'f7, white queen', { timeout: 5000 });
  await expect(sq(page, 'f6')).toHaveAttribute('aria-label', 'f6, black knight');
  await expect(page.locator('#announcer')).toHaveText('From the game · move 3, knight to f6, then move 4, queen takes f7, checkmate. After knight to f6, White mates with queen takes f7, checkmate.');
  await expect(page.locator('#show-why')).toBeHidden();
  // Back to 3…Nf6: the review at the played move, the same orientation, focus kept.
  await page.locator('#return-live').focus();
  await page.click('#return-live');
  await expect(page.locator('#moves [aria-current="true"]')).toHaveAttribute('data-ply', '6');
  await expect(page.locator('#return-live')).toHaveText('Back to game');
  await expect(page.locator('#return-live')).toBeFocused();
  await expect(page.locator('#try-tag')).toBeHidden();
  await expect(sq(page, 'f7')).toHaveAttribute('aria-label', 'f7, black pawn');
  expect(await everything(page)).toEqual(before); // nothing saved: game, history, records, puzzles
});

test('18 December rank 1: leaving during Show mate stops the replay, also with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, SAMJO(), SET({ mode: 'duo', turn: false }));
  await tryAtNf6(page);
  await page.click('#show-why');
  await page.click('#prev-move'); // a step ends the try before the reply plays
  await page.waitForTimeout(1500);
  await expect(page.locator('#moves [aria-current="true"]')).toHaveAttribute('data-ply', '4');
  await expect(sq(page, 'd1')).toHaveAttribute('aria-label', 'd1, white queen');
  await expect(page.locator('#try-tag')).toBeHidden();
  // With reduced motion the replay still lands, without a slide.
  await page.click('#moves .san[data-ply="6"]');
  await page.click('#btn-try');
  await page.click('#show-why');
  await expect(sq(page, 'f7')).toHaveAttribute('aria-label', 'f7, white queen', { timeout: 5000 });
});

test('18 December rank 1: a non-mating punishment is offered as Show reply, and a wrong move claims no reason', async ({ page }) => {
  // 2…Qg5?? 3.a3?: the punishment is a queen move, and a capture of the queen takes the piece that would make it.
  await seed(page, savedGame({ opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now() }), SET());
  await page.goto('./');
  await page.click('#continue-game');
  if (await page.locator('#sheet-over.open').count()) await page.click('#over-board');
  await page.click('#moves .san[data-ply="5"]');
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 60000 });
  await page.click('#btn-try');
  await expect(page.locator('#show-why')).toHaveText(/^Show (reply|mate)$/);
  await move(page, 'h2', 'h3'); // wrong: no reason claimed
  await expect(page.locator('#opp-say')).toHaveText('Not h3. Try again.', { timeout: 10000 });
});
// 18 December review (REVIEW.md), rank 2: from your move to its verdict the feedback line names the move being checked;
// a quicker next move takes the line, and the late verdict marks only its own move, unannounced.
const E4E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2';
const rosaAt = (extra = {}) => savedGame({ opp: 'rosa', fen: E4E5, feedback: true, evalBar: false, ...extra });
const said = (page) => page.evaluate(() => window.__said);
const listen = (page) => page.addInitScript(() => {
  window.__said = [];
  new MutationObserver(() => { const t = document.getElementById('announcer')?.textContent; if (t) window.__said.push(t); })
    .observe(document, { subtree: true, childList: true, characterData: true });
});

test('18 December rank 2: the feedback line says which move is being checked, and a late verdict stays on its move', async ({ page }) => {
  await listen(page);
  await page.addInitScript(() => { window.__slowReview = 2500; });
  await seed(page, rosaAt(), SET());
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'g1', 'f3');
  await expect(page.locator('#feedback')).toHaveText('2. Nf3 · Checking…');
  await expect(page.locator('#feedback .kdot')).toHaveCount(0);
  await waitState(page, 'player'); // Femi has answered, before the verdict
  await expect(page.locator('#feedback')).toHaveText('2. Nf3 · Checking…');
  await move(page, 'f1', 'c4'); // the next move, quicker than the first verdict
  await expect(page.locator('#feedback')).toContainText('Bc4');
  await expect(page.locator('#moves .san[data-ply="1"]')).toHaveAttribute('aria-label', /^Move 2, white: knight to f3, \w/, { timeout: 30000 });
  await expect(page.locator('#feedback')).not.toContainText('Nf3');
  await expect(page.locator('#feedback .kdot').first()).toBeVisible({ timeout: 30000 }); // Bc4's own verdict arrives
  await expect(page.locator('#feedback')).toContainText('Bc4');
  expect((await said(page)).filter((t) => t.startsWith('Move 2, white: knight to f3'))).toEqual([]); // never announced late
});

test('18 December rank 2: the pending line clears when the check fails or the move is taken back, and only feedback games have it', async ({ page }) => {
  await page.route('**/stockfish/**', (r) => r.abort());
  await seed(page, rosaAt(), SET());
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'g1', 'f3');
  await expect(page.locator('#feedback')).toHaveText('2. Nf3 · Checking…');
  await expect(page.locator('#feedback')).toHaveText('', { timeout: 60000 }); // the analyst gave up (three tries, each up to 10 s): nothing waits
});

for (const [name, extra] of [['bar alone', { feedback: false, evalBar: true }], ['neither aid', { feedback: false }], ['both aids', { evalBar: true }]]) {
  test(`18 December rank 2: ${name}`, async ({ page }) => {
    await seed(page, rosaAt(extra), SET());
    await page.goto('./');
    await waitState(page, 'player');
    await move(page, 'g1', 'f3');
    if (extra.feedback === false) await expect(page.locator('#feedback')).toBeHidden();
    else {
      await expect(page.locator('#feedback')).toHaveText('2. Nf3 · Checking…');
      await expect(page.locator('#feedback .kdot').first()).toBeVisible({ timeout: 30000 });
      await page.click('#btn-undo'); // taken back: no pending line for a move that's gone
      await expect(page.locator('#feedback')).toHaveText('');
    }
  });
}

// 18 December review (REVIEW.md), rank 3: Puzzles offers your own confirmed mistakes from recent finished games, worked
// out from 'history' each time, practised with Try again and saved nowhere.
const QUEEN3 = (extra = {}) => savedGame({ id: 'g-queen', opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now(), ...extra });
const HISTORY = (...games) => ({ 'neutrochess:v1:history': env({ games: Object.fromEntries(games.map((g, i) => [g.id, { at: Date.now() - i * 1000, g }])) }) });
const puzzlesTab = async (page) => { await homeQuietly(page); await page.click('#tab-puzzle'); };

test('18 December rank 3: From your games offers a checked mistake, unrated, with the continuation hidden, and saves nothing', async ({ page }) => {
  const g = QUEEN3();
  await seed(page, g, { ...SET(), ...HISTORY(g, duoGame({ id: 'd-old', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() - 5000 })) });
  await page.goto('./');
  await page.click('#continue-game');
  if (await page.locator('#sheet-over.open').count()) await page.click('#over-board');
  await page.click('#moves .san[data-ply="5"]');
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 60000 });
  await expect.poll(() => page.evaluate(() => !!JSON.parse(localStorage.getItem('neutrochess:v1:history')).data.games['g-queen'].s), { timeout: 60000 }).toBe(true);
  await puzzlesTab(page);
  const before = await everything(page);
  await expect(page.locator('#pz-mine')).toBeVisible();
  await expect(page.locator('#pz-mine-sub')).toHaveText('1 to practise · unrated · from games vs Dr. Ofori'); // the two-player game isn't yours alone
  await page.click('#pz-mine');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#try-tag')).toHaveText('Practice 1 of 1 · unrated');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.');
  await expect(page.locator('#moves .san')).toHaveCount(4); // nothing after the position
  await expect(page.locator('#btn-next')).toBeVisible();
  await expect(page.locator('#btn-next')).toHaveAttribute('aria-label', 'Back to Puzzles');
  await move(page, 'f3', 'g5');
  await expect(page.locator('#opp-say')).toContainText(/That's it|works too/, { timeout: 10000 });
  // Back to the game: the continuation, on request.
  await page.click('#return-live');
  await expect(page.locator('#moves .san')).toHaveCount(6);
  await page.click('#btn-next');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#puzzle-setup')).toBeVisible();
  expect(await everything(page)).toEqual(before); // records, puzzle rating and streak, history, saved games: unchanged
});

// A completed check of QUEEN3 as this build saves it (best 5.Bxg5, confirmed; 5.Nxg5 is as good).
const QUEEN3_S = {"evals":[29,12,-2,3,965,-56,228],"best":["d2d4","d7d5","g1f3","b8c6","c1g5","g5e7","f3e5"],"second":[32,9,-2,-9,923,-100,74],"book":[false,true,true,false,false,false,false],"checked":{"5":{"best":"c1g5","sb":916}}};
const CHECKED = (...games) => ({ 'neutrochess:v1:history': env({ games: Object.fromEntries(games.map((g, i) => [g.id, { at: Date.now() - i * 1000, g, s: QUEEN3_S }])) }) });

test('18 December rank 3: a set of two, an alternative as good, Next, and a game pushed out of history meanwhile', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }), { ...SET(), ...CHECKED(QUEEN3(), QUEEN3({ id: 'g-queen2', opp: 'aiko' })) });
  await page.goto('./');
  await waitState(page, 'player');
  await puzzlesTab(page);
  await expect(page.locator('#pz-mine-sub')).toHaveText('2 to practise · unrated · from games vs Dr. Ofori, Aiko');
  await page.click('#pz-mine');
  await expect(page.locator('#try-tag')).toHaveText('Practice 1 of 2 · unrated');
  await expect(page.locator('#opp-name')).toHaveText('Dr. Ofori');
  await move(page, 'f3', 'g5'); // the knight, not the engine's bishop
  await expect(page.locator('#opp-say')).toContainText('Nxg5 works too.', { timeout: 10000 });
  await expect(page.locator('#btn-next')).toHaveAttribute('aria-label', 'Next position, 2 of 2');
  // Another tab's games push the second one out before Next.
  await page.evaluate(() => { const k = 'neutrochess:v1:history', h = JSON.parse(localStorage.getItem(k)); delete h.data.games['g-queen2']; h.rev++; localStorage.setItem(k, JSON.stringify(h)); });
  const before = await everything(page);
  await page.click('#btn-next');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#puzzle-setup')).toBeVisible();
  await expect(page.locator('#pz-mine-sub')).toHaveText('1 to practise · unrated · from games vs Dr. Ofori');
  expect(await everything(page)).toEqual(before);
});

test('18 December rank 3: practice left half-way leaves nothing behind, and a daily puzzle in progress is still there', async ({ page }) => {
  await seed(page, null, { ...SET(), ...CHECKED(QUEEN3()) });
  await page.goto('./');
  await page.click('#tab-puzzle');
  await page.click('#pz-daily'); // today's puzzle, started and left
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect.poll(() => page.evaluate(() => !!localStorage.getItem('neutrochess:v1:puzzle'))).toBe(true);
  await puzzlesTab(page);
  const before = await everything(page);
  await page.click('#pz-mine');
  await expect(page.locator('#try-tag')).toHaveText('Practice 1 of 1 · unrated');
  await move(page, 'h2', 'h3'); // a wrong try, then away mid-set
  await expect(page.locator('#opp-say')).toHaveText('Not h3. Try again.', { timeout: 10000 });
  await page.reload();
  await expect(page.locator('#try-tag')).toBeHidden();
  expect(await everything(page)).toEqual(before); // nothing kept from the practice: no record, rating, streak, history or game
  await homeQuietly(page);
  await expect(page.locator('#continue-puzzle')).toBeVisible(); // the daily puzzle, still in progress
  await page.click('#continue-puzzle');
  await expect(page.locator('#opp-name')).toHaveText('Puzzle of the day');
});

test('18 December rank 3: no row without a complete check of a game of your own', async ({ page }) => {
  const g = QUEEN3({ id: 'g-unchecked' });
  await seed(page, savedGame({ opp: 'pip' }), { ...SET(), ...HISTORY(g) }); // in history, never checked
  await page.goto('./');
  await waitState(page, 'player');
  await puzzlesTab(page);
  await expect(page.locator('#pz-daily')).toBeVisible();
  await expect(page.locator('#pz-mine')).toBeHidden();
});

// 18 December review (REVIEW.md), rank 4: the chosen theme's first tries, clean, helped and missed, joined from the saved
// attempts to the set's themes, and its latest miss again, unrated. The daily run and the rating are untouched.
const SET4 = parseSet(readFileSync(new URL('../../src/puzzles.txt', import.meta.url), 'utf8'));
const [m1a, m1b, m1c, m1d] = SET4.filter((p) => inTheme(p, 'mateIn1')).slice(0, 4);
const fork = SET4.find((p) => inTheme(p, 'fork') && !inTheme(p, 'mateIn1'));
const T0 = Date.now() - 864e5;
const storage4 = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).sort()));
const ATT = { [m1a.id]: [T0, 1, m1a.rating], [m1b.id]: [T0 + 1, 0.5, m1b.rating], [m1c.id]: [T0 + 2, 0, m1c.rating], [m1d.id]: [T0 + 3, 0, m1d.rating], [fork.id]: [T0 + 4, 0, fork.rating] };

test('18 December rank 4: Puzzles counts the theme\'s first tries and retries its latest miss unrated', async ({ page }) => {
  await seed(page, null, { ...SET({ mode: 'puzzle', ptheme: 'mateIn1' }), 'neutrochess:v1:puzzles': env({ att: ATT, daily: {} }) });
  await page.goto('./');
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-tries-text')).toHaveText('First tries here: 1 clean · 1 helped · 2 missed');
  await page.selectOption('#pz-theme', 'any');
  await expect(page.locator('#pz-tries-text')).toHaveText('First tries here: 1 clean · 1 helped · 3 missed');
  await page.selectOption('#pz-theme', 'mateIn1');
  const before = await storage4(page);
  await expect(page.locator('#pz-retry')).toBeVisible();
  await page.click('#pz-retry');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  const pz = (await stored(page, 'puzzle')).pz;
  expect(pz.id).toBe(m1d.id); // the latest miss in Mate in 1
  expect(pz.rated).toBe(false);
  await expect(page.locator('#opp-rating')).toHaveText('Practice · unrated'); // the board says it doesn't count
  expect(pz.daily).toBeNull();
  expect(JSON.parse((await storage4(page))['neutrochess:v1:puzzles'])).toEqual(JSON.parse(before['neutrochess:v1:puzzles']));
  // Retry a miss again: the miss before it, not the one just retried.
  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-puzzle');
  await page.click('#pz-retry');
  await expect.poll(async () => (await stored(page, 'puzzle')).pz.id).toBe(m1c.id);
});

test('18 December rank 4: a theme with no first tries says so and offers no retry', async ({ page }) => {
  await seed(page, null, SET({ mode: 'puzzle', ptheme: 'skewer' }));
  await page.goto('./');
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-tries-text')).toHaveText('No first tries in this theme yet');
  await expect(page.locator('#pz-retry')).toBeHidden();
});

test('18 December rank 8: after the original five discovered attacks, Normal still has an unseen one within 150', async ({ page }) => {
  const att = { jylmp: [1, 1, 503], c0T8y: [2, 0, 506], arVyF: [3, 0.5, 549], yMXCf: [4, 0.5, 549], DDBij: [5, 0, 553] };
  await seed(page, null, { ...SET({ mode: 'puzzle', ptheme: 'discovered' }), 'neutrochess:v1:puzzles': env({ att, daily: {} }) });
  await page.goto('./');
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-rating')).toHaveText(/^600/);
  await page.click('#play');
  await expect.poll(async () => (await stored(page, 'puzzle'))?.pz?.rated).toBe(true);
  const { pz } = await stored(page, 'puzzle');
  expect(inTheme(pz, 'discovered')).toBe(true);
  expect(pz.id in att).toBe(false);
  expect(Math.abs(pz.rating - 500)).toBeLessThanOrEqual(150);
  expect((await stored(page, 'puzzles')).att).toEqual(att);
});

// 18 December review (REVIEW.md), rank 5: in Learn a move off the line is a different line, with a neutral icon, and
// where the course branches there it names the other line. Drill keeps "Not the line".
const kid = COURSES.find((c) => c.id === 'kid'), mako = kid.lines.find((l) => l.id === 'makogonov'), bayonet = kid.lines.find((l) => l.id === 'bayonet');
const makoLine = readLine(kid, mako);
const LEARN5 = (kind) => ({ 'neutrochess:v1:course': env({ id: 'c-five', mode: 'course', color: 'w', fen: makoLine.fen, moves: makoLine.uci.slice(0, 8), result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null,
  cs: { course: 'kid', line: 'makogonov', kind, uci: makoLine.uci, queue: [], help: 0, missed: false, done: false, fb: null } }), ...SET({ mode: 'course' }) });
test('18 December rank 5: in Learn, a move that starts another line of the course is named as that line, without a mistake icon', async ({ page }) => {
  await seed(page, null, LEARN5('learn'));
  await page.goto('./');
  await expect(page.locator('#opp-rating')).toHaveText('Learn');
  await move(page, 'g1', 'f3'); // 5.Nf3, the Classical, where this line plays 5.h3
  await expect(page.locator('#feedback')).toContainText('Different line');
  await expect(page.locator('#feedback .kdot.k-mistake')).toHaveCount(0);
  const why = readLine(kid, bayonet).notes[8]; // that line's own note on 5.Nf3: the contrast, as the course authors it
  expect(why).toBe('Guard d4 and clear the way to castle.');
  await expect(page.locator('#course-note')).toHaveText(`Nf3 leads to ${bayonet.name}, also in this course: ${why} In this line, play h3.`);
  await expect(page.locator('#announcer')).toHaveText(`knight to f3 leads to ${bayonet.name}, also in this course: ${why} In this line, play pawn to h3.`);
});

test('18 December rank 5: Drill still says Not the line and stays silent before the move', async ({ page }) => {
  await seed(page, null, LEARN5('drill'));
  await page.goto('./');
  await expect(page.locator('#opp-rating')).toHaveText('Drill');
  await expect(page.locator('#course-note')).toHaveText('Your move: play the line from memory.');
  await move(page, 'g1', 'f3');
  await expect(page.locator('#feedback')).toContainText('Not the line');
  await expect(page.locator('#course-note')).toHaveText('Not Nf3. Try again.');
});

// 18 December review (REVIEW.md), rank 6: Home's New game row and the Computer tab's Play button describe the same
// choices in the same words, for all eight combinations of the evaluation bar, move feedback and takebacks.
const AIDS = [
  [false, false, true, 'Evaluation and feedback off'],
  [true, false, true, 'Evaluation on · Feedback off'],
  [false, true, true, 'Evaluation off · Feedback on'],
  [true, true, true, 'Evaluation and feedback on'],
  [false, false, false, 'Evaluation and feedback off · Takebacks off'],
  [true, false, false, 'Evaluation on · Feedback off · Takebacks off'],
  [false, true, false, 'Evaluation off · Feedback on · Takebacks off'],
  [true, true, false, 'Evaluation and feedback on · Takebacks off'],
];
for (const [evalBar, feedback, takebacks, words] of AIDS) {
  test(`18 December rank 6: ${words}, said the same on Home and in Computer`, async ({ page }) => {
    await page.route('**/stockfish/**', (r) => r.abort());
    await seed(page, savedGame({ opp: 'ofori', moves: ['e2e4'] }), SET({ opp: 'ofori', color: 'r', evalBar, feedback, takebacks }));
    await page.goto('./');
    await homeQuietly(page);
    await expect(page.locator('#next-game .rc-sub')).toHaveText('You v Dr. Ofori'); // the tile names the opponent; its label and Computer say the rest
    await expect(page.locator('#next-game')).toHaveAttribute('aria-label', `New game vs Dr. Ofori. Computer · random colour · ${words}.`);
    await page.click('#tab-solo');
    await expect(page.locator('#play-sub')).toHaveText(words);
    await expect(page.locator('#play')).toHaveAttribute('aria-label', `Play Dr. Ofori with a random colour. ${words}.`);
  });
}

test('18 December rank 6: the longest summary, Dr. Ofori with a random colour at large text, clips nothing and keeps Import reachable', async ({ page }) => {
  await page.route('**/stockfish/**', (r) => r.abort());
  await big(page);
  await seed(page, savedGame({ opp: 'ofori', moves: ['e2e4'] }), SET({ opp: 'ofori', color: 'r', evalBar: true, feedback: false, takebacks: false }));
  await page.goto('./');
  await homeQuietly(page);
  await noClipping(page, '#next-game');
  await page.click('#tab-solo');
  await noClipping(page, '.home-foot');
  await page.locator('#home .screen-scroll:visible').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await reachable(page, '#solo-setup');
  await expect(page.locator('#go-import')).toBeVisible();
});

// 18 December review rank 7: the next opponent introduced on the card you play from. Who they are and how they play
// come first, the room and their first words on the same card, the rules where you commit, and Skip stays.
test('18 December rank 7: Play Pip reaches the challenge in two taps, with the room, her tendency, her words and the rules on it', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  await page.click('#tab-story');
  await page.click('#play');
  await expect(page.locator('#beat-title')).toHaveText('The Ladder');
  await expect(page.locator('#beat-skip')).toBeVisible(); // Skip stays
  let taps = 0;
  while (!((await page.locator('#beat-next').textContent()) || '').startsWith('Play as') && taps < 8) { await page.click('#beat-next'); taps++; }
  expect(taps).toBe(2); // the two prologue cards; five on main
  await expect(page.locator('#beat-kick')).toHaveText('Rung 1 of 13 · The front room');
  await expect(page.locator('#beat-title')).toHaveText('Pip');
  await expect(page.locator('#beat-text')).toHaveText('Brand new to chess. Leaves pieces hanging.');
  await expect(page.locator('#beat-say')).toHaveText(`“${RUNGS[0].intro}”`);
  // The tendency before the greeting, the rules among the facts above the button.
  expect(await page.locator('#beat > *:not([hidden])').evaluateAll((els) => els.map((e) => e.id).filter(Boolean))).toEqual(['beat-art', 'beat-kick', 'beat-title', 'beat-text', 'beat-say', 'beat-facts']);
  await expect(page.locator('#beat-facts')).toContainText('Club rules: no takebacks, no hints, no move feedback');
  expect(Object.keys(await stored(page, 'story').then((p) => p.seen))).toEqual(expect.arrayContaining(['prologue', 'ch:0', 'intro:pip']));
  // Not now, then the same button: nothing new to read, so it starts the game, as before.
  await page.click('#beat-skip');
  await page.click('#play');
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/);
  await waitState(page, 'player');
  await expect(page.locator('#opp-name')).toHaveText('Pip');
});

test('18 December rank 7: after a win, one Continue from the last opponent\'s words to the next challenge; large text keeps the card readable', async ({ page }) => {
  await big(page);
  await seed(page, null, { ...SET(), 'neutrochess:v1:story': env({ beaten: { pip: { at: 1, gid: 'g', ladder: RUNGS.length } }, seen: { prologue: 1, 'ch:0': 1, 'intro:pip': 1 } }) });
  await page.goto('./');
  await page.click('#tab-story');
  await page.click('#play'); // Pip's words, not yet read
  await expect(page.locator('#beat-text')).toContainText('Rosa’s next');
  await page.click('#beat-next');
  await expect(page.locator('#beat-title')).toHaveText('Rosa');
  await expect(page.locator('#beat-say')).toHaveText(`“${RUNGS[1].intro}”`);
  await expect(page.locator('#beat-next')).toHaveText(/^Play as /);
  const sc = page.locator('#story-scene .screen-scroll');
  for (const where of [0, 1e5]) {
    await sc.evaluate((e, y) => { e.scrollTop = y; }, where);
    await noClipping(page, '#story-scene');
    await reachable(page, '#story-scene');
  }
});

test('reopening unchanged Options keeps the controls and explanations in place', async ({ page }) => {
  await seed(page, savedGame({ opp: 'rosa' }), SET({ opp: 'rosa' }));
  await page.goto('./');
  await waitState(page, 'player');
  await page.click('#btn-options');
  await page.click('#opt-legal');
  await page.click('#sheet-options [data-close]');
  await page.evaluate(() => {
    window.changedRows = [];
    new MutationObserver(records => {
      for (const r of records) window.changedRows.push(r.target.id);
    }).observe(document.getElementById('sheet-options'), { subtree: true, childList: true });
  });
  await page.click('#btn-options');
  await expect(page.locator('#opt-home')).toBeFocused();
  await expect(page.locator('#opt-legal')).not.toBeChecked();
  expect(await page.evaluate(() => window.changedRows)).toEqual([]);
});

test('21 December rank 4: a reply can take its time, up to 2.5 s, instead of the same half second', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999; }); // the slowest draw
  await seed(page, savedGame({ opp: 'priya' }), SET({ opp: 'priya' }));
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'e2', 'e4');
  const t0 = Date.now();
  await expect(page.locator('#moves .san span')).toHaveCount(2);
  const ms = Date.now() - t0;
  expect(ms).toBeGreaterThan(1900); // main: 0.85 s at the longest
  expect(ms).toBeLessThan(5000);
});

test('24 December rank 3: a rating names its scale, Neutro has none, and Records says what moved', async ({ page }) => {
  const at = Date.UTC(2026, 11, 1);
  await seed(page, null, { ...SET({ opp: 'priya' }), 'neutrochess:v1:records': env({ games: { r1: { opp: 'tomasz', res: 'win', color: 'w', plies: 40, at } } }) });
  await big(page);
  await page.goto('./');
  await page.click('#tab-solo');
  await expect(page.locator('#plate-level')).toHaveText('About 850 · Chess.com rapid');
  await noClipping(page, '#opp-plate');
  const neutro = page.locator('.opp-card[data-opp="neutro"]');
  await expect(neutro).toHaveAttribute('aria-label', /^Neutro, full strength\. /);
  await neutro.click();
  await expect(page.locator('#plate-level')).toHaveText('Full strength');
  await expect(page.locator('#solo-setup')).not.toContainText('2700');
  await page.click('#tab-home');
  await page.click('#go-records');
  await expect(page.locator('#rec-solo ~ .rec-scale')).toHaveText('Ratings are on Chess.com rapid’s scale. Most changed in December 2026, when Tomasz, Femi, Margit and Joon also became easier: an older win over them was worth more.');
  await expect(page.locator('#records-body .rec-table').first()).toContainText('Full strength');
  await noClipping(page, '#records-body');
});

test('24 December rank 3: with no older games, Records names the scale and nothing else', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  await page.click('#go-records');
  await expect(page.locator('#rec-solo ~ .rec-scale')).toHaveText('Ratings are on Chess.com rapid’s scale.');
});

// 29 December rank 1: move 7.bxc3 only takes back, with the king in check. Every check is finished before the move, as when you think.
const RECAPTURE = ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'g1f3', 'd5c4', 'e2e4', 'f8b4', 'c1g5', 'b4c3'];
const LEGAL = ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'f1c4', 'c8g4', 'b1c3', 'h7h6']; // …h6, not …g6: there the engine's two scores sit on Brilliant's cut-off
const sanAt = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);
// Your last move has its label and the evaluation bar has the position on the board, so nothing is left to check.
const allChecked = async (page, ply) => {
  await expect(sanAt(page, ply)).toHaveAttribute('aria-label', /, (book move|best move|excellent|good|inaccuracy|mistake|missed|blunder|brilliant|great move)/, { timeout: 60000 });
  await expect(page.locator('#evaluation')).toHaveAttribute('data-label', /\d/, { timeout: 60000 });
};
const checking = (moves) => savedGame({ id: 'g-live', opp: 'priya', moves, feedback: true, evalBar: true });

test('29 December rank 1: a plain recapture isn’t a Great move, and every label is the same when the game is opened again', async ({ page }) => {
  await seed(page, checking(RECAPTURE), SET({ opp: 'priya', feedback: true, evalBar: true }));
  await page.goto('./');
  await allChecked(page, 11);
  await move(page, 'b2', 'c3');
  await expect(sanAt(page, 13)).toHaveAttribute('aria-label', /pawn takes c3, best move\.$/, { timeout: 60000 }); // main: great move
  await waitState(page, 'player');
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect.poll(() => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('neutrochess:v1:history') || '{"data":{}}').data.games || {})[0]?.s?.evals.length ?? 0), { timeout: 90000 }).toBeGreaterThan(14);
  const labels = () => page.locator('#moves .san').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
  const live = await labels();
  await page.reload();
  await expect.poll(labels, { timeout: 60000 }).toEqual(live);
});

test('29 December rank 1: a sacrifice that works is Brilliant as you play it, and a move taken back leaves nothing behind', async ({ page }) => {
  await seed(page, checking(LEGAL), SET({ opp: 'priya', feedback: true, evalBar: true }));
  await page.goto('./');
  await allChecked(page, 7);
  await move(page, 'f3', 'e5'); // Légal's: the queen on d1 is left to the bishop
  await expect(sanAt(page, 9)).toHaveAttribute('aria-label', /knight takes e5, brilliant/, { timeout: 60000 }); // main: great move
  await waitState(page, 'player');
  await page.click('#btn-undo');
  await expect(sanAt(page, 9)).toHaveCount(0);
  await move(page, 'd2', 'd3');
  await expect(sanAt(page, 9)).toHaveAttribute('aria-label', /pawn to d3, (missed chance|mistake|blunder)/, { timeout: 60000 });
});

// 29 December rank 2: the review's Priya game, already checked, as it opens after a relaunch. The scores are kept with a
// game and the engine's lines aren't, so each line here is searched for when its move is opened.
const PRIYA = JSON.parse(readFileSync(new URL('../fixtures/priya-review.json', import.meta.url), 'utf8'));
const priya = (cut = PRIYA.moves.length) => {
  const g = savedGame({ id: 'g-priya', opp: 'priya', moves: PRIYA.moves.slice(0, cut), result: { result: '1-0', reason: 'checkmate' }, endedAt: 1 });
  return [g, { ...SET({ opp: 'priya' }), 'neutrochess:v1:history': env({ games: { 'g-priya': { at: 1, g, s: PRIYA.s } } }) }];
};
const why = (page) => page.locator('#why');
const openReview = async (page) => { await page.goto('./'); if (await page.locator('#home.open').count()) await page.click('#continue-game'); await expect(sanAt(page, 5)).toHaveAttribute('aria-label', /blunder/); };
const analyseAsks = (page) => page.evaluate(() => (window.__asks || []).filter((a) => a.opts.analyse).length);
const pieces = (page) => page.locator('#squares .sq').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')).join());

test('29 December rank 2: a review says why a move was wrong, plays the line and comes back to the move', async ({ page, context }) => {
  await seed(page, ...priya());
  await openReview(page);
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  await sanAt(page, 5).click();
  await expect(page.locator('#opp-say')).toHaveText('Blunder. e5 was better.'); // as before
  await expect(why(page)).toHaveText('Black’s pawn can take the bishop on c4 for nothing.', { timeout: 20000 });
  await expect(page.locator('#announcer')).toContainText('Black’s pawn can take the bishop on c4 for nothing.');
  const size = (await page.locator('#board').boundingBox()).width, at = await pieces(page);

  await page.click('#show-why');
  await expect(why(page)).toContainText('After 3.Bc4: dxc4');
  await expect(sq(page, 'c4')).toHaveAttribute('aria-label', 'c4, black pawn');
  await expect(page.locator('#return-live')).toHaveText('Back to 3.Bc4');
  await expect(page.locator('#return-live')).toBeFocused(); // the key that was tapped has gone
  await page.click('#return-live');
  await expect(sanAt(page, 5)).toHaveAttribute('aria-current', 'true');
  expect(await pieces(page)).toBe(at);
  await expect(page.locator('#show-why')).toBeFocused();

  // The missed mate, offline: the whole line, to mate.
  await context.setOffline(true);
  await sanAt(page, 27).click();
  await expect(why(page)).toHaveText('White had a forced mate in 3, starting with Qa3+.', { timeout: 20000 });
  await expect(page.locator('#show-why')).toHaveText('Show line');
  await page.click('#show-why');
  await expect(why(page)).toContainText(/Instead of 14\.Bxf6: Qa3\+ Q(b4|c5) Qx\1\+ Be7 Rd8#/, { timeout: 15000 });
  await expect(sq(page, 'd8')).toHaveAttribute('aria-label', 'd8, white rook');
  await page.click('#prev-move'); // a step leaves the line
  await expect(sanAt(page, 26)).toHaveAttribute('aria-current', 'true');
  await expect(why(page)).not.toContainText('Instead of');

  // No proven reason: the words of before, and no line.
  await sanAt(page, 13).click();
  await expect(page.locator('#opp-say')).toHaveText('Inaccuracy. Nb5 was better.');
  await page.waitForTimeout(3000);
  await expect(why(page)).toHaveText('');
  await expect(page.locator('#show-why')).toBeHidden();

  // The opponent's own slips too, in the same voice.
  for (const ply of [16, 20, 22, 26]) {
    await sanAt(page, ply).click();
    await page.waitForTimeout(1500);
    expect(await why(page).textContent()).not.toMatch(/\b(I|me|my|you|your)\b/i);
  }
  expect((await page.locator('#board').boundingBox()).width).toBe(size);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before); // nothing is saved
});

test('29 December rank 2: stepping away stops the search, and coming back asks again', async ({ page }) => {
  await seed(page, ...priya());
  await page.addInitScript(() => { window.__slowReview = 700; });
  await openReview(page);
  await sanAt(page, 5).click();
  await expect.poll(() => analyseAsks(page)).toBe(1);
  await sanAt(page, 7).click(); // not flagged
  await page.waitForTimeout(2000);
  expect(await analyseAsks(page)).toBe(1); // its second search never came
  await expect(why(page)).toHaveText('');
  await page.evaluate(() => { window.__slowReview = 0; });
  await sanAt(page, 5).click();
  await expect(why(page)).toHaveText(/^Black’s pawn can take/, { timeout: 20000 });
  const asked = await analyseAsks(page);
  await sanAt(page, 7).click();
  await sanAt(page, 5).click();
  await expect(why(page)).toHaveText(/^Black’s pawn can take/);
  expect(await analyseAsks(page)).toBe(asked); // found once, kept while the game is open
});

test('29 December rank 2: Try again shows the mate you found, and never a reason about a recapture', async ({ page }) => {
  await seed(page, ...priya());
  await openReview(page);
  await sanAt(page, 27).click();
  await page.click('#btn-try');
  await expect(page.locator('#opp-say')).toHaveText('Find mate in 3.');
  await page.waitForTimeout(2500);
  await expect(why(page)).toHaveText(''); // no answer before it's asked for
  await expect(page.locator('#show-why')).toHaveText('Show reply');
  await move(page, 'f3', 'a3');
  await expect(page.locator('#opp-say')).toHaveText("That's it: mate in 3."); // main: Qxc7 is no longer possible
  await expect(page.locator('#show-why')).toHaveText('Show mate');
  await page.click('#show-why');
  await expect(why(page)).toContainText(/Qa3\+ Q(b4|c5) Qx\1\+ Be7 Rd8#/, { timeout: 15000 });
  await page.click('#return-live');
  await expect(page.locator('#opp-say')).toHaveText("That's it: mate in 3.");
  await expect(page.locator('#return-live')).toHaveText('Back to 14.Bxf6');
});

test('29 December rank 2: two players, checked for the first time: the side that slipped is named', async ({ page }) => {
  await seed(page, duoGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'], result: { result: '1-0', reason: 'checkmate' }, endedAt: 1, players: { w: 'Sam', b: 'Jo' } }), SET());
  await page.goto('./');
  if (await page.locator('#home.open').count()) await page.click('#continue-game');
  await expect(sanAt(page, 6)).toHaveAttribute('aria-label', /blunder/, { timeout: 60000 });
  await sanAt(page, 6).click();
  await expect(why(page)).toHaveText('That allows Qxf7, checkmate.');
  await page.click('#show-why');
  await expect(why(page)).toContainText('After 3…Nf6: Qxf7#');
});

for (const [w, h] of [[393, 852], [375, 667], [852, 393]]) test(`29 December rank 2: at ${w}x${h} and 28 px text the reason, the line and the moves all have room`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await big(page);
  await seed(page, ...priya());
  await openReview(page);
  await page.addStyleTag({ content: '* { font-family: "DejaVu Sans" !important; }' }); // the widest of the test machines' fonts, on all of them
  const list = () => page.locator('.movebar').boundingBox(), board = () => page.locator('#board').boundingBox();
  await sanAt(page, 7).click();
  const l0 = await list(), b0 = await board();
  await sanAt(page, 5).click();
  await expect(why(page)).toHaveText(/^Black’s pawn/, { timeout: 20000 });
  expect(await board()).toEqual(b0);
  expect(await list()).toEqual(l0); // the moves don't jump when a reason arrives
  expect(await why(page).evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  for (const id of ['show-why', 'return-live']) expect(await page.evaluate((i) => { // drawn 34 px high, 44 to touch
    const r = document.getElementById(i).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    return [-21, 0, 21].map((d) => document.elementFromPoint(x, y + d)?.id);
  }, id)).toEqual([id, id, id]);
  await noClipping(page, '#me-panel');
  await page.waitForTimeout(300); // at rest: no row of moves is cut
  expect(await page.evaluate(() => { const b = document.getElementById('moves').getBoundingClientRect(); return [...document.querySelectorAll('#moves .san')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > b.top + 1 && r.top < b.bottom - 1 && (r.top < b.top - 1 || r.bottom > b.bottom + 1); }).map((e) => e.textContent); })).toEqual([]);
  await sanAt(page, 27).click();
  await expect(why(page)).toHaveText(/^White had a forced mate/, { timeout: 20000 });
  await page.click('#show-why');
  await expect(why(page)).toContainText('Rd8#', { timeout: 15000 });
  await noClipping(page, '#me-panel');
  await page.click('#btn-try');
  await move(page, 'f3', 'a3');
  await expect(page.locator('#show-why')).toHaveText('Show mate');
  if (w !== 375) expect(await page.locator('#me-name').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0); // main: "Y." at 393
});

test('29 December rank 2: in a game with Bea the mate you find in Try again is shown too, and her own words stay', async ({ page }) => {
  const said = { 27: { ply: 27, uci: 'e5f6', san: 'Bxf6', kind: 'miss', sort: 'reason', how: 'missed-mate', why: 'You had a forced mate in 3, starting with Qa3+.', hint: 'You had a forced mate in 3.', better: '', habit: 'mate', line: { after: false, moves: ['f3a3', 'c4b4', 'a3b4', 'f6e7', 'd1d8'] }, arrows: [['f3', 'a3']] } };
  const g = savedGame({ id: 'g-bea', mode: 'coach', opp: 'bea', plays: 'priya', feedback: true, hi: 'Hello.', said, slips: [], stop: null, moves: PRIYA.moves, result: { result: '1-0', reason: 'checkmate' }, endedAt: 1 });
  await seed(page, null, { ...SET({ mode: 'coach', withCoach: true }), 'neutrochess:v1:coach-game': env(g, 8), 'neutrochess:v1:coach-history': env({ games: { 'g-bea': { at: 1, g, s: PRIYA.s } } }, 8) });
  await page.goto('./');
  if (await page.locator('#home.open').count()) await page.click('#continue-coach');
  await sanAt(page, 27).click();
  await expect(page.locator('#coach-text')).toContainText('You had a forced mate in 3');
  await expect(why(page)).toBeHidden();
  await page.click('#btn-try');
  await move(page, 'f3', 'a3');
  await expect(page.locator('#coach-text')).toHaveText("That's it: mate in 3.");
  await page.click('#show-why');
  await expect(page.locator('#coach-head')).toHaveText('Instead of Bxf6: Qa3+ Qb4 Qxb4+ Be7 Rd8#', { timeout: 15000 });
  await page.click('#return-live');
  await expect(page.locator('#coach-text')).toHaveText("That's it: mate in 3.");
});

test('29 December rank 2: opened for the first time and again after a relaunch, a move has the same reason', async ({ page }) => {
  const moves = PRIYA.moves.slice(0, 8), g = savedGame({ id: 'g-short', opp: 'priya', moves, result: { result: '0-1', reason: 'resign' }, endedAt: 1 });
  await seed(page, g, { ...SET({ opp: 'priya' }), 'neutrochess:v1:history': env({ games: { 'g-short': { at: 1, g } } }) });
  const reason = async () => {
    await page.goto('./');
    if (await page.locator('#home.open').count()) await page.click('#continue-game');
    await expect(sanAt(page, 5)).toHaveAttribute('aria-label', /blunder|mistake/, { timeout: 60000 });
    await sanAt(page, 5).click();
    await expect(why(page)).toHaveText(/./, { timeout: 60000 });
    return why(page).textContent();
  };
  const first = await reason();
  await expect.poll(() => page.evaluate(() => !!JSON.parse(localStorage.getItem('neutrochess:v1:history')).data.games['g-short'].s), { timeout: 60000 }).toBe(true);
  expect(await reason()).toBe(first);
});

test('29 December rank 2: Play here waits until the line has left the board', async ({ page }) => {
  await seed(page, ...priya());
  await openReview(page);
  await sanAt(page, 5).click();
  await expect(page.locator('#btn-here')).toBeEnabled();
  await page.locator('#show-why').click({ timeout: 20000 });
  await expect(page.locator('#btn-here')).toBeDisabled(); // it would start from the move, not from the board shown
  await page.click('#return-live');
  await expect(page.locator('#btn-here')).toBeEnabled();
});

test('29 December rank 2: a search that gets no answer is asked again, not kept as no reason', async ({ page }) => {
  await seed(page, ...priya());
  await page.addInitScript(() => { window.__slowReview = 60000; });
  await openReview(page);
  await sanAt(page, 27).click();
  await expect.poll(() => analyseAsks(page)).toBe(1);
  await page.evaluate(() => { window.__slowReview = 0; }); // only the first search, the one that shows the mate, is lost
  await page.waitForTimeout(11000); // its own limit is 10 s
  await sanAt(page, 25).click();
  const asked = await analyseAsks(page);
  await sanAt(page, 27).click();
  await expect.poll(() => analyseAsks(page)).toBeGreaterThan(asked);
  await expect(why(page)).toHaveText(/^White had a forced mate in 3/, { timeout: 20000 });
});

test('29 December rank 2: Show mate plays only the mate you found', async ({ page }) => {
  // Two rooks, two mates in 2: 1.Ra7 and 1.Rb7. The engine names the second, as the record does, and says 1.Kf1 let it go.
  const g = savedGame({ id: 'g-two', opp: 'priya', fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', moves: ['g1f1', 'g8f8'], result: { result: '0-1', reason: 'resign' }, endedAt: 1 });
  const s = { evals: [30997, 100, -100], best: ['b1b7', 'g8f8', 'b1b7'], second: [30997, 100, -100], book: [false, false, false], checked: { 1: { best: 'b1b7', sb: 30997 } } };
  await seed(page, g, { ...SET({ opp: 'priya' }), 'neutrochess:v1:history': env({ games: { 'g-two': { at: 1, g, s } } }) });
  await page.goto('./');
  if (await page.locator('#home.open').count()) await page.click('#continue-game');
  await sanAt(page, 1).click();
  await page.click('#btn-try');
  await page.waitForTimeout(1500);
  await move(page, 'a2', 'a7');
  await expect(page.locator('#opp-say')).toHaveText('Ra7 works too, as good as Rb7.', { timeout: 10000 });
  await expect(page.locator('#show-why')).not.toHaveText('Show mate');
  await page.click('#btn-try');
  await move(page, 'b1', 'b7');
  await expect(page.locator('#opp-say')).toHaveText("That's it: mate in 2.");
  await expect(page.locator('#show-why')).toHaveText('Show mate');
});

test('29 December rank 2: on the last position, at 28 px text, the names, Show line and Result all fit', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await big(page);
  await seed(page, duoGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'], result: { result: '1-0', reason: 'resign' }, endedAt: 1, players: { w: 'Christopher', b: 'Jo' } }), SET());
  await page.goto('./');
  if (await page.locator('#home.open').count()) await page.click('#continue-game');
  await expect(page.locator('#show-why')).toBeVisible({ timeout: 60000 });
  await expect(page.locator('#show-result')).toBeVisible();
  const fits = () => page.locator('#me-panel').evaluate((e) => [...e.querySelectorAll('button:not([hidden])')].every((b) => b.getBoundingClientRect().right <= innerWidth) && e.querySelector('.name').getBoundingClientRect().width > 20);
  expect(await fits()).toBe(true);
  await page.click('#show-why');
  expect(await fits()).toBe(true);
});

test('29 December rank 2: at 375x667 with the evaluation bar and 28 px text, the moves stay above the keys', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await big(page);
  const [g, extra] = priya();
  g.evalBar = true;
  await seed(page, g, extra);
  await openReview(page);
  await sanAt(page, 5).click();
  await expect(why(page)).toHaveText(/^Black’s pawn/, { timeout: 20000 });
  const bottom = await page.locator('.movebar').evaluate((e) => e.getBoundingClientRect().bottom);
  expect(bottom).toBeLessThanOrEqual(await page.locator('.actions').evaluate((e) => e.getBoundingClientRect().top + 0.5));
});
