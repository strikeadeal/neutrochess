// The two rules of the look (DECISIONS.md#look) that no other spec covers: the board has one place, and the moves end on the last one.
import { test, expect } from '@playwright/test';
import { seed, savedGame, duoGame, tap, waitState } from './helpers.js';
import { COURSES, readLine } from '../../src/course.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, data }), K = 'neutrochess:v1:';
const it = COURSES.find((c) => c.id === 'italian'), line = readLine(it, it.lines[0]);
const MOVES = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8c5', 'c2c3', 'd7d6', 'e1g1', 'e8g8', 'f1e1', 'a7a6', 'c4b3', 'c5a7', 'h2h3', 'h7h6', 'b1d2', 'f8e8', 'd2f1', 'c8e6', 'b3c2', 'd6d5'];
const game = (x) => savedGame({ moves: MOVES.slice(0, 6), ...x });
const MODES = {
  'a casual game': [game({ feedback: false })],
  'move feedback and the evaluation bar': [game({ feedback: true, evalBar: true })],
  'two players': [duoGame({ moves: MOVES.slice(0, 6) }), 2],
  Story: [null, 1, { [`${K}story-game`]: env(savedGame({ mode: 'story', opp: 'pip', feedback: false, moves: MOVES.slice(0, 6) }), 3) }],
  Bea: [null, 1, { [`${K}coach-game`]: env(savedGame({ mode: 'coach', opp: 'bea', plays: 'marco', feedback: true, hi: 'Hello.', said: {}, slips: [], stop: null, moves: MOVES.slice(0, 6) }), 8) }],
  'a puzzle': [null, 1, { [`${K}puzzle`]: env(savedGame({ mode: 'puzzle', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', moves: ['b8b6'],
    pz: { id: 'Pkr3J', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 1218, themes: ['backRankMate', 'mate', 'mateIn3'], open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } })) }],
  'a lesson': [null, 1, { [`${K}course`]: env(savedGame({ mode: 'course', fen: line.fen, moves: line.uci.slice(0, 2),
    cs: { course: it.id, line: it.lines[0].id, kind: 'learn', uci: line.uci, queue: [], help: 0, missed: false, done: false, fb: null } })) }],
};
const place = async (page) => { const b = await page.locator('#board').boundingBox(); return [b.x, b.y, b.width, b.height].map(Math.round); };

for (const px of [17, 28]) test(`the board has one place, whatever the mode, and through a result and a flip, at ${px} px`, async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.addInitScript((v) => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('font-size', `${v}px`, 'important')), px);
  for (const [name, [solo, schema = 1, more = {}]] of Object.entries(MODES)) {
    await page.goto('about:blank');
    await page.goto('./puzzles.txt'); // the app's origin without the app, which would save over what is seeded
    await page.evaluate(([g, extra, k]) => { localStorage.clear(); for (const [a, b] of Object.entries(extra)) localStorage.setItem(a, b); if (g) localStorage.setItem(`${k}game`, g); },
      [solo && env(solo, schema), { [`${K}settings`]: env({ sound: false }), ...more }, K]);
    await page.goto('./?debugsafe=59,34');
    if (!solo) await page.locator('#resume button:visible').click(); // the app opens on Home when no game is going
    await waitState(page, 'player');
    await expect(page.locator('#home')).toBeHidden();
    expect(await place(page), name).toEqual([0, 143, 393, 393]);
    if (name !== 'a casual game') continue;
    await page.click('#btn-options'); await page.click('#opt-flip');
    await expect.poll(() => place(page)).toEqual([0, 143, 393, 393]);
    await page.click('.actions button >> nth=1'); await page.locator('.sheet.open').getByRole('button', { name: 'Resign' }).click();
    await expect(page.locator('#sheet-over')).toHaveClass(/open/);
    expect(await place(page)).toEqual([0, 143, 393, 393]);
    const sheet = await page.locator('#sheet-over').boundingBox();
    if (px === 17) expect(Math.round(sheet.y)).toBeGreaterThanOrEqual(536); // the result opens under the final position
  }
});

for (const [w, h, safe] of [[393, 852, '59,34'], [375, 667, '20,0']]) for (const px of [17, 28]) {
  test(`the moves end on the last one, whole, at ${w}x${h} and ${px} px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, savedGame({ moves: MOVES, feedback: false }), { [`${K}settings`]: env({ sound: false }) });
    await page.addInitScript((v) => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('font-size', `${v}px`, 'important')), px);
    await page.goto(`./?debugsafe=${safe}`);
    await waitState(page, 'player');
    const seen = () => page.evaluate(() => { const l = document.getElementById('moves').getBoundingClientRect(), m = [...document.querySelectorAll('#moves .san')].at(-1).getBoundingClientRect();
      return m.left >= l.left - 1 && m.right <= l.right + 1 && m.top >= l.top - 1 && m.bottom <= l.bottom + 1; });
    await expect.poll(seen).toBe(true);
    await tap(page, 'a2'); await tap(page, 'a3'); // yours, then the reply
    await expect(page.locator('#moves .san')).toHaveCount(26);
    await waitState(page, 'player');
    await expect.poll(seen).toBe(true);
  });
}

// A scroll position rounds to whole pixels: the last move was half a pixel past the edge, so it was hidden as if cut.
test('a lesson lists the move you just played, right or wrong', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  const { uci } = line;
  await seed(page, null, { [`${K}settings`]: env({ sound: false }), [`${K}course`]: env(savedGame({ mode: 'course', fen: line.fen, moves: [],
    cs: { course: it.id, line: it.lines[0].id, kind: 'drill', uci, queue: [], help: 0, missed: false, done: false, fb: null } })) });
  await page.goto('./?debugsafe=59,34');
  await page.locator('#resume button:visible').click();
  const last = () => page.evaluate(() => { const e = [...document.querySelectorAll('#moves .san')].at(-1); return e && `${e.dataset.ply}${e.classList.contains('cut') ? ' hidden' : ''}`; });
  for (let i = 0; i < uci.length; i += 2) {
    await waitState(page, 'player');
    if (i) await expect.poll(last).toBe(`${i}`);
    if (i === 8) { await tap(page, 'd2'); await tap(page, 'd3'); await expect.poll(last, { intervals: [20] }).toBe('9'); await expect(page.locator('#moves .san')).toHaveCount(8); }
    await tap(page, uci[i].slice(0, 2)); await tap(page, uci[i].slice(2, 4));
  }
});
