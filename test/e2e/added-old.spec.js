// Femi, Margit and Joon (DECISIONS.md#added) against the release before them, built from its commit and served beside this
// one. It must never play a game against one of them as someone else (it falls back to Pip for an id it doesn't know),
// never overwrite their games, and never damage Story progress that names them. CI checks out the full history for
// this (fetch-depth: 0 in .github/workflows/deploy.yml).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, waitState, START } from './helpers.js';

const BEFORE_ADDED = '33979fd'; // main, the release before Femi, Margit and Joon
const PORT = 4177, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-added-'));
  execSync(`git archive ${BEFORE_ADDED} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
async function seedOld(page, keys) {
  await page.addInitScript((k) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    for (const [key, v] of Object.entries(k)) localStorage.setItem(key, v);
  }, keys);
}
const raw = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);
// To this release, with the storage the release before left: they're served on different ports, so different origins.
async function toThisRelease(page) {
  const left = await page.evaluate(() => ({ ...localStorage }));
  await page.goto('./');
  await page.evaluate((d) => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, left);
  await page.reload();
}
const data = async (page, key) => JSON.parse(await raw(page, key)).data;

// As this release saves them: a casual game against Femi (schema 4), a Story game against Margit (schema 5), progress
// on the thirteen-rung ladder (Tomasz and Femi won on it), records against two of the three.
const FEMI_GAME = env(savedGame({ id: 'g-femi', opp: 'femi', moves: ['e2e4', 'e7e5'] }), 4);
const MARGIT_GAME = env({ id: 's-margit', mode: 'story', opp: 'margit', color: 'b', chose: 'b', fen: START, moves: ['d2d4', 'd7d5'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: false }, 5);
const seen = { prologue: 1, 'ch:0': 1, 'ch:1': 1 };
for (const id of ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'femi']) Object.assign(seen, { [`intro:${id}`]: 1, [`onward:${id}`]: 1 });
seen['intro:margit'] = 1;
const PROGRESS = {
  beaten: {
    pip: { at: 1, gid: 'g1' }, rosa: { at: 2, gid: 'g2' }, marco: { at: 3, gid: 'g3' }, priya: { at: 4, gid: 'g4' }, // won in the release before
    tomasz: { at: 5, gid: 'g5', ladder: 13 }, femi: { at: 6, gid: 'g6', ladder: 13 }, // won in this one
  },
  seen, last: 'b',
};
const RECORDS = { games: { r1: { opp: 'femi', res: 'win', color: 'w', plies: 40, at: 1 }, r2: { opp: 'joon', res: 'loss', color: 'b', plies: 50, at: 2 }, r3: { opp: 'margit', res: 'draw', color: 'w', plies: 60, at: 3, story: true } } };

test('the release before meets a casual game against Femi: refused, never played as Pip, never overwritten; its own pick is Tomasz', async ({ page }) => {
  await seedOld(page, {
    'neutrochess:v1:game': FEMI_GAME,
    'neutrochess:v1:settings': env({ sound: false, mode: 'solo', opp: 'tomasz', oppAdded: 'femi' }),
    'neutrochess:v1:records': env(RECORDS),
  });
  await page.goto(OLD);
  await expect(page.locator('#toast')).toContainText('A newer version is open elsewhere');
  await expect(page.locator('#home')).toHaveClass(/open/); // nothing loaded: no game against "Pip" with Femi's moves
  await page.click('#tab-solo');
  await expect(page.locator('.opp-card[aria-checked="true"]')).toHaveText('Tomasz'); // the pick it knows
  await page.click('#play'); // starting a game can't write over Femi's
  await page.waitForTimeout(800);
  expect(await raw(page, 'neutrochess:v1:game')).toBe(FEMI_GAME);
  await expect(page.locator('#btn-undo')).toBeDisabled();
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#go-records');
  await expect(page.locator('#records section:first-child tbody tr')).toHaveCount(8); // its eight; the new three's records simply aren't listed
  expect(await data(page, 'neutrochess:v1:records')).toEqual(RECORDS);

  // This release, after: Femi's game, as it was.
  await toThisRelease(page);
  await waitState(page, 'player');
  await expect(page.locator('#opp-name')).toHaveText('Femi');
  await expect(page.locator('#moves .san span')).toHaveCount(2);
});

test('the release before meets a Story game against Margit: never loaded, and read-only rather than overwrite it', async ({ page }) => {
  await seedOld(page, {
    'neutrochess:v1:story-game': MARGIT_GAME,
    'neutrochess:v1:story': env(PROGRESS),
    'neutrochess:v1:settings': env({ sound: false, mode: 'story' }), // Margit's game was on screen last
  });
  await page.goto(OLD);
  await expect(page.locator('#home')).toHaveClass(/open/); // not loaded as anyone's game
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('5 of 10 rungs climbed.'); // its ten: Tomasz beaten, Aiko next
  await expect(page.locator('#play-label')).toHaveText(/^Play Aiko as /);
  await page.click('#play');
  for (let i = 0; i < 6 && !((await page.locator('#beat-next').textContent()) || '').startsWith('Play as'); i++) await page.click('#beat-next');
  await page.click('#beat-next'); // its own Story game, which would replace Margit's: it stops instead
  await expect(page.locator('#toast')).toContainText('A newer version is open elsewhere');
  await page.waitForTimeout(800);
  expect(await raw(page, 'neutrochess:v1:story-game')).toBe(MARGIT_GAME);
  expect((await data(page, 'neutrochess:v1:story')).beaten).toEqual(PROGRESS.beaten); // it noted Aiko's words as read, nothing more

  // This release, after: Margit's game resumes, as it was.
  await toThisRelease(page);
  await waitState(page, 'player');
  await expect(page.locator('#opp-name')).toHaveText('Margit');
  expect((await page.evaluate(() => window.__nc.story())).game).toMatchObject({ id: 's-margit', opp: 'margit', moves: 3 }); // its two moves, and Margit's reply (she's White)
});

test('the release before meets Story progress past Femi: a win there merges, keeping every plate and record it does not know', async ({ page }) => {
  await seedOld(page, { 'neutrochess:v1:story': env(PROGRESS), 'neutrochess:v1:settings': env({ sound: false }), 'neutrochess:v1:records': env(RECORDS) });
  await page.goto(OLD);
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('5 of 10 rungs climbed.');
  await page.click('#play');
  for (let i = 0; i < 6 && !((await page.locator('#beat-next').textContent()) || '').startsWith('Play as'); i++) await page.click('#beat-next');
  await page.click('#beat-next');
  await waitState(page, 'player');
  expect((await page.evaluate(() => window.__nc.story())).game.opp).toBe('aiko');
  await page.evaluate(() => window.__nc.endStory('win'));
  await expect(page.locator('#over-title')).toHaveText('You won');
  await expect.poll(async () => Object.keys((await data(page, 'neutrochess:v1:story')).beaten)).toContain('aiko');
  const after = await data(page, 'neutrochess:v1:story');
  for (const id of ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'femi']) expect(after.beaten[id]).toEqual(PROGRESS.beaten[id]);
  const recs = Object.values((await data(page, 'neutrochess:v1:records')).games);
  expect(recs).toEqual(expect.arrayContaining(Object.values(RECORDS.games))); // the three's records kept beside its new one
  expect(recs).toHaveLength(4);

  // This release, after: Aiko beaten there, so Margit and Joon are plates passed (open, new) and the captain is next.
  await toThisRelease(page);
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('9 of 13 rungs climbed.');
  await page.click('#go-ladder');
  await expect(page.locator('#story-body [data-rung="femi"]')).toHaveClass(/climbed/);
  await expect(page.locator('#story-body [data-rung="margit"]')).toHaveClass(/passed/);
  await expect(page.locator('#story-body [data-rung="joon"]')).toHaveClass(/passed/);
  await expect(page.locator('#story-body [data-rung="aiko"]')).toHaveClass(/climbed/);
  await expect(page.locator('#story-body [data-rung="ines"]')).toHaveClass(/next/);
});
