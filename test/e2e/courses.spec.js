// Courses (DECISIONS §32): from Home, open a course, learn a line, drill it, get a mistake corrected, finish, and see the
// progress; leave at any point and come back to exactly where you were; and nothing else's saves change.
import { test, expect } from '@playwright/test';
import { seed, savedGame, tap, waitState, reachable, noClipping } from './helpers.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const KEYS = ['game', 'puzzle', 'puzzles', 'story', 'story-game', 'records', 'duo-records'].map((k) => `neutrochess:v1:${k}`);
// Everything a course must leave alone: a game in progress, a puzzle, puzzle progress, Story, records.
const OTHERS = {
  'neutrochess:v1:game': env(savedGame({ id: 'g-keep', opp: 'tomasz', moves: ['d2d4', 'd7d5'] })),
  'neutrochess:v1:puzzles': env({ att: { p1: [1, 1, 1500] }, daily: {} }),
  'neutrochess:v1:story': env({ beaten: { pip: { at: 1, gid: 'g1' } }, seen: { prologue: 1 }, last: 'w' }),
  'neutrochess:v1:records': env({ games: { r1: { opp: 'pip', res: 'win', color: 'w', plies: 40, at: 1 } } }),
};
const settings = (data) => ({ 'neutrochess:v1:settings': env({ sound: false, ...data }) });
const raw = (page) => page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), KEYS);
const cs = (page) => page.evaluate(() => window.__nc.course());
const progress = (page) => page.evaluate(() => window.__nc.courses());

// Your move from the line, played on the board (tap the piece, tap the square: the VoiceOver path too).
async function playRight(page) {
  await page.waitForFunction(() => ['player', 'over'].includes(document.body.dataset.state));
  const c = await cs(page);
  if (c.done) return false;
  const u = c.uci[c.moves.length];
  await tap(page, u.slice(0, 2)); await tap(page, u.slice(2, 4));
  return true;
}
async function playLine(page) { while (await playRight(page)); await expect.poll(async () => (await cs(page)).done).toBe(true); }

