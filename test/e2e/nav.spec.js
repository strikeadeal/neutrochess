// The ways around Home (DECISIONS §34, §37): every path in the tap-count table, walked by tap with the taps counted. "From
// Home" starts on Home (the hub); "from a game" starts on the board; "at launch" starts where the app opens with nothing
// in progress, which is Home.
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
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const DAILY_DONE = () => ({ 'neutrochess:v1:puzzles': env({ att: { x1: [1, 1, 1200] }, daily: { [today()]: 1 } }) });
const homeQuietly = async (page) => { await page.click('#btn-options'); await page.click('#opt-home'); await expect(page.locator('#home')).toHaveClass(/open/); };
const onHub = (page) => expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');

test('resuming, everything in progress at once: each row is 1 tap from Home; back to the game from a puzzle is 3', async ({ page }) => {
  await seed(page, savedGame({ opp: 'tomasz', moves: ['e2e4', 'e7e5'] }), { ...SET(), ...PUZZLE, ...ladder(9), ...STORY_GAME, ...COURSE_LINE });
  await page.goto('./');
  await waitState(page, 'player'); // a game in progress opens on the board
  await homeQuietly(page);
  await onHub(page);
  // One list, the game on the board first, then the rest in the bar's order; no brass on any of it.
  await expect(page.locator('#home-hub .resume-card:not([hidden])')).toHaveCount(4);
  const ids = await page.locator('#home-hub .resume-card:not([hidden])').evaluateAll((els) => els.map((e) => e.id));
  expect(ids).toEqual(['continue-game', 'continue-story', 'continue-puzzle', 'continue-course']);
  await expect(page.locator('#continue-puzzle .rc-kick')).toHaveText('');
  await expect(page.locator('#continue-puzzle .rc-meta')).toHaveText('White to play');
  expect(await page.locator('#resume').evaluate((el) => [...el.querySelectorAll('*')].some((e) => getComputedStyle(e).backgroundImage.includes('rgb(247, 201, 108)')))).toBe(false);
  // Up next leaves out what's in Continue: no Story rung, no course step; today's puzzle is still there (another puzzle).
  await expect(page.locator('#next-story')).toBeHidden();
  await expect(page.locator('#next-course')).toBeHidden();
  await expect(page.locator('#next-puzzle .rc-title')).toHaveText('Daily puzzle');
  const t = counter(page);
  for (const [row, check] of [
    ['#continue-story', async () => expect(page.locator('#opp-rating')).toHaveText('Rung 10 of 13 · 1750')],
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

test('your last computer set-up is 1 tap from Home, whatever you did last; a rematch is 1', async ({ page }) => {
  await seed(page, null, { ...SET({ opp: 'aiko', color: 'b', feedback: true, mode: 'puzzle' }), ...DAILY_DONE() });
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await onHub(page); // the last thing started was a puzzle: launch still opens Home
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Aiko as Black. Evaluation off · Feedback on.');
  const t = counter(page);
  await t('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(t.n).toBe(1);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')))).data).toMatchObject({ opp: 'aiko', chose: 'b', feedback: true });
  await waitState(page, 'player'); // Aiko, White, has moved: before that nothing's been played, and Home says Play, not Continue
  // After a puzzle, Home's button is still the computer game: continuing it, with the replay its own row (§38).
  await homeQuietly(page);
  await page.click('#next-puzzle'); // today's is done: the row starts the next puzzle
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle');
  await homeQuietly(page);
  await expect(page.locator('#play-label')).toHaveText('Continue vs Aiko');
  await expect(page.locator('#continue-game:visible .rc-title')).toHaveText('Continue vs Aiko');
  await expect(page.locator('#next-game .rc-title')).toHaveText('New game vs Aiko');
  // Finished: the result card's Rematch, and at launch Home's button.
  await page.click('#continue-game'); await onBoard(page);
  await waitState(page, ['player', 'thinking', 'waiting']);
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  t.from();
  await t('#over-rematch');
  await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(t.n).toBe(1);
  await waitState(page, ['player', 'thinking', 'waiting']);
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await page.reload();
  await onHub(page);
  t.from();
  await t('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(t.n).toBe(1);
});

test('a different opponent: 3 at launch, 6 from a game in progress, 3 from the result card', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  const t = counter(page);
  await t('#tab-solo'); await t('.opp-card[data-opp="rosa"]'); await t('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Rosa');
  expect(t.n).toBe(3);
  await waitState(page, 'player'); await move(page, 'e2', 'e4'); await waitState(page, 'player');
  t.from();
  await t('#btn-options'); await t('#opt-home'); await t('#tab-solo'); await t('.opp-card[data-opp="marco"]'); await t('#play'); await t('#abandon-confirm');
  await expect(page.locator('#opp-name')).toHaveText('Marco');
  expect(t.n).toBe(6);
  await waitState(page, 'player');
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  t.from();
  await t('#over-new'); // New opponent: the Computer module
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true');
  await t('.opp-card[data-opp="aiko"]'); await t('#play');
  await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(t.n).toBe(3);
});

