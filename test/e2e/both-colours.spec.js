import { test, expect } from '@playwright/test';
import { seed, savedGame, tap, waitState } from './helpers.js';
import { COURSES, courseById, readLine } from '../../src/course.js';

const env = data => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
const settings = { 'neutrochess:v1:settings': env({ sound: false, course: 'kid' }) };
const state = page => page.evaluate(() => window.__nc.course());
const kid = courseById('kid');

async function play(page, c, l, kind, advance = false) {
  const black = (l.side ?? c.side) === 'b', colour = black ? 'Black' : 'White';
  const { uci } = readLine(c, l);
  await expect(page.locator('#me-name')).toHaveText('You · ' + colour);
  for (let i = Number(black); i < uci.length; i += 2) {
    await waitState(page, 'player');
    const s = await state(page);
    expect(s).toMatchObject({ line: l.id, kind, flipped: black, moves: uci.slice(0, i), help: 0 });
    if (kind === 'drill') expect(s.note).toBe('Your move: play the line from memory.');
    await tap(page, uci[i].slice(0, 2));
    await tap(page, uci[i].slice(2));
    if (advance) await page.clock.fastForward(1000);
  }
  await expect.poll(async () => (await state(page)).done).toBe(true);
  expect((await state(page)).moves).toEqual(uci);
}

for (const c of COURSES.filter(c => c.kind === 'opening')) for (const l of c.lines.filter(l => l.side)) {
  test(`${c.id}/${l.id} learns and drills as ${l.side === 'w' ? 'White' : 'Black'}`, async ({ page }) => {
    // Advance the scripted reply delay only in these content checks. Timing specs use real time.
    await page.clock.install();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seed(page, null, settings);
    await page.goto('./?debugsafe=59,34');
    await page.click('#tab-courses');
    await page.click(`[data-course="${c.id}"]`);
    const row = page.locator(`[data-line="${l.id}"]`);
    await expect(row).toHaveAccessibleName(new RegExp('Play as ' + (l.side === 'w' ? 'White' : 'Black')));
    await expect(page.locator(`#cs-${l.side} + ul [data-line="${l.id}"]`)).toHaveCount(1);
    await row.click();
    await play(page, c, l, 'learn', true);
    await page.click('#btn-next');
    await play(page, c, l, 'drill', true);
    const data = await page.evaluate(() => window.__nc.courses());
    expect(data.lines[c.id + '/' + l.id]).toMatchObject({ box: 1, drills: 1, misses: 0 });
  });
}

for (const id of ['scandi', 'gambit']) test(`${id} is finished from its own button: each line learnt then drilled, one colour after the other`, async ({ page }) => {
  const c = courseById(id);
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, null, settings);
  await page.goto('./?debugsafe=59,34');
  await page.click('#tab-courses');
  await page.click(`[data-course="${id}"]`);
  for (const l of c.lines) {
    await expect(page.locator('#courses-play-label')).toHaveText('Learn · ' + l.name);
    await page.click('#courses-play');
    await play(page, c, l, 'learn', true);
    await page.click('#btn-next');
    await play(page, c, l, 'drill', true);
    await page.click('#btn-next');
  }
  await expect(page.locator('#courses-body .ladder-status')).toContainText(/^Complete: all/);
  await page.click('#courses [data-back]');
  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-courses');
  await expect(page.locator(`[data-course="${id}"]`)).toHaveClass(/climbed/);
});

test('White game against the King’s Indian opens the matching White line', async ({ page }) => {
  const moves = readLine(kid, kid.lines[6]).uci.slice(0, 16);
  await seed(page, savedGame({ moves, color: 'w', result: { result: '0-1', reason: 'resign' }, endedAt: 1 }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#btn-options');
  await page.click('#opt-report');
  await expect(page.locator('#report-course')).toHaveAccessibleName(/Bayonet Attack.*for White/);
  await page.click('#report-course');
  const match = page.locator('#courses [data-line="bayonet"]');
  await expect(match).toBeInViewport();
  await expect(match).toHaveAccessibleName(/^From your game.*Play as White/);
  await match.click();
  await expect(page.locator('#me-name')).toHaveText('You · White');
});

const finished = due => ({ learnt: 1, box: 2, due, done: 2, drills: 3, misses: 1, at: 2 });
test('a completed six-line course keeps its tick and offers two new White lines', async ({ page }) => {
  const lines = Object.fromEntries(['classical', 'samisch', 'four-pawns', 'fianchetto', 'nf3', 'london'].map(id => ['kid/' + id, finished(9e12)]));
  lines['italian/d6'] = finished(9e12);
  const saved = env({ lines });
  await seed(page, null, { ...settings, 'neutrochess:v1:courses': saved });
  await page.goto('./?debugsafe=59,34');
  await expect(page.locator('#next-course')).toHaveAccessibleName('Course. Learn King’s Indian Defence. White · Bayonet Attack.');
  await expect(page.locator('#stats')).toContainText('7/83');
  await page.click('#tab-courses');
  const row = page.locator('[data-course="kid"]');
  await expect(row).toHaveClass(/climbed/);
  await expect(row).toContainText('Original lines learnt · 2 new');
  await row.click();
  await expect(page.locator('#courses-body .ladder-status')).toHaveText('6 of 8 lines learnt. 2 new lines to learn.');
  await expect(page.locator('#cs-w + ul small')).toHaveText([/^White · New/, /^White · New/]);
  await expect(page.locator('#courses-play-sub')).toContainText('White');
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:courses'))).toBe(saved);
});

test('a mixed drill switches from Black to White in due order and resumes offline', async ({ page, context, browserName }) => {
  const lines = { 'kid/samisch': finished(1), 'kid/bayonet': finished(2) };
  await seed(page, null, { ...settings, 'neutrochess:v1:courses': env({ lines }) });
  await page.goto('./');
  await expect(page.locator('#next-course')).toHaveAccessibleName(/Black first/);
  await page.click('#next-course');
  await play(page, kid, kid.lines[1], 'drill');
  await page.click('#btn-next');
  await expect(page.locator('#me-name')).toHaveText('You · White');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  // As in offline.spec.js, WebKit's emulated disconnect breaks navigation itself.
  if (browserName !== 'webkit') await context.setOffline(true);
  await page.reload();
  if (browserName === 'webkit') await context.setOffline(true);
  await play(page, kid, kid.lines[6], 'drill');
});