test('open a course, learn a line, drill it, get corrected, finish, and see the progress; nothing else is touched', async ({ page }) => {
  await seed(page, null, { ...OTHERS, ...settings({ mode: 'puzzle' }) });
  await page.goto('./');
  const before = await raw(page);
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true'); // launch opens Home (§37)
  await page.click('#tab-courses'); // Courses is its own module (§34, §37)
  await expect(page.locator('#course-status')).toHaveText('8 courses. Learn openings or practise planning.');
  await expect(page.locator('#course-list .rung-name')).toHaveText(['Italian Game', 'London System', 'Scotch Gambit', 'Caro-Kann Defence', 'Nimzo-Indian Defence', 'King’s Indian Defence', 'Sicilian Defence']);
  await page.click('[data-course="italian"]');
  await expect(page.locator('#courses')).toHaveClass(/open/);
  await expect(page.locator('#courses-title')).toHaveText('Italian Game');
  await expect(page.locator('#courses-play-label')).toHaveText('Learn Italian Game'); // the course first (18 December review QW3)
  await expect(page.locator('#courses-play-sub')).toHaveText('Giuoco Piano: c3 and d4 · White · line 1 of 8');

  // Learn: the move is drawn and explained before you play it; a different move is taken back, with no penalty.
  await page.click('#courses-play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#opp-name')).toHaveText('Italian Game');
  await expect(page.locator('#opp-rating')).toHaveText('Learn');
  await expect(page.locator('#course-note')).toContainText('e4 Take the centre');
  expect((await cs(page)).hint).toMatchObject({ from: 20, to: 52 }); // e2-e4, the arrow
  await tap(page, 'd2'); await tap(page, 'd4');
  await expect(page.locator('#feedback')).toContainText('Different line');
  await expect(page.locator('#course-note')).toHaveText('d4 is a different line. In this line, play e4.');
  await expect.poll(async () => (await cs(page)).moves.length).toBe(0); // taken back by itself
  expect(await progress(page)).toEqual({}); // nothing recorded for a wrong move while learning
  await playRight(page); // e4
  await expect(page.locator('#announcer')).toContainText('Black played pawn to e5.'); // the opponent's reply, from the line
  await expect(page.locator('#announcer')).toContainText('Play knight to f3.');
  await playLine(page);
  await expect(page.locator('#course-note')).toContainText('Remember');
  await expect(page.locator('#status')).toHaveText('Next: drill it');
  expect((await progress(page)).lines['italian/giuoco']).toMatchObject({ box: 0, done: 0 }); // played through: due for its first drill

  // Drill: from memory. A mistake lights the piece, a second draws the move; it's recorded at once.
  await page.click('#btn-next');
  await expect(page.locator('#opp-rating')).toHaveText('Drill');
  await expect(page.locator('#course-note')).toHaveText('Your move: play the line from memory.');
  expect((await cs(page)).hint).toBeNull();
  await playRight(page); await playRight(page);
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  await tap(page, 'f1'); await tap(page, 'b5'); // the Spanish bishop, not this line's
  await expect(page.locator('#feedback')).toContainText('Not the line');
  await expect(page.locator('#status')).toHaveText('Try again');
  await expect.poll(async () => (await progress(page)).lines['italian/giuoco'].misses).toBe(1);
  await expect.poll(async () => (await cs(page)).hint).toMatchObject({ from: 5, to: -1 }); // back, and the bishop is lit
  await expect(page.locator('#course-note')).toHaveText('The piece to move is lit.');
  await tap(page, 'f1'); await tap(page, 'e2');
  await expect.poll(async () => (await cs(page)).hint).toMatchObject({ from: 5, to: 50 }); // then the move itself, with why
  await expect(page.locator('#course-note')).toHaveText('Bc4 The Italian bishop, aiming at f7.');
  expect((await progress(page)).lines['italian/giuoco'].misses).toBe(1); // one miss per drill
  await playLine(page);
  await expect(page.locator('#feedback')).toContainText('Missed');
  await expect(page.locator('#status')).toHaveText('1 more to drill'); // a missed line comes back at the end of the drill

  // Next: the same line again, now clean. Then the course, with the line learnt.
  await page.click('#btn-next');
  expect((await cs(page))).toMatchObject({ kind: 'drill', line: 'giuoco', missed: false, queue: [] });
  await playLine(page);
  await expect(page.locator('#feedback')).toContainText('Clean');
  expect((await progress(page)).lines['italian/giuoco']).toMatchObject({ box: 1, drills: 2, misses: 1 });
  await expect(page.locator('#btn-next')).toHaveAttribute('aria-label', 'Back to the course');
  await page.click('#btn-next');
  await expect(page.locator('#courses')).toHaveClass(/open/);
  await expect(page.locator('#courses-body .ladder-status')).toHaveText('1 of 8 lines learnt.');
  await expect(page.locator('#courses-body [data-line="giuoco"] small')).toHaveText('White · Learnt · next drill tomorrow');
  await expect(page.locator('#courses-play-sub')).toHaveText(/^Black plays …d6 first · /); // the course first (18 December review QW3)
  await expect(page.locator('#courses [data-back]')).toHaveAttribute('aria-label', 'Back to game');
  await page.click('#courses [data-back]'); // to the game screen it was opened over
  await expect(page.locator('#courses')).not.toHaveClass(/open/);
  await page.click('#btn-options'); await page.click('#opt-home'); // Home (§37), with the finished line in Continue
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#continue-course .rc-kick')).toHaveText(/^Last (learn|drill) · Italian Game$/);
  await page.click('#tab-courses');
  await expect(page.locator('[data-course="italian"] .cr-prog')).toHaveText('1 of 8 lines learnt');

  // Games, puzzles, Story and records: byte for byte as they were.
  expect(await raw(page)).toEqual(before);
});

// The two courses added after the first four (§35): a line of each learnt on the board to its summary, White's and Black's.
test('the Scotch Gambit and the King\'s Indian: a line of each learnt on the board, to its summary', async ({ page }) => {
  await seed(page, null, settings({ mode: 'puzzle' }));
  await page.goto('./');
  await page.click('#tab-courses');
  await page.click('[data-course="scotch"]');
  await expect(page.locator('#courses-title')).toHaveText('Scotch Gambit');
  await expect(page.locator('#courses-body .line-item')).toHaveCount(8);
  await page.click('#courses [data-line="dxc3"]'); // the f7 trick: a sacrifice, two checks, and the bishop won back
  await expect(page.locator('#opp-name')).toHaveText('Scotch Gambit');
  expect((await cs(page)).flipped).toBe(false); // White at the bottom
  await playLine(page);
  await expect(page.locator('#course-note')).toContainText('Remember Against 5…dxc3');
  expect((await progress(page)).lines['scotch/dxc3']).toMatchObject({ box: 0, done: 0 });

  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-courses');
  await page.click('[data-course="kid"]');
  await expect(page.locator('#courses-title')).toHaveText('King’s Indian Defence');
  await expect(page.locator('#courses-body .line-item')).toHaveCount(8);
  await page.click('#courses [data-line="four-pawns"]');
  await expect(page.locator('#opp-name')).toHaveText('King’s Indian Defence');
  await expect.poll(async () => (await cs(page)).moves.length).toBe(1); // as Black: White's 1.d4 plays itself
  expect((await cs(page)).flipped).toBe(true);
  await playLine(page);
  await expect(page.locator('#course-note')).toContainText('Remember Against the Four Pawns');
  expect((await progress(page)).lines['kid/four-pawns']).toMatchObject({ box: 0, done: 0 });
});