test('at launch: two players and a puzzle are 2 taps; a changed colour and feedback 1 more each, on Computer', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  const t = counter(page);
  await t('#tab-duo'); await t('#play');
  await onBoard(page);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')))).data.mode).toBe('duo');
  expect(t.n).toBe(2);
  await homeQuietly(page);
  t.from();
  await t('#tab-puzzle'); await t('#play');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle');
  expect(t.n).toBe(2);
  await homeQuietly(page);
  t.from();
  await t('#tab-solo'); await t('#color-pick [data-color="b"]'); await t('#home-fb-row'); await t('#play'); // + 1 each (the two-player game had no moves: nothing to confirm)
  await onBoard(page);
  expect(t.n).toBe(4);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')))).data).toMatchObject({ chose: 'b', feedback: true });
});

test('today\'s puzzle: 1 from Home, 3 from a game, 1 in Puzzles; once it\'s solved, the next puzzle is 1 from Home', async ({ page }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), SET());
  await page.goto('./');
  await waitState(page, 'player');
  const t = counter(page);
  await t('#btn-options'); await t('#opt-home'); await t('#next-puzzle');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle of the day');
  expect(t.n).toBe(3);
  await homeQuietly(page);
  await page.click('#tab-puzzle');
  await expect(page.locator('#pz-daily-board')).toBeVisible(); // today's puzzle, on the board
  t.from();
  await t('#pz-daily');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle of the day');
  expect(t.n).toBe(1);
});

test('once today\'s puzzle is solved, Home\'s row starts the next one: 1 tap at launch', async ({ page }) => {
  await seed(page, null, { ...SET(), ...DAILY_DONE() });
  await page.goto('./');
  await onHub(page);
  await expect(page.locator('#next-puzzle .rc-title')).toHaveText('Start a puzzle');
  const t = counter(page);
  await t('#next-puzzle');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Puzzle');
  expect(await page.evaluate(() => window.__nc.puzzle().daily)).toBe(null);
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

test('Story: the next rung is 1 tap from Home and 3 from a game; a beaten rung is 3 in your room, 4 in another', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }), { ...SET(), ...ladder(9) });
  await page.goto('./');
  await waitState(page, 'player');
  const t = counter(page);
  // From a game: Options, Home, the Story row.
  await t('#btn-options'); await t('#opt-home');
  await expect(page.locator('#next-story .rc-title')).toHaveText('Challenge Ines');
  await expect(page.locator('#next-story .rc-sub')).toHaveText('Story · Rung 10');
  await t('#next-story');
  await onBoard(page); await expect(page.locator('#opp-rating')).toHaveText('Rung 10 of 13 · 1750');
  expect(t.n).toBe(3);
  // The Story module: where you are, your room, the same start.
  await homeQuietly(page);
  await expect(page.locator('#next-story')).toBeHidden(); // Ines's game is in Continue now
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('9 of 13 rungs climbed.');
  await expect(page.locator('#story-climb li')).toHaveCount(13);
  await expect(page.locator('#story-climb li.done')).toHaveCount(9);
  await expect(page.locator('#story-room-title')).toHaveText('II. The long tables');
  await expect(page.locator('#play-label')).toHaveText('Continue against Ines');
  // A beaten rung in the room you're climbing in: Story, the plate, Play on its card (replacing Ines's game asks first).
  await page.click('#tab-home');
  t.from();
  await t('#tab-story'); await t('#story-room [data-rung="aiko"]');
  await expect(page.locator('#beat-kick')).toHaveText('Rung 9 of 13 · beaten');
  await t('#beat-next');
  if (await page.locator('#sheet-abandon').evaluate((el) => el.classList.contains('open'))) await page.click('#abandon-confirm'); // not counted: the game in progress
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Aiko');
  expect(t.n).toBe(3);
  // One in another room: Story, The Ladder, the plate, Play.
  await waitState(page, ['player', 'thinking', 'waiting']);
  await page.click('#btn-resign'); await page.click('#resign-confirm'); await page.click('#over-board');
  await homeQuietly(page);
  t.from();
  await t('#tab-story'); await t('#go-ladder');
  await expect(page.locator('#story [data-back]')).toHaveAttribute('aria-label', 'Back to story'); // back where it came from
  await t('#story-body [data-rung="pip"]'); await t('#beat-next');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Pip');
  expect(t.n).toBe(4);
  // At launch, with nothing in progress: Home, and the Story row (1 tap).
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/);
  await onHub(page);
  t.from();
  await t('#next-story');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Ines');
  expect(t.n).toBe(1);
});

