// Home's reading order, saved activity landmarks, progress and reflow.
// nav.spec walks each route and counts the taps. design-review.spec covers zero moves.
import { test, expect } from '@playwright/test';
import { seed, savedGame, duoGame, waitState, reachable, noClipping } from './helpers.js';
import { COURSES, readLine } from '../../src/course.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, data });
const settings = { 'neutrochess:v1:settings': env({ sound: false }) };
const url = './?debugsafe=59,34';
test.use({ viewport: { width: 393, height: 852 } });

// Every table in order, named by what it shows first, wholly on the first screen (or, for `below`, by scrolling).
async function checkTables(page, ids, below = []) {
  const tiles = page.locator('.tables button:visible');
  await expect(tiles).toHaveCount(ids.length);
  expect(await tiles.evaluateAll(nodes => nodes.map(n => n.id))).toEqual(ids);
  for (const tile of await tiles.all()) {
    const title = await tile.locator('.rc-title, #play-label').textContent();
    expect((await tile.getAttribute('aria-label')).startsWith(title), title).toBe(true);
    if (below.includes(await tile.getAttribute('id'))) await page.locator('#home .screen-scroll').evaluate(e => { e.scrollTop = e.scrollHeight; });
    const box = await tile.boundingBox();
    if (!below.includes(await tile.getAttribute('id'))) expect(box.y).toBeGreaterThanOrEqual(59);
    expect(box.y + box.height).toBeLessThanOrEqual((await page.locator('.tabbar').boundingBox()).y);
  }
  await page.locator('#home .screen-scroll').evaluate(e => { e.scrollTop = 0; });
  await noClipping(page, '#home');
  await reachable(page, '#home');
}

test('a first launch shows everything there is to start without a scroll', async ({ page }) => {
  await seed(page, null, settings);
  await page.goto(url);
  // The runner's DejaVu sets text about 15 % wider than the phone's font and breaks 'Brand new to chess. You’re White.' in two.
  await page.addStyleTag({ content: '#home-feature, .rail { font-size: .87em }' });
  await expect(page.locator('#next-puzzle .thumb i')).toHaveCount(64);
  await checkTables(page, ['play', 'next-story', 'next-puzzle', 'next-course']);
});

test('Home opens on your board, full width, with the other three under it, and the daily can be retried in place', async ({ page }) => {
  await seed(page, null, settings);
  await page.route('**/puzzles.txt', r => r.abort());
  await page.goto(url);
  await page.tap('#next-puzzle');
  await expect(page.locator('#next-puzzle')).toContainText('Tap to try again');
  await checkTables(page, ['play', 'next-story', 'next-puzzle', 'next-course'], ['next-puzzle']); // the message is longer than the name it replaces
  const rects = await page.locator('.tables button:visible').evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  expect(rects[0].width).toBe(393);
  for (const r of rects.slice(1)) { expect(r.top).toBe(rects[1].top); expect(r.top).toBeGreaterThanOrEqual(rects[0].bottom); expect(r.width).toBeGreaterThanOrEqual(78); }
  // The board stands where a game's does, so opening one moves nothing.
  const home = await page.locator('#home-feature .thumb:visible').boundingBox();
  await page.unroute('**/puzzles.txt');
  await page.tap('#next-puzzle');
  await waitState(page, 'player');
  await expect(page.locator('#opp-name')).toHaveText('Puzzle of the day');
  await expect(page.locator('#home')).toBeHidden();
  const board = await page.locator('#board').boundingBox();
  for (const k of ['x', 'y', 'width', 'height']) expect(home[k], k).toBeCloseTo(board[k], 0);
});

test('all four saves, a separate daily and review total, then two across at 28 px', async ({ page }) => {
  const it = COURSES.find(c => c.id === 'italian'), line = readLine(it, it.lines[0]);
  const due = { learnt: 1, box: 1, due: 1, done: 1, drills: 1, misses: 0, at: 1 };
  const game = savedGame({ moves: ['e2e4', 'e7e5'] });
  await seed(page, game, {
    ...settings,
    'neutrochess:v1:story-game': env(savedGame({ mode: 'story', moves: ['d2d4', 'g8f6'] }), 3),
    'neutrochess:v1:courses': env({ lines: { 'italian/giuoco': due } }),
    'neutrochess:v1:course': env(savedGame({ mode: 'course', fen: line.fen, moves: line.uci.slice(0, 2),
      cs: { course: it.id, line: it.lines[0].id, kind: 'drill', uci: line.uci, queue: [], help: 0, missed: false, done: false, fb: null } })),
    'neutrochess:v1:puzzle': env(savedGame({ mode: 'puzzle', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', moves: ['b8b6'],
      pz: { id: 'Pkr3J', line: ['b8b6','c1c8','f6d8','c8d8','a4e8','d8e8'], rating: 1418, themes: ['mate'], open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } })),
  });
  await page.goto(url);
  await waitState(page, 'player');
  const saves = () => page.evaluate(() => ({ ...localStorage }));
  const before = await saves();
  await page.tap('#btn-options');
  await page.tap('#opt-home');
  await expect(page.locator('#home')).toHaveCSS('transform', 'none');
  await expect(page.locator('#next-puzzle .thumb i')).toHaveCount(64);
  await checkTables(page, ['continue-game', 'continue-story', 'continue-puzzle', 'continue-course', 'next-puzzle', 'next-game'], ['next-game']);
  await expect(page.getByRole('region', { name: 'In progress' }).getByRole('button')).toHaveCount(3);
  await expect(page.locator('#reviews')).toHaveText('1 review due across courses');
  await page.locator('#stats').scrollIntoViewIfNeeded();
  const stats = await page.locator('#stats').boundingBox();
  expect(stats.y + stats.height).toBeLessThanOrEqual((await page.locator('.tabbar').boundingBox()).y);
  await page.addStyleTag({ content: 'html { font-size: 28px !important }' });
  await noClipping(page, '#home');
  const tiles = await page.locator('.rail button:visible').all();
  expect((await tiles[0].boundingBox()).y).toEqual((await tiles[1].boundingBox()).y);
  expect((await tiles[2].boundingBox()).y).toBeGreaterThan((await tiles[1].boundingBox()).y);
  for (const tile of tiles) {
    await tile.scrollIntoViewIfNeeded();
    const box = await tile.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(120);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await tile.evaluate(b => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)); })).toBe(true);
  }
  expect(await saves()).toEqual(before);
});

test('a two-player table resumes the position without replacing the game', async ({ page }) => {
  const match = duoGame({ players: { w: 'Maximiliana', b: 'Bartholomew' }, moves: ['e2e4'] });
  await seed(page, match, settings);
  await page.goto(url);
  await waitState(page, 'player');
  await page.tap('#btn-options');
  await page.tap('#opt-home');
  await expect(page.locator('#continue-game')).toHaveAccessibleName('Continue Maximiliana v Bartholomew. Move 1 · Bartholomew to move.');
  await noClipping(page, '#home');
  await page.tap('#continue-game');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data)).toMatchObject({ id: match.id, moves: match.moves });
});
