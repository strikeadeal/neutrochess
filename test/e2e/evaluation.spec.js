import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { seed, savedGame, waitState, stored, move, startGame } from './helpers.js';

const BEFORE_BAR = 'def3b8c'; // main, the release before evaluation
const PORT = 4183, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-bar-'));
  execSync(`git archive ${BEFORE_BAR} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const enabled = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { evalBar: true } }) };

test('opt in, follow both plies, resume, then open the same save in the previous release', async ({ page, context }) => {
  await page.goto('./');
  await page.click('#tab-solo');
  const option = page.locator('#home-eval');
  await expect(option).not.toBeChecked();
  await option.check();
  await startGame(page);
  const bar = page.locator('#evaluation');
  await expect(bar).toHaveAttribute('data-label', /[0-9]/, { timeout: 30000 });
  await page.evaluate(() => {
    window.plies = [];
    new MutationObserver(() => window.plies.push(evaluation.dataset.ply))
      .observe(document.querySelector('#evaluation'), { attributes: true });
  });
  await move(page, 'e2', 'e4');
  await expect(bar).toHaveAttribute('data-ply', '2', { timeout: 30000 });
  await expect(bar).toHaveAttribute('data-label', /[0-9]/);
  expect(await page.evaluate(() => window.plies)).toContain('1');
  const saved = await stored(page);
  expect(saved.data.evalBar).toBe(true);
  await page.close();
  const fresh = await context.newPage();
  await fresh.goto('./');
  await expect(fresh.locator('#evaluation')).toHaveAttribute('data-ply', '2');
  await expect(fresh.locator('#evaluation')).toHaveAttribute('data-label', /[0-9]/, { timeout: 30000 });
  await fresh.click('#btn-options');
  await fresh.click('#opt-home');
  await fresh.click('#tab-solo');
  await expect(fresh.locator('#home-eval')).toBeChecked();
  const old = await context.newPage();
  await old.addInitScript(s => localStorage.setItem('neutrochess:v1:game', JSON.stringify(s)), saved);
  await old.goto(OLD);
  await waitState(old, 'player');
  await expect(old.locator('#moves .san')).toHaveCount(2);
  expect((await stored(old)).data.moves).toEqual(saved.data.moves);
});

test('legacy game stays off regardless of setup', async ({ page }) => {
  await seed(page, savedGame(), enabled);
  await page.goto('./');
  await waitState(page, 'player');
  await expect(page.locator('#evaluation')).toBeHidden();
});

test('graph tap and accessible stepping select the exact position', async ({ page }) => {
  await seed(page, savedGame({ moves: ['f2f3','e7e5','g2g4','d8h4'], result: { result:'0-1', reason:'checkmate' }, endedAt: Date.now() }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#btn-options');
  await page.click('#opt-report');
  await expect(page.locator('#trace')).toHaveAttribute('points', /1000,97/, { timeout: 30000 });
  await page.locator('#graph').tap();
  await expect(page.locator('#status')).toHaveText('Move 2 of 4');
  await page.click('#next-move');
  await expect(page.locator('#status')).toHaveText('Move 3 of 4');
  await expect(page.locator('#evaluation')).toBeHidden(); // no opt-in
});

test('switching off applies to the next game and stays off', async ({ page }) => {
  await seed(page, null, enabled);
  await page.goto('./');
  await page.click('#tab-solo');
  await page.uncheck('#home-eval');
  await startGame(page);
  await expect(page.locator('#evaluation')).toBeHidden();
  expect((await stored(page)).data.evalBar).toBe(false);
  await page.reload();
  await expect(page.locator('#evaluation')).toBeHidden();
});

test('mate in one, help disclosure and exact graph endpoints', async ({ page }) => {
  await seed(page, savedGame({ evalBar:true, moves:['e2e4','e7e5','d1h5','b8c6','f1c4','g8f6'] }));
  await page.goto('./');
  await expect(page.locator('#evaluation')).toHaveAttribute('data-label', '+M1', { timeout: 30000 });
  await move(page, 'h5', 'f7');
  await expect(page.locator('#over-stats')).toContainText('Evaluation bar on');
  await page.click('#over-review');
  await expect(page.locator('#trace')).toHaveAttribute('points', /1000,3$/, {timeout:30000});
  await page.locator('#graph').press('Enter');
  await expect(page.locator('#status')).toHaveText('Move 0 of 7');
  await page.locator('#next-move').press('Enter');
  await expect(page.locator('#moves [aria-current=true]')).toHaveAttribute('data-ply','1');
});

test('Finding 2: a pending position has no painted score', async ({ page }) => {
  await seed(page, savedGame({ evalBar: true }));
  await page.goto('./');
  const bar = page.locator('#evaluation');
  await expect(bar).toHaveAttribute('data-label', /[0-9]/, { timeout: 30000 });
  await bar.evaluate(el => {
    window.pending = [];
    new MutationObserver(() => {
      if (el.dataset.label === '…') window.pending.push({
        fill: el.style.getPropertyValue('--fill'),
        image: getComputedStyle(el).backgroundImage,
        name: el.getAttribute('aria-label'),
      });
    }).observe(el, { attributes: true });
  });
  await move(page, 'e2', 'e4');
  await expect(bar).toHaveAttribute('data-ply', '2', { timeout: 30000 });
  await expect(bar).toHaveAttribute('data-label', /[0-9]/, { timeout: 30000 });
  const pending = await page.evaluate(() => window.pending);
  expect(pending.length).toBeGreaterThan(0);
  for (const state of pending) expect(state).toEqual({ fill: '', image: 'none', name: 'Evaluation: checking' });
});

test('Finding 2: review follows the selected ply, including mate and the final board', async ({ page }) => {
  await seed(page, savedGame({ evalBar: true, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
    result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#btn-options');
  await page.click('#opt-report');
  await expect(page.locator('#trace')).toHaveAttribute('points', /1000,97/, { timeout: 30000 });
  await page.locator('#graph').tap();
  const bar = page.locator('#evaluation');
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute('data-ply', '2');
  await expect(bar).toHaveAttribute('data-label', /\d\.\d\d/);
  for (const [ply, label, description] of [[3, '−M1', 'Black mates in 1'], [4, '−M', 'Black wins by checkmate']]) {
    await page.click('#next-move');
    await expect(bar).toHaveAttribute('data-ply', String(ply));
    await expect(bar).toHaveAttribute('data-label', label);
    await expect(bar).toHaveAttribute('aria-hidden', 'true'); // one accessible score, on the board
    await expect(page.locator('#board')).toHaveAccessibleDescription(new RegExp(description));
  }
});
