// Offline launch and the update flow, against the real service worker.
import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { seed, savedGame, duoGame, move, waitState, moves } from './helpers.js';

const dist = new URL('../../dist/', import.meta.url).pathname;
const controlled = (page) => page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
const version = (page) => page.locator('#about-version').textContent();

test('after first launch it works fully offline, including the computer', async ({ page, context, browserName }) => {
  // Playwright's WebKit can't reload while emulating offline ("internal error"); real-WebKit offline relaunch
  // is covered by tools/webkit-check.mjs (WebKitGTK, server killed, app relaunched from the service worker).
  test.skip(browserName === 'webkit', 'Playwright WebKit cannot reload in offline emulation');
  await seed(page, null);
  await page.goto('./');
  await controlled(page);
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/);
  // The 3D board's sprites and materials come from the offline cache too.
  const assets = await page.evaluate(async () => {
    const files = ['wk.webp', 'bn.webp', 'sh-q.webp', 'wk-fallen.webp', 'board-sage.webp', 'board-walnut.webp', 'board-slate.webp', 'edge-slate.webp', 'table.webp'];
    return Promise.all(files.map(async (f) => { const r = await fetch('assets/' + f); return r.ok && (await r.blob()).size > 500; }));
  });
  expect(assets.every(Boolean)).toBe(true);
  await expect(page.locator('html')).toHaveClass(/assets-ready/);
  await page.locator('.opp-card', { hasText: 'Aiko' }).click();
  await page.click('#play');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player', 30000);
  expect((await moves(page)).length).toBe(2);
  await context.setOffline(false);
});

test('an update never interrupts a game; it installs between games and the game survives', async ({ page }) => {
  const files = ['sw.js', 'app.js'], saved = files.map((f) => readFileSync(dist + f, 'utf8'));
  try {
    await seed(page, savedGame({ opp: 'pip' }));
    await page.goto('./');
    await controlled(page);
    const v1 = await version(page);
    await move(page, 'e2', 'e4');
    await waitState(page, 'player');

    // "Push" a new version: same files, new version stamp.
    files.forEach((f, i) => writeFileSync(dist + f, saved[i].replaceAll(v1, 'v2test0000')));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await expect(page.locator('#update-dot')).toBeVisible({ timeout: 15000 });
    // Mid-game: still running the old version, game untouched.
    await page.waitForTimeout(1000);
    expect(await version(page)).toBe(v1);
    expect((await moves(page)).length).toBe(2);

    // Between games (New game -> opponent list) the update applies, and the app reloads into it.
    await page.click('#btn-resign');
    await page.click('#resign-confirm');
    await page.click('#over-new');
    await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v2test0000', null, { timeout: 15000 });
    // The finished game and its record survived the update.
    await expect(page.locator('.opp-card', { hasText: 'Pip' })).toContainText('0W 0D 1L');
  } finally {
    files.forEach((f, i) => writeFileSync(dist + f, saved[i]));
  }
});

test('an update never interrupts a two-player game either; it installs between games and the game survives', async ({ page }) => {
  const files = ['sw.js', 'app.js'], saved = files.map((f) => readFileSync(dist + f, 'utf8'));
  try {
    await seed(page, duoGame({ players: { w: 'Alice', b: 'Bob' } }));
    await page.goto('./');
    await controlled(page);
    const v1 = await version(page);
    await move(page, 'e2', 'e4');
    await waitState(page, 'player');
    files.forEach((f, i) => writeFileSync(dist + f, saved[i].replaceAll(v1, 'v2test0001')));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await expect(page.locator('#update-dot')).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(1000);
    expect(await version(page)).toBe(v1);
    expect((await moves(page)).length).toBe(1);
    await page.click('#btn-resign');
    await page.click('#end-resign-b');
    await page.click('#over-new');
    await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v2test0001', null, { timeout: 15000 });
    // The finished game, its record and the Home tab survived the update.
    const g = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')));
    expect(g.schema).toBe(2);
    expect(g.data.result).toEqual({ result: '1-0', reason: 'resign' });
    await expect(page.locator('#mode-pick [data-mode="duo"]')).toHaveAttribute('aria-checked', 'true');
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('neutrochess:v1:duo-records')).data.games))).toEqual([g.data.id]);
  } finally {
    files.forEach((f, i) => writeFileSync(dist + f, saved[i]));
  }
});
