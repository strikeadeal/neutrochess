// The release before endings (#120) leaves one in progress alone: it opens Home, never plays the ending as a line, never
// overwrites it, and this release picks it up again (DECISIONS.md#endings, Saves).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, seed, waitState, move } from './helpers.js';

const BEFORE_ENDINGS = '16d28bc'; // main, the release before endings
const PORT = 4195, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-endings-'));
  execSync(`git archive ${BEFORE_ENDINGS} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'new', at: 0, data });
const ENDING = env(savedGame({ mode: 'course', opp: undefined, fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', moves: ['e1d2', 'e8d7'],
  cs: { course: 'endings', line: 'lead', kind: 'learn', ending: 'queen', queue: [], help: 0, play: null, missed: false, done: false, fb: { san: 'Kd2', ok: true }, back: 0 } }), 9);
const DONE = env({ lines: { 'endings/rook': { learnt: 1, box: 1, due: 9e12, done: 2, drills: 1, misses: 0, at: 2 } } });
const raw = (page, key) => page.evaluate((k) => localStorage.getItem(k), K + key);

test('the release before endings plays the normal game and leaves an ending, and its progress, for this one', async ({ page, browser }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await seed(page, savedGame({ opp: 'tomasz', moves: ['e2e4', 'e7e5'] }), { [`${K}settings`]: env({ sound: false, mode: 'course', course: 'endings' }), [`${K}course`]: ENDING, [`${K}courses`]: DONE });
  await page.goto(OLD);
  await expect(page.locator('#home')).toHaveClass(/open/); // no line it knows is in progress
  await expect(page.locator('#continue-course')).toBeHidden();
  await page.click('#tab-courses');
  await expect(page.locator('#course-list')).toContainText('Italian Game');
  await page.click('#tab-home');
  await page.locator('#continue-game, #play').first().click();
  await waitState(page, 'player');
  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  expect(await raw(page, 'course')).toBe(ENDING);
  expect(await raw(page, 'courses')).toBe(DONE);
  expect(errors).toEqual([]);

  const now = await (await browser.newContext()).newPage();
  await seed(now, null, { [`${K}settings`]: env({ sound: false, mode: 'course', course: 'endings' }), [`${K}course`]: await raw(page, 'course'), [`${K}courses`]: await raw(page, 'courses') });
  await now.goto('./');
  await expect(now.locator('#opp-name')).toHaveText('King before pawn');
  expect((await now.evaluate(() => window.__nc.course())).moves).toEqual(['e1d2', 'e8d7']);
  await now.context().close();
});