// Lines added to the courses (§36), over progress the release before wrote: a finished Italian (its first three lines),
// another course's line learnt, and a Caro-Kann drill in progress with a line still to come. Nothing is rewritten at
// launch, the drill resumes exactly, the finished course keeps its check and shows its new lines, and finishing the
// drill changes that line's entry only.
test('existing progress is kept: a finished course shows its new lines, and a drill in progress resumes', async ({ page }) => {
  const DAY = 864e5, now = Date.now(), ADV = ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5', 'c8f5', 'g1f3', 'e7e6', 'f1e2', 'c6c5', 'e1g1', 'b8c6', 'c2c3', 'c5d4', 'c3d4', 'g8e7'];
  const line = (box, days) => ({ learnt: now - 20 * DAY, box, due: now + days * DAY, done: now - 19 * DAY, drills: box, misses: 0, at: now - DAY });
  const PROGRESS = env({ lines: { 'italian/giuoco': line(3, 6), 'italian/d6': line(2, 2), 'italian/two-knights': line(2, 3), 'caro/advance': { ...line(1, -1), drills: 2, misses: 1 }, 'kid/classical': line(1, 1) } });
  const DRILL = env({ id: 'cs-old', mode: 'course', color: 'b', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ADV.slice(0, 5), result: null, hints: 0, undos: 0, startedAt: now - 60000, endedAt: null,
    cs: { course: 'caro', line: 'advance', kind: 'drill', uci: ADV, queue: ['classical'], help: 0, missed: false, done: false, fb: null } });
  await seed(page, null, { ...settings({ mode: 'course', course: 'caro' }), 'neutrochess:v1:courses': PROGRESS, 'neutrochess:v1:course': DRILL });
  await page.goto('./');

  // The drill comes back where it was, and launching wrote nothing.
  await expect.poll(async () => (await cs(page))?.moves.length).toBe(5);
  expect(await cs(page)).toMatchObject({ course: 'caro', line: 'advance', kind: 'drill', uci: ADV, queue: ['classical'], help: 0, missed: false, done: false });
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:courses'))).toBe(PROGRESS);
  await playLine(page);
  await expect(page.locator('#feedback')).toContainText('Clean');
  const after = await progress(page), before = JSON.parse(PROGRESS).data.lines;
  expect(after.lines['caro/advance']).toMatchObject({ box: 2, drills: 3, misses: 1 });
  for (const k of Object.keys(before).filter((x) => x !== 'caro/advance')) expect(after.lines[k], k).toEqual(before[k]);
  expect(Object.keys(after.lines).sort()).toEqual(Object.keys(before).sort());
  await expect(page.locator('#btn-next')).toHaveAttribute('aria-label', 'Next line'); // the drill's queue is kept: Classical next
  await page.click('#btn-next');
  expect(await cs(page)).toMatchObject({ course: 'caro', line: 'classical', kind: 'drill', queue: [] });

  // Home: the Italian, finished before, keeps its check and shows its five new lines; the Caro-Kann is in progress.
  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-courses');
  const it = page.locator('[data-course="italian"]');
  await expect(it).toHaveClass(/climbed/);
  await expect(it.locator('.rung-won')).toHaveCount(1);
  await expect(it.locator('.cr-prog')).toHaveText('Original lines learnt · 5 new'); // rank 9: learnt, with the new lines counted
  await expect(page.locator('[data-course="caro"] .cr-prog')).toHaveText('1 of 8 lines learnt');
  await expect(page.locator('[data-course="kid"] .cr-prog')).toHaveText('1 of 8 lines learnt');
  await it.click();
  await expect(page.locator('#courses-body .ladder-status')).toHaveText('3 of 8 lines learnt. 5 new lines to learn.');
  await expect(page.locator('#courses-body .rung-name')).toHaveText(['Giuoco Piano: c3 and d4', 'Black plays …d6 first', 'Two Knights: 4.d3', 'Petrov: 2…Nf6', 'Giuoco Piano: 10…Na5', 'Two Knights: 6…Bb6', 'Giuoco Piano', 'Two Knights']);
  await expect(page.locator('#courses-body [data-line="giuoco"] small')).toHaveText('White · Learnt · next drill in 6 days');
  await expect(page.locator('#courses-body [data-line="d6"] small')).toHaveText('White · Learnt · next drill in 2 days');
  await expect(page.locator('#courses-body [data-line="petrov"] small')).toHaveText('White · New · 8 moves to learn');
  await expect(page.locator('#courses-body .rung-no')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8']); // the first lines keep their numbers
  await expect(page.locator('#courses-play-label')).toHaveText('Learn Italian Game'); // the course first (18 December review QW3)
  await expect(page.locator('#courses-play-sub')).toHaveText('Petrov: 2…Nf6 · White · line 4 of 8');
  await page.click('#courses-play'); // and a new line learns like any other
  await expect(page.locator('#opp-rating')).toHaveText('Learn');
  await playLine(page);
  await expect(page.locator('#course-note')).toContainText('Remember Against 2…Nf6');
  expect((await progress(page)).lines['italian/petrov']).toMatchObject({ box: 0, done: 0 });
  for (const k of ['italian/giuoco', 'italian/d6', 'italian/two-knights']) expect((await progress(page)).lines[k], k).toEqual(before[k]);
});

test('leave partway, launch again: the line comes back exactly where it was', async ({ page }) => {
  await seed(page, null, { ...OTHERS, ...settings({ mode: 'puzzle' }) });
  await page.goto('./');
  await page.click('#tab-courses');
  await page.click('[data-course="caro"]');
  await page.click('#courses-play'); // Learn · Classical: Black, so White's first move plays itself, and Black is at the bottom
  await expect.poll(async () => (await cs(page)).moves.length).toBe(1);
  expect((await cs(page)).flipped).toBe(true);
  await playRight(page); // …c6
  await expect.poll(async () => (await cs(page)).moves.length).toBe(3);
  await page.reload(); // the app killed and launched again
  await expect.poll(async () => (await cs(page))?.moves.length).toBe(3);
  expect(await cs(page)).toMatchObject({ course: 'caro', line: 'classical', kind: 'learn', done: false });
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#course-note')).toContainText('d5');
  await playRight(page); // …d5, and play goes on from the line
  await expect.poll(async () => (await cs(page)).moves.length).toBe(5);

  // A drill with a wrong move still on the board when the app is killed: it's gone at launch, the miss is kept.
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('neutrochess:v1:course')); s.data.cs.kind = 'drill'; s.rev++; s.tab = 'edit'; localStorage.setItem('neutrochess:v1:course', JSON.stringify(s)); });
  await page.reload();
  await expect.poll(async () => (await cs(page))?.kind).toBe('drill');
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  await tap(page, 'g8'); await tap(page, 'f6'); // not the line's …dxe4
  await expect.poll(async () => (await cs(page)).moves.length).toBe(6);
  await page.reload(); // before it was taken back
  await expect.poll(async () => (await cs(page))?.moves.length).toBe(5);
  expect(await cs(page)).toMatchObject({ help: 1, missed: true });
  expect((await cs(page)).hint).toMatchObject({ to: -1 }); // the piece is still lit
  expect((await progress(page)).lines['caro/classical'].misses).toBe(1);

  // With no line in progress, launch opens Home (§37), and the course you had open is two taps away.
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('neutrochess:v1:course')); s.data.cs.done = true; s.rev++; s.tab = 'edit'; localStorage.setItem('neutrochess:v1:course', JSON.stringify(s)); });
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#courses')).not.toHaveClass(/open/);
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#next-course')).toHaveAttribute('aria-label', 'Drill Caro-Kann Defence. Black · 1 line due.'); // played through: due for its first drill
  await page.click('#tab-courses');
  await expect(page.locator('[data-course="caro"] .cr-prog')).toHaveText('0 of 8 lines learnt');
  await expect(page.locator('[data-course="caro"] .rung-next')).toHaveText('1 due');
  await page.click('#tab-home');
  await expect(page.locator('#continue-game')).toBeVisible(); // the game in progress is still there
  await page.click('#continue-game');
  await expect(page.locator('#opp-name')).toHaveText('Tomasz');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:game'))).data.moves).toEqual(['d2d4', 'd7d5']);
});

