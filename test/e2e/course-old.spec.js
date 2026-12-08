// Courses (DECISIONS §32) against older code: the release before Courses, built from its commit and served beside this
// one, meets the saves Courses write. It never reads the two course keys, so it must play the normal game, keep the
// settings it doesn't know, and leave the course keys byte for byte as they were. CI checks out the full history for
// this (fetch-depth: 0 in .github/workflows/deploy.yml).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, move, waitState, START } from './helpers.js';

const BEFORE_COURSES = '3babd0f'; // main, the release before Courses
const PORT = 4174, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-courses-'));
  execSync(`git archive ${BEFORE_COURSES} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 3, tab: 'new', at: 0, data });
// As this release writes them: a drill in progress (a wrong move still on the board) and progress on two lines.
const LINE = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'c1d2', 'b4d2', 'b1d2', 'd7d5', 'e4d5', 'f6d5', 'd1b3', 'c6e7', 'e1g1', 'e8g8'];
const COURSE_KEYS = {
  'neutrochess:v1:course': env({ id: 'cs-1', mode: 'course', color: 'w', fen: START, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null,
    cs: { course: 'italian', line: 'giuoco', kind: 'drill', uci: LINE, queue: ['d6'], help: 1, missed: true, done: false, fb: { san: 'Bb5', ok: false } } }),
  'neutrochess:v1:courses': env({ lines: { 'italian/giuoco': { learnt: 1, box: 0, due: 5, done: 0, drills: 1, misses: 1, at: 5 }, 'caro/advance': { learnt: 2, box: 3, due: 9e12, done: 3, drills: 3, misses: 0, at: 4 } } }),
};
async function seedOld(page, keys) {
  await page.addInitScript((k) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    for (const [key, v] of Object.entries(k)) localStorage.setItem(key, v);
  }, keys);
}
const raw = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);
const settings = async (page) => JSON.parse(await raw(page, 'neutrochess:v1:settings')).data;

test('the release before Courses plays the normal game, keeps the course settings, and leaves the course saves alone', async ({ page }) => {
  await seedOld(page, {
    ...COURSE_KEYS,
    'neutrochess:v1:game': env(savedGame({ opp: 'tomasz', moves: ['e2e4', 'e7e5'] })),
    'neutrochess:v1:settings': env({ sound: false, mode: 'course', course: 'italian', opp: 'tomasz' }), // a line was on screen last
  });
  await page.goto(OLD);
  await waitState(page, 'player');
  await expect(page.locator('#opp-name')).toHaveText('Tomasz'); // the normal game, not the line
  await expect(page.locator('#btn-undo')).toBeVisible();
  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true'); // 'course' isn't a mode it knows: Computer
  await page.click('#tab-puzzle'); // and its own Puzzles tab, which has no Courses card
  await expect(page.locator('#go-courses')).toHaveCount(0);
  await page.click('#continue-game');
  expect(await raw(page, 'neutrochess:v1:course')).toBe(COURSE_KEYS['neutrochess:v1:course']);
  expect(await raw(page, 'neutrochess:v1:courses')).toBe(COURSE_KEYS['neutrochess:v1:courses']);
  expect(JSON.parse(await raw(page, 'neutrochess:v1:game')).data.moves).toHaveLength(4);
  expect(await settings(page)).toMatchObject({ course: 'italian' }); // written back with the field it doesn't know
});

test('the release before Courses, with only course saves: Home as usual, and a new game never touches them', async ({ page }) => {
  await seedOld(page, { ...COURSE_KEYS, 'neutrochess:v1:settings': env({ sound: false, mode: 'course', course: 'caro' }) });
  await page.goto(OLD);
  await expect(page.locator('#home')).toHaveClass(/open/); // nothing it knows is in progress
  await expect(page.locator('#continue-game')).toBeHidden();
  await page.click('#play');
  await waitState(page, 'player');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  expect(await raw(page, 'neutrochess:v1:course')).toBe(COURSE_KEYS['neutrochess:v1:course']);
  expect(await raw(page, 'neutrochess:v1:courses')).toBe(COURSE_KEYS['neutrochess:v1:courses']);
  expect(await settings(page)).toMatchObject({ course: 'caro', mode: 'solo' });
});
