// The ways around Home (DECISIONS §34): every path in the tap-count table, walked by tap with the taps counted. "From Home"
// starts on Home; "from a game" starts on the board; "at launch" starts where the app opens with nothing in progress.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState, START } from './helpers.js';
import { RUNGS } from '../../src/story.js';
import { COURSES, readLine } from '../../src/course.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const SET = (extra = {}) => ({ 'neutrochess:v1:settings': env({ sound: false, ...extra }) });
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 451, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const PUZZLE = { 'neutrochess:v1:puzzle': env({ id: 'pz-nav', mode: 'puzzle', color: 'w', fen: P.fen, moves: ['b8b6'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
  pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } }) };
// Story: the first n rungs beaten, every scene up to the next one seen.
function ladder(n) {
  const seen = { prologue: 1 }, beaten = {};
  RUNGS.forEach((r, i) => { if (i <= n) { seen[`intro:${r.id}`] = 1; seen[`ch:${r.ch}`] = 1; } if (i < n) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}` }; seen[`onward:${r.id}`] = 1; } });
  return { 'neutrochess:v1:story': env({ beaten, seen, last: 'b' }) };
}
const STORY_GAME = { 'neutrochess:v1:story-game': env({ id: 's-nav', mode: 'story', opp: 'ines', color: 'w', chose: 'w', fen: START, moves: ['d2d4', 'g8f6'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, feedback: false }, 3) };
const it = COURSES.find((c) => c.id === 'italian'), giuoco = readLine(it, it.lines[0]);
const COURSE_LINE = { 'neutrochess:v1:course': env({ id: 'c-nav', mode: 'course', color: 'w', fen: giuoco.fen, moves: giuoco.uci.slice(0, 2), result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
  cs: { course: 'italian', line: 'giuoco', kind: 'drill', uci: giuoco.uci, queue: [], help: 0, missed: false, done: false, fb: null } }) };
const DUE = { 'neutrochess:v1:courses': env({ lines: { 'italian/giuoco': { learnt: 1, box: 1, due: 1, done: 1, drills: 1, misses: 0, at: 1 } } }) };

// Taps, counted: each is one tap on what a person would tap.
function counter(page) {
  const t = async (sel) => { t.n++; await page.locator(sel).first().click(); };
  t.n = 0;
  t.from = () => { t.n = 0; };
  return t;
}
const onBoard = (page) => expect(page.locator('#home')).not.toHaveClass(/open/);
const homeQuietly = async (page) => { await page.click('#btn-options'); await page.click('#opt-home'); await expect(page.locator('#home')).toHaveClass(/open/); };

test('resuming, everything in progress at once: each row is 1 tap from Home; back to the game from a puzzle is 3', async ({ page }) => {
  await seed(page, savedGame({ opp: 'tomasz', moves: ['e2e4', 'e7e5'] }), { ...SET(), ...PUZZLE, ...ladder(6), ...STORY_GAME, ...COURSE_LINE });
  await page.goto('./');
  await waitState(page, 'player'); // a game in progress opens on the board
  await homeQuietly(page);
  // One list, the game on the board first, then the rest in the tabs' order; no brass on any of it.
  await expect(page.locator('#resume .resume-card:not([hidden])')).toHaveCount(4);
  const ids = await page.locator('#resume .resume-card:not([hidden])').evaluateAll((els) => els.map((e) => e.id));
  expect(ids).toEqual(['continue-game', 'continue-story', 'continue-puzzle', 'continue-course']);
  await expect(page.locator('#continue-puzzle .rc-kick')).toHaveText('Puzzle'); // the puzzle's rating follows the word Puzzle
  await expect(page.locator('#continue-puzzle .rc-meta')).toHaveText('Rated 451 · White to play');
  expect(await page.locator('#resume').evaluate((el) => [...el.querySelectorAll('*')].some((e) => getComputedStyle(e).backgroundImage.includes('rgb(247, 201, 108)')))).toBe(false);
  const t = counter(page);
  for (const [row, check] of [
    ['#continue-story', async () => expect(page.locator('#opp-rating')).toHaveText('Rung 7 of 10 · 1750')],
    ['#continue-puzzle', async () => expect(page.locator('#opp-name')).toHaveText('Puzzle')],
    ['#continue-course', async () => expect(page.locator('#opp-rating')).toHaveText('Drill')],
    ['#continue-game', async () => expect(page.locator('#opp-name')).toHaveText('Tomasz')],
  ]) {
    t.from();
    await t(row);
    await onBoard(page); await check();
    expect(t.n, row).toBe(1);
    await homeQuietly(page);
  }
  // From a puzzle back to the game: Options, Home, the game's row.
  await page.click('#continue-puzzle'); await onBoard(page);
  t.from();
  await t('#btn-options'); await t('#opt-home'); await t('#continue-game');
  await expect(page.locator('#opp-name')).toHaveText('Tomasz');
  expect(t.n).toBe(3);
});

test('a new game against a chosen opponent: 2 at launch, 5 from a game in progress, 3 from the result card; a rematch is 1', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  const t = counter(page);
  await t('.opp-card[data-opp="rosa"]'); await t('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Rosa');
  expect(t.n).toBe(2);
  await waitState(page, 'player'); await move(page, 'e2', 'e4'); await waitState(page, 'player');
  t.from();
  await t('#btn-options'); await t('#opt-home'); await t('.opp-card[data-opp="marco"]'); await t('#play'); await t('#abandon-confirm');
  await expect(page.locator('#opp-name')).toHaveText('Marco');
  expect(t.n).toBe(5);
  await waitState(page, 'player');
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  t.from();
  await t('#over-rematch');
  await expect(page.locator('#opp-name')).toHaveText('Marco');
  expect(t.n).toBe(1);
  await waitState(page, ['player', 'thinking', 'waiting']);
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  t.from();
  await t('#over-new'); await t('.opp-card[data-opp="aiko"]'); await t('#play');
  await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(t.n).toBe(3);
});

test('at launch: two players, a puzzle or a changed colour and feedback are 2 to 4 taps from the Computer tab', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  const t = counter(page);
  await t('#tab-duo'); await t('#play');
  await onBoard(page);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')))).data.mode).toBe('duo');
  expect(t.n).toBe(2);
  await page.click('#btn-options'); await page.click('#opt-home'); await page.click('#tab-solo');
  t.from();
  await t('#tab-puzzle'); await t('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle');
  expect(t.n).toBe(2);
  await homeQuietly(page); await page.click('#tab-solo');
  t.from();
  await t('#color-pick [data-color="b"]'); await t('#home-fb-row'); await t('#play'); // + 1 each (the two-player game had no moves: nothing to confirm)
  await onBoard(page);
  expect(t.n).toBe(3);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')))).data).toMatchObject({ chose: 'b', feedback: true });
});

test('today\'s puzzle: 2 at launch, 1 on the Puzzles tab, 4 from a game', async ({ page }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), SET());
  await page.goto('./');
  await waitState(page, 'player');
  const t = counter(page);
  await t('#btn-options'); await t('#opt-home'); await t('#tab-puzzle'); await t('#pz-daily');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle of the day');
  expect(t.n).toBe(4);
  await homeQuietly(page);
  await expect(page.locator('#tab-puzzle')).toHaveAttribute('aria-selected', 'true');
  t.from();
  await t('#pz-daily');
  await onBoard(page);
  expect(t.n).toBe(1);
});

test('Settings and Records: a setting is 2 taps at launch and from a game; Records is 1 from Home and 2 from a game', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  const t = counter(page);
  await t('#go-settings'); await t('#opt-sound');
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:settings')))).data.sound).toBe(true);
  expect(t.n).toBe(2);
  await page.click('#settings [data-back]');
  t.from();
  await t('#go-records');
  await expect(page.locator('#records')).toHaveClass(/open/);
  expect(t.n).toBe(1);
  await page.click('#records [data-back]');
  await page.click('#play'); await waitState(page, 'player');
  t.from();
  await t('#btn-options'); await t('#opt-sound');
  expect(t.n).toBe(2);
  await page.click('#sheet-options .close');
  t.from();
  await t('#btn-options'); await t('#opt-records');
  await expect(page.locator('#records')).toHaveClass(/open/);
  expect(t.n).toBe(2);
});

test('Story: the next rung is 2 taps at launch and 4 from a game; a beaten rung is 3 in your room, 4 in another', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }), { ...SET(), ...ladder(6) });
  await page.goto('./');
  await waitState(page, 'player');
  const t = counter(page);
  // From a game: Options, Home, Story, Play.
  await t('#btn-options'); await t('#opt-home'); await t('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('6 rungs climbed. Ines is next.');
  await expect(page.locator('#story-room-title')).toHaveText('II. The long tables');
  await expect(page.locator('#play-label')).toHaveText('Play Ines as White');
  await t('#play');
  await onBoard(page); await expect(page.locator('#opp-rating')).toHaveText('Rung 7 of 10 · 1750');
  expect(t.n).toBe(4);
  // A beaten rung in the room you're climbing in: Story, the plate, Play on its card.
  await homeQuietly(page); await page.click('#tab-solo');
  t.from();
  await t('#tab-story'); await t('#story-room [data-rung="aiko"]');
  await expect(page.locator('#beat-kick')).toHaveText('Rung 6 of 10 · beaten');
  await t('#beat-next');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(t.n).toBe(3);
  // One in another room: Story, The Ladder, the plate, Play. (Aiko's game is given up first: replacing a Story game
  // that has moves asks, which is a tap more.)
  await waitState(page, ['player', 'thinking', 'waiting']);
  await page.click('#btn-resign'); await page.click('#resign-confirm'); await page.click('#over-board');
  await homeQuietly(page); await page.click('#tab-solo');
  t.from();
  await t('#tab-story'); await t('#go-ladder'); await t('#story-body [data-rung="pip"]'); await t('#beat-next');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Pip');
  expect(t.n).toBe(4);
  // At launch, with nothing in progress: the Story tab is remembered (1 tap); from the Computer tab it's 2.
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#tab-story')).toHaveAttribute('aria-selected', 'true');
  await page.click('#tab-solo');
  t.from();
  await t('#tab-story'); await t('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Ines');
  expect(t.n).toBe(2);
});

test('Courses: the next drill is 2 taps at launch and 4 from a game; a chosen line is 3; the Courses tab says what\'s due', async ({ page }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), { ...SET(), ...DUE });
  await page.goto('./');
  await waitState(page, 'player');
  const t = counter(page);
  await t('#btn-options'); await t('#opt-home'); await t('#tab-courses');
  await expect(page.locator('#course-status')).toHaveText('1 line due for a drill.');
  await expect(page.locator('[data-course="italian"] .rung-next')).toHaveText('1 due');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Drill 1 due line. Italian Game.');
  await t('#play');
  await onBoard(page); await expect(page.locator('#opp-rating')).toHaveText('Drill');
  expect(await page.evaluate(() => window.__nc.course())).toMatchObject({ course: 'italian', line: 'giuoco', kind: 'drill' });
  expect(t.n).toBe(4);
  // A chosen line, from the Computer tab: Courses, the course, the line.
  await homeQuietly(page); await page.click('#tab-solo');
  t.from();
  await t('#tab-courses'); await t('[data-course="caro"]');
  await expect(page.locator('#courses-title')).toHaveText('Caro-Kann Defence');
  await expect(page.locator('#courses [data-back]')).toHaveAttribute('aria-label', 'Back to home');
  await t('#courses [data-line="advance"]');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Caro-Kann Defence');
  expect(t.n).toBe(3);
  // With the drill on Home's Courses tab, launch with nothing in progress: Courses, Start.
  await page.evaluate(() => { localStorage.removeItem('neutrochess:v1:course'); localStorage.removeItem('neutrochess:v1:game'); const s = JSON.parse(localStorage.getItem('neutrochess:v1:settings')); s.data.mode = 'solo'; localStorage.setItem('neutrochess:v1:settings', JSON.stringify(s)); });
  await page.reload();
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true');
  t.from();
  await t('#tab-courses'); await t('#play');
  await onBoard(page); await expect(page.locator('#opp-rating')).toHaveText('Drill');
  expect(t.n).toBe(2);
});

test('Start from a position: 2 taps and the paste, from the Computer tab and the Two players tab; not offered elsewhere', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
  const t = counter(page);
  for (const tab of ['solo', 'duo']) {
    await page.click(`#tab-${tab}`);
    t.from();
    await t('#go-import');
    await page.fill('#import-text', fen);
    await t('#import-play');
    await onBoard(page);
    expect(t.n, tab).toBe(2);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.fen)).toBe(fen);
    await homeQuietly(page);
  }
  for (const tab of ['story', 'puzzle', 'courses']) { await page.click(`#tab-${tab}`); await expect(page.locator('#go-import')).toBeHidden(); }
});