test('Home shows the line in progress, and Continue goes back to it', async ({ page }) => {
  await seed(page, null, settings({ mode: 'puzzle' }));
  await page.goto('./');
  await page.click('#tab-courses');
  await page.click('[data-course="london"]');
  await page.click('#courses-play');
  await playRight(page); await expect.poll(async () => (await cs(page)).moves.length).toBe(2);
  await page.click('#btn-options'); await page.click('#opt-home');
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#next-course')).toBeHidden(); // the line is in Continue, not Up next
  await expect(page.locator('#continue-course .rc-kick')).toHaveText('Learn · London System');
  await expect(page.locator('#continue-course .rc-title')).toHaveText('Against …d5 and …e6');
  await expect(page.locator('#continue-course .rc-meta')).toHaveText('White · Move 2 of 8');
  await page.click('#continue-course');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  expect(await cs(page)).toMatchObject({ course: 'london', moves: ['d2d4', 'd7d5'] });
});

test('every note fits its box (iPhone 14 Pro and iPhone SE), and the board never moves as the notes change', async ({ browser }) => {
  for (const [w, h, safe] of [[393, 852, '59,34'], [375, 667, '20,0']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), page = await ctx.newPage();
    await seed(page, null, { ...settings({ mode: 'puzzle' }), 'neutrochess:v1:courses': env({ lines: { 'italian/giuoco': { learnt: 1, box: 2, due: 9e12, done: 2, drills: 2, misses: 0, at: 2 }, 'italian/d6': { learnt: 1, box: 0, due: 1, done: 0, drills: 0, misses: 0, at: 1 } } }) });
    await page.goto(`./?debugsafe=${safe}`);
    await page.click('#tab-courses'); await page.click('[data-course="italian"]');
    await page.click('#courses [data-line="two-knights"]'); // new: Learn
    await expect(page.locator('#course-note')).toHaveText('Play e4.'); // this line's first note is on 3…Nf6
    await expect(page.locator('#feedback')).toContainText('Learn · Two Knights: 4.d3');
    expect(await page.evaluate(() => window.__nc.noteOverflow()), `${w}x${h}`).toEqual([]);
    const board = await page.locator('#board').boundingBox();
    if (w === 393) expect(board.width).toBeGreaterThan(392); // the full width on the iPhone 14 Pro
    await playRight(page); await expect.poll(async () => (await cs(page)).moves.length).toBe(2);
    expect(await page.locator('#board').boundingBox()).toEqual(board);
    await ctx.close();
  }
});

