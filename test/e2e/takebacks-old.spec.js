import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, seed } from './helpers.js';

const BEFORE_TAKEBACKS = '494d2d4'; // main, the release before Takebacks
const PORT = 4192, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-takebacks-'));
  execSync(`git archive ${BEFORE_TAKEBACKS} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

test('the previous app cannot undo or overwrite a game with takebacks off', async ({ page }) => {
  const game = savedGame({ moves: ['e2e4', 'e7e5'], takebacks: false });
  const key = 'neutrochess:v1:game';
  const saved = JSON.stringify({ schema: 7, rev: 1, tab: 'new', data: game });
  await seed(page, null, { [key]: saved });
  await page.goto(OLD);
  await expect(page.locator('#toast')).toContainText('A newer version is open elsewhere');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await page.click('#tab-solo');
  await page.click('#play');
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe(saved);
});
