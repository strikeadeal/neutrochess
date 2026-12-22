// The release before the coach (#108) opens with coached games in storage: it ignores them, changes none of them, and they
// are all there when this release opens again (DECISIONS.md#coach, Saves).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, seed, move, waitState } from './helpers.js';

const BEFORE_COACH = '395b21a'; // main, the release before the coach
const PORT = 4193, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-coach-'));
  execSync(`git archive ${BEFORE_COACH} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'new', at: 0, data });
const coached = savedGame({ id: 'cg', mode: 'coach', opp: 'bea', plays: 'marco', color: 'w', moves: ['e2e4', 'e7e5'], feedback: true, hi: 'Hello.', said: {}, slips: [], stop: null });
const hers = {
  [`${K}coach-game`]: env(coached, 8),
  [`${K}coach-history`]: env({ games: { old: { at: 1, g: { ...coached, id: 'old', result: { result: '0-1', reason: 'resignation' }, endedAt: 1 } } } }),
  [`${K}coach`]: env({ at: 'rosa', last: { id: 'old', res: 'loss', plays: 'marco', from: 'marco' } }),
};
const keep = (page) => page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), Object.keys(hers));

test('the previous app plays on as before and leaves everything of the coach’s alone', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await seed(page, savedGame({ id: 'casual', opp: 'rosa', moves: ['d2d4', 'd7d5'] }), { ...hers, [`${K}settings`]: env({ sound: false, mode: 'coach', withCoach: true, coachPick: 1, opp: 'rosa' }) });
  await page.goto(OLD);
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#home')).not.toContainText('Bea');
  await page.click('#continue-game');
  await expect(page.locator('#opp-name')).toHaveText('Rosa'); // your last opponent, not Pip
  await waitState(page, 'player');
  await move(page, 'c2', 'c4');
  await waitState(page, 'player');
  expect(await keep(page)).toEqual(hers);
  expect(errors).toEqual([]);
});

test('and this release finds them again', async ({ page }) => {
  await seed(page, null, { ...hers, [`${K}settings`]: env({ sound: false, mode: 'solo', opp: 'rosa' }) }); // as the old one leaves its settings
  await page.goto('./');
  await expect(page.locator('#continue-coach')).toContainText('You v Bea');
  await page.click('#continue-coach');
  await expect(page.locator('#opp-rating')).toHaveText('Plays like Marco · 600');
  await waitState(page, 'player');
});
