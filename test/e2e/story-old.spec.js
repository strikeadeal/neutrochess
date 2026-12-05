// Story mode (DECISIONS §24) against older code: the release before Story, built from its commit and served beside this
// one, meets Story's saves. It must never load a Story game as a normal game (where Undo and Hint work), and must never
// change or overwrite one. CI checks out the full history for this (fetch-depth: 0 in .github/workflows/deploy.yml).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, move, waitState, START } from './helpers.js';

const BEFORE_STORY = '51c95ec'; // main, the release before Story mode
const PORT = 4174, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-story-'));
  execSync(`git archive ${BEFORE_STORY} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const STORY_GAME = { id: 's-old', mode: 'story', opp: 'pip', color: 'w', chose: 'w', fen: START, moves: ['e2e4', 'e7e5'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: false };
const STORY_KEYS = {
  'neutrochess:v1:story-game': env(STORY_GAME, 3),
  'neutrochess:v1:story': env({ beaten: { pip: { at: 1, gid: 'g1' } }, seen: { prologue: 1 }, last: 'w' }),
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

test('the release before Story plays the normal game and leaves the Story game and progress alone', async ({ page }) => {
  await seedOld(page, {
    ...STORY_KEYS,
    'neutrochess:v1:game': env(savedGame({ opp: 'tomasz', moves: ['e2e4', 'e7e5'] })),
    'neutrochess:v1:settings': env({ sound: false, mode: 'story' }), // a Story game was on screen last
    'neutrochess:v1:records': env({ games: { r1: { opp: 'ines', res: 'win', color: 'w', plies: 40, at: 1, story: true }, r2: { opp: 'pip', res: 'win', color: 'b', plies: 30, at: 2, story: true } } }),
  });
  await page.goto(OLD);
  await waitState(page, 'player');
  await expect(page.locator('#opp-name')).toHaveText('Tomasz'); // the normal game, not the Story game
  await expect(page.locator('#btn-hint')).toBeVisible();
  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true'); // 'story' isn't a tab it knows: Computer
  await page.click('#go-records');
  await expect(page.locator('#records tbody tr')).toHaveCount(8); // its eight; Ines's Story record is simply not listed
  expect(await raw(page, 'neutrochess:v1:story-game')).toBe(STORY_KEYS['neutrochess:v1:story-game']);
  expect(await raw(page, 'neutrochess:v1:story')).toBe(STORY_KEYS['neutrochess:v1:story']);
  expect(JSON.parse(await raw(page, 'neutrochess:v1:game')).data.moves).toHaveLength(4);
});

test('the release before Story refuses a Story game wherever it finds one: read-only, never loaded, never overwritten', async ({ page }) => {
  const story = env(STORY_GAME, 3);
  await seedOld(page, { 'neutrochess:v1:game': story, 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto(OLD);
  await expect(page.locator('#toast')).toContainText('A newer version is open elsewhere');
  await expect(page.locator('#home')).toHaveClass(/open/); // nothing loaded
  await page.click('#play'); // and starting a game can't write over it
  await page.waitForTimeout(800);
  expect(await raw(page, 'neutrochess:v1:game')).toBe(story);
  await expect(page.locator('#btn-undo')).toBeDisabled();
});