test('Courses: the next step is 1 tap from Home and 3 from a game; a chosen line is 3; the Courses module says what\'s due', async ({ page }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), { ...SET(), ...DUE });
  await page.goto('./');
  await waitState(page, 'player');
  const t = counter(page);
  await t('#btn-options'); await t('#opt-home');
  await expect(page.locator('#next-course')).toHaveAttribute('aria-label', 'Drill Italian Game. White · 1 line due.');
  await t('#next-course');
  await onBoard(page); await expect(page.locator('#opp-rating')).toHaveText('Drill');
  expect(await page.evaluate(() => window.__nc.course())).toMatchObject({ course: 'italian', line: 'giuoco', kind: 'drill' });
  expect(t.n).toBe(3);
  // The Courses module: what's due, the course rows, the same start.
  await homeQuietly(page);
  await page.click('#continue-game'); await onBoard(page); // the drill stays saved; the game goes back on the board
  await homeQuietly(page);
  await page.click('#tab-courses');
  await expect(page.locator('#course-status')).toHaveText('1 line due across all courses.');
  await expect(page.locator('[data-course="italian"] .rung-next')).toHaveText('1 due');
  // A chosen line: Courses, the course, the line.
  await page.click('#tab-home');
  t.from();
  await t('#tab-courses'); await t('[data-course="caro"]');
  await expect(page.locator('#courses-title')).toHaveText('Caro-Kann Defence');
  await expect(page.locator('#courses [data-back]')).toHaveAttribute('aria-label', 'Back to courses');
  await t('#courses [data-line="advance"]');
  await onBoard(page); await expect(page.locator('#opp-name')).toHaveText('Caro-Kann Defence');
  expect(t.n).toBe(3);
});

test('Courses at launch, nothing in progress: the next step is Home\'s Courses row, 1 tap', async ({ page }) => {
  await seed(page, null, { ...SET(), ...DUE });
  await page.goto('./');
  await onHub(page);
  const t = counter(page);
  await t('#next-course');
  await onBoard(page); await expect(page.locator('#opp-rating')).toHaveText('Drill');
  expect(await page.evaluate(() => window.__nc.course())).toMatchObject({ course: 'italian', line: 'giuoco', kind: 'drill' });
  expect(t.n).toBe(1);
});

test('Start from a position: 2 taps and the paste in Computer and Two players (3 from Home); not offered elsewhere', async ({ page }) => {
  await seed(page, null, SET());
  await page.goto('./');
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
  const t = counter(page);
  for (const tab of ['solo', 'duo']) {
    await onHub(page);
    t.from();
    await t(`#tab-${tab}`); await t('#go-import');
    await page.fill('#import-text', fen);
    await t('#import-play');
    await onBoard(page);
    expect(t.n, tab).toBe(3);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.fen)).toBe(fen);
    await homeQuietly(page);
  }
  for (const tab of ['home', 'story', 'puzzle', 'courses']) { await page.click(`#tab-${tab}`); await expect(page.locator('#go-import')).toBeHidden(); }
});