// The Courses module and the Courses screen at both sizes, at the default text size and at iOS's first accessibility size (AX1, as home.spec.js).
for (const [name, w, h] of [['SE', 375, 667], ['393x852', 393, 852]]) for (const big of [false, true]) {
  test(`Courses lays out (${name}${big ? ', large text' : ''}): no clipping, controls at least 44 px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, null, { ...settings({ mode: 'puzzle' }), 'neutrochess:v1:courses': env({ lines: { 'italian/giuoco': { learnt: 1, box: 2, due: 9e12, done: 2, drills: 2, misses: 0, at: 2 }, 'italian/d6': { learnt: 1, box: 0, due: 1, done: 0, drills: 0, misses: 0, at: 1 } } }) });
    if (big) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
    await page.goto('./');
    await page.click('#tab-courses');
    await expect(page.locator('#course-status')).toHaveText('1 line due across all courses.');
    const check = async (id) => {
      const sc = page.locator(`#${id} .screen-scroll`);
      for (const where of [0, 1e5]) { await sc.evaluate((e, y) => { e.scrollTop = y; }, where); await noClipping(page, `#${id}`); await reachable(page, `#${id}`); }
    };
    await expect(page.locator('#course-list .course-row')).toHaveCount(7);
    await expect(page.locator('#play-label')).toHaveText('Drill 1 Italian Game line'); // the most overdue course's, named
    await expect(page.locator('#play-sub')).toHaveText('White · most overdue first');
    await check('home');
    await page.click('[data-course="italian"]');
    await expect(page.locator('#courses')).toHaveCSS('transform', 'none');
    await expect(page.locator('#courses-body .relearn')).toHaveCount(2); // a line learnt, and one played through
    await expect(page.locator('#courses-body [data-line="d6"] small')).toHaveText('White · Played through · drill it to learn it');
    await check('courses');
  });
}

test('Play here from the end of a line: a game against Home\'s opponent, not recorded; it asks before replacing a game', async ({ page }) => {
  await seed(page, savedGame({ opp: 'aiko', moves: ['e2e4', 'c7c5'] }), settings({ mode: 'course', opp: 'rosa' }));
  await page.goto('./');
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true'); // no line in progress: Home, over the game
  await page.click('#tab-courses');
  await page.click('[data-course="nimzo"]');
  await page.click('#courses [data-line="qgd"]');
  await playLine(page);
  await expect(page.locator('#btn-hint')).toBeHidden();
  await page.click('#btn-here');
  await expect(page.locator('#sheet-abandon')).toHaveClass(/open/); // the game against Aiko is in progress
  await page.click('#abandon-confirm');
  await expect(page.locator('#opp-name')).toHaveText('Rosa');
  const g = JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:game'))).data;
  expect(g).toMatchObject({ color: 'b', from: { by: 'course', ply: 14 } });
  expect(g.moves).toHaveLength(14);
  await waitState(page, ['player', 'waiting', 'thinking']);
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await expect(page.locator('#over-stats')).toContainText('From a set position, not recorded');
});

test('Finding 4: the game report names the line you played, not the course as your opening', async ({ page }) => {
  // Seeded (the moves of a game played against Margit in this review, then resigned): a Queen's Gambit Declined that
  // never had …Bb4. The review's course link matches the Nimzo-Indian course's "3.Nf3: a Queen's Gambit Declined" line.
  const moves = 'd2d4 d7d5 g1f3 g8f6 c2c4 e7e6 b1c3 f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 b8d7'.split(' ');
  await seed(page, savedGame({ opp: 'margit', color: 'b', chose: 'b', moves, result: { result: '1-0', reason: 'resign' }, endedAt: Date.now() }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#show-result');
  await page.click('#over-review');
  await expect(page.locator('#report-course')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#report-course-name')).toHaveText('3.Nf3: a Queen’s Gambit Declined');
  await expect(page.locator('#report-course-sub')).toHaveText('Open the Nimzo-Indian Defence course');
  await expect(page.locator('#report-course')).toHaveAccessibleName('Course line: 3.Nf3: a Queen’s Gambit Declined. Open the Nimzo-Indian Defence course.');
  await page.evaluate(() => { document.documentElement.style.fontSize = '28px'; });
  await page.locator('#report-course').scrollIntoViewIfNeeded();
  await noClipping(page, '#sheet-report');
  await page.tap('#report-course');
  await expect(page.locator('#courses-title')).toHaveText('Nimzo-Indian Defence');
  // Rank 9 (W102): the matched line is marked for this visit; the button and the order stay the course's own.
  const qgd = page.locator('#courses-body [data-line]', { hasText: '3.Nf3: a Queen’s Gambit Declined' });
  await expect(page.locator('#courses-body .cr-mark')).toHaveCount(1);
  await expect(qgd.locator('.cr-mark')).toHaveText('From your game');
  await expect(qgd).toHaveAccessibleName(/^From your game\. 3\.Nf3: a Queen’s Gambit Declined\. /);
  await expect(page.locator('#courses-body .rung-name').first()).toHaveText('Rubinstein: 4.e3');
  await expect(page.locator('#courses-play-label')).toHaveText('Learn Nimzo-Indian Defence'); // the course first (18 December review QW3)
  await expect(page.locator('#courses-play-sub')).toHaveText(/^Rubinstein: 4\.e3 · /);
  await page.click('#courses [data-back]');
  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-courses');
  await page.click('[data-course="nimzo"]');
  await expect(page.locator('#courses-title')).toHaveText('Nimzo-Indian Defence');
  await expect(page.locator('#courses-body .cr-mark')).toHaveCount(0); // that visit only
});

test('the report names the matched Italian line and opens its course', async ({ page }) => {
  const moves = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8c5', 'e1g1', 'd7d6', 'c2c3', 'a7a6'];
  await seed(page, savedGame({ moves, color: 'w', result: { result: '1-0', reason: 'resign' }, endedAt: 1 }), settings({ mode: 'solo' }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#btn-options'); await page.click('#opt-report');
  await expect(page.locator('#report-course')).toBeVisible();
  await expect(page.locator('#report-course-name')).toHaveText('Two Knights: 4.d3');
  await expect(page.locator('#report-course-sub')).toHaveText('Open the Italian Game course');
  await page.click('#report-course');
  await expect(page.locator('#courses')).toHaveClass(/open/);
  await expect(page.locator('#courses-title')).toHaveText('Italian Game');
  await expect(page.locator('#courses [data-back]')).toHaveAttribute('aria-label', 'Back to game');
});

test('the report identifies the Black reply to the Italian', async ({ page }) => {
  await seed(page, savedGame({ color: 'b', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'],
    result: { result: '1-0', reason: 'resign' }, endedAt: 1 }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#btn-options');
  await page.click('#opt-report');
  await expect(page.locator('#report-course-sub')).toHaveText('Open the Italian Game course (for Black)');
  await expect(page.locator('#report-course')).toHaveAccessibleName(/Italian Game course \(for Black\)/);
});

test('a game that leaves the courses, or starts from a set position, gets no link', async ({ page }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5'], result: { result: '1-0', reason: 'resign' }, endedAt: 1 }), settings({ mode: 'solo' }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#btn-options'); await page.click('#opt-report');
  await expect(page.locator('#report-rows tr').first()).toBeVisible();
  await expect(page.locator('#report-course')).toBeHidden();
});

test('reduced motion, and the keys a line doesn\'t have: no Undo, Resign or engine; Options has no share or report', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, null, settings({ mode: 'puzzle' }));
  await page.goto('./');
  await page.click('#tab-courses'); await page.click('[data-course="italian"]'); await page.click('#courses-play');
  for (const id of ['btn-undo', 'btn-resign', 'btn-try']) await expect(page.locator(`#${id}`)).toBeHidden();
  for (const id of ['btn-options', 'btn-retry', 'btn-plan', 'btn-hint', 'btn-next']) await expect(page.locator(`#${id}`)).toBeVisible();
  await expect(page.locator('#btn-next')).toBeDisabled();
  await expect(page.locator('#squares .sq')).toHaveCount(64);
  await playRight(page);
  await expect.poll(async () => (await cs(page)).moves.length).toBe(2);
  await page.click('#btn-hint'); // in Learn: the move again, out loud
  await expect(page.locator('#announcer')).toHaveText(/^Hint: Play knight to f3\. Develop with a threat/);
  await page.click('#btn-retry');
  await expect.poll(async () => (await cs(page)).moves.length).toBe(0);
  await page.click('#btn-options');
  await expect(page.locator('#opt-share')).toBeDisabled();
  await expect(page.locator('#opt-report')).toBeDisabled();
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:game'))).toBeNull();
});

test('Middlegame Principles: learn both sides, resume offline, accept alternatives and play here', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await seed(page, null, settings({ mode: 'course', opp: 'rosa' }));
  await page.goto('./?debugsafe=59,34');
  await page.click('#tab-courses');
  await page.click('[data-course="plans"]');
  await expect(page.locator('#courses-title')).toHaveText('Middlegame Principles');
  await expect(page.locator('[data-line="mixed"]')).toBeDisabled();
  await page.click('[data-line="threats"]');
  await expect(page.locator('#course-note')).toContainText('d1');
  const board = await page.locator('#board').boundingBox();
  expect(board.width).toBeGreaterThan(392);
  await tap(page, 'g2'); await tap(page, 'g3');
  await page.click('#btn-next');
  expect((await cs(page)).flipped).toBe(true);
  await expect(page.locator('[data-option]')).toHaveCount(3);
  expect(await page.locator('#board').boundingBox()).toEqual(board);
  await page.click('[data-option="0"]');
  await page.click('#btn-next');
  await page.click('[data-option="0"]');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  // WebKit's offline emulation breaks reload itself (see offline.spec.js).
  if (browserName !== 'webkit') await page.context().setOffline(true);
  await page.reload();
  if (browserName === 'webkit') await page.context().setOffline(true);
  await expect(page.locator('#course-note')).toContainText('central queen');
  await tap(page, 'a1'); await tap(page, 'd1');
  await expect(page.locator('#course-note')).toContainText('a-rook');
  await page.click('#btn-next');
  await page.click('[data-option="0"]');
  await tap(page, 'd5'); await tap(page, 'd1');
  await expect(page.locator('#course-note')).toContainText('Remember this');
  expect((await progress(page)).lines['plans/threats'].done).toBeGreaterThan(0);
  await page.click('#btn-here');
  await expect(page.locator('#opp-name')).toHaveText('Rosa');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data);
  expect(saved).toMatchObject({ color: 'b', from: { by: 'course', ply: 1 } });
});

test('a hint and a miss survive a reload, then a clean review earns mastery', async ({ page }) => {
  await seed(page, null, settings({ mode: 'course' }));
  await page.goto('./');
  await page.click('#tab-courses');
  await page.click('[data-course="plans"]');
  await page.click('[data-line="threats"]');
  await tap(page, 'h2'); await tap(page, 'h3');
  await expect(page.locator('#course-note')).toContainText('controls h2');
  await tap(page, 'g1'); await tap(page, 'f1');
  await page.click('#btn-next');
  await page.click('[data-option="2"]');
  await page.click('#btn-hint');
  expect((await cs(page)).hint).toBeNull();
  await page.click('#btn-hint');
  expect((await cs(page)).hint.to).toBe(-1);
  await page.click('#btn-hint');
  expect((await cs(page)).hint.to).toBeGreaterThanOrEqual(0);
  await page.reload();
  expect((await cs(page)).plan.missed).toEqual([0, 1]);
  await page.click('[data-option="0"]');
  for (const u of ['f1d1', 'd5d1']) {
    await page.click('#btn-next');
    await page.click('[data-option="0"]');
    await tap(page, u.slice(0, 2)); await tap(page, u.slice(2));
  }
  await expect(page.locator('#course-note')).toContainText('Review due');
  await page.click('#btn-next');
  await page.click('#courses-play');
  expect((await cs(page)).plan.order).toEqual([0, 1]);
  for (const u of ['g2g3', 'g7g6']) {
    await page.click('[data-option="0"]');
    await tap(page, u.slice(0, 2)); await tap(page, u.slice(2));
    if (u === 'g2g3') await page.click('#btn-next');
  }
  await expect(page.locator('#course-note')).toContainText('Lesson mastered');
  expect((await progress(page)).lines['plans/threats'].box).toBe(1);
});

test('mixed challenge keeps its order and score and sends missed principles back for review', async ({ page }) => {
  const { mixed, principles } = await import('../../src/principles.js');
  const lines = Object.fromEntries(principles.map(l => ['plans/' + l.id, { learnt: 1, done: 2, due: 9e12, box: 1, drills: 1, misses: 0 }]));
  await seed(page, null, { ...settings({ mode: 'course' }), 'neutrochess:v1:courses': env({ lines }) });
  await page.goto('./');
  await page.click('#tab-courses');
  await page.click('[data-course="plans"]');
  await page.click('[data-line="mixed"]');
  const order = (await cs(page)).plan.order;
  await page.click('[data-option="1"]');
  await page.reload();
  expect((await cs(page)).plan.order).toEqual(order);
  for (const [i, n] of order.entries()) {
    if (i) await page.click('#btn-next');
    await expect(page.locator('#feedback')).toContainText('What’s the plan?');
    await page.click('[data-option="0"]');
    const u = Object.keys(mixed.boards[n].moves)[0];
    await tap(page, u.slice(0, 2)); await tap(page, u.slice(2));
  }
  await expect(page.locator('#course-note')).toContainText('5/6 · Challenge passed');
  await expect(page.locator('#course-note')).toContainText(principles[order[0]].name);
  const saved = (await progress(page)).lines;
  expect(saved['plans/mixed'].done).toBeGreaterThan(0);
  expect(saved['plans/' + principles[order[0]].id].box).toBe(0);
});

test('an old Middlegame Plans lesson can finish without awarding new credit', async ({ page }) => {
  const { legacyPlans, readLine } = await import('../../src/course.js');
  const { fen, uci } = readLine(legacyPlans, legacyPlans.lines[0]);
  const old = savedGame({ mode: 'course', fen, moves: uci.slice(0, -1),
    cs: { course: 'plans', line: 'rook', kind: 'learn', uci, queue: [], help: 0, missed: false, done: false } });
  await seed(page, null, { ...settings({ mode: 'course' }), 'neutrochess:v1:course': env(old) });
  await page.goto('./');
  await playLine(page);
  await page.click('#btn-next');
  await expect(page.locator('#courses-title')).toHaveText('Middlegame Principles');
  await expect(page.locator('#courses-body .ladder-status')).toContainText('0 of 7');
  expect((await progress(page)).lines['plans/rook'].learnt).toBeGreaterThan(0);
});

test('Middlegame layouts keep touch targets and a stable board with large text', async ({ page }) => {
  await seed(page, null, settings({ mode: 'course' }));
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./?debugsafe=20,0');
  await page.addStyleTag({ content: 'html { font-size: 28px !important }' });
  await page.click('#tab-courses');
  await page.click('[data-course="plans"]');
  await noClipping(page, '#courses');
  await page.click('[data-line="activity"]');
  const board = await page.locator('#board').boundingBox();
  await tap(page, 'c1'); await tap(page, 'a3');
  await page.click('#btn-next');
  await noClipping(page, '#course-note');
  for (const b of await page.locator('[data-option]').all()) {
    await b.scrollIntoViewIfNeeded();
    expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.locator('#board').boundingBox()).toEqual(board);
  await page.click('[data-option="0"]');
  await expect(page.locator('#course-note')).toContainText('b7');
});
