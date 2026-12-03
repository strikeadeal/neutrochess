// Offline launch and the update flow, against the real service worker.
import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { seed, savedGame, duoGame, move, waitState, moves, openSetup } from './helpers.js';
import { Position } from '../../src/chess.js';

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
  await openSetup(page, 'solo');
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
    // "Update ready" stays reachable from Home too: the Settings tab carries the dot and the row. Opening Home mid-game
    // doesn't install it.
    await page.click('#btn-options');
    await expect(page.locator('#opt-update')).toBeVisible();
    await page.click('#opt-home');
    await expect(page.locator('#settings-dot')).toBeVisible();
    await page.click('#tab-settings');
    await expect(page.locator('#page-settings #opt-update')).toBeVisible();
    await page.click('#tab-play');
    await page.click('#continue-game');
    await page.waitForTimeout(500);
    expect(await version(page)).toBe(v1);

    // Between games (New game -> opponent list) the update applies, and the app reloads into it.
    await page.click('#btn-resign');
    await page.click('#resign-confirm');
    await page.click('#over-new');
    await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v2test0000', null, { timeout: 15000 });
    // The finished game and its record survived the update.
    await expect(page.locator('.opp-card', { hasText: 'Pip' })).toHaveAttribute('aria-label', /Your record: 0 wins, 0 draws, 1 loss\./);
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
    await expect(page.locator('#duo-setup')).toBeVisible();
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('neutrochess:v1:duo-records')).data.games))).toEqual([g.data.id]);
  } finally {
    files.forEach((f, i) => writeFileSync(dist + f, saved[i]));
  }
});

// Puzzles (DECISIONS §22).
const pzSettings = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false, mode: 'puzzle' } }) };
const BACKRANK3 = { id: 'pz-off', mode: 'puzzle', color: 'w', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
  pz: { id: 'Pkr3J', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 451, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'], open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } };

test('puzzles work offline: the set, and the engine judging a move, come from the offline cache', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit cannot reload in offline emulation');
  await seed(page, null, pzSettings);
  await page.goto('./');
  await controlled(page);
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#page-puzzles')).toBeVisible();
  await page.click('#pz-go'); // Solve puzzles
  await waitState(page, 'player');
  const p = await page.evaluate(() => window.__nc.puzzle());
  // A move that's neither the line's nor a mate: the engine (its worker loaded from the cache) has to judge it.
  const pos = new Position(p.fen);
  for (const u of p.moves) pos.make(pos.moveFromUci(u));
  const other = pos.legalMoves().map((m) => pos.uci(m)).find((u) => { if (u === p.line[1]) return false; const m = pos.moveFromUci(u); pos.make(m); const mate = pos.inCheck() && !pos.hasLegalMove(); pos.unmake(); return !mate; });
  await move(page, other.slice(0, 2), other.slice(2, 4));
  if (other[4]) await page.click('#promo [data-pr="5"]');
  // Well before the 6 s watchdog: a real verdict.
  await expect(page.locator('#feedback')).toContainText(/Also good|Excellent|Inaccuracy|Mistake|Missed chance|Blunder/, { timeout: 4000 });
  await context.setOffline(false);
});

test('an update never interrupts a puzzle in progress; it installs on Next, straight onto the next puzzle', async ({ page }) => {
  const files = ['sw.js', 'app.js'], saved = files.map((f) => readFileSync(dist + f, 'utf8'));
  try {
    await seed(page, null, { ...pzSettings, 'neutrochess:v1:puzzle': JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data: BACKRANK3 }) });
    await page.goto('./');
    await controlled(page);
    const v1 = await version(page);
    await waitState(page, 'player');
    await move(page, 'c1', 'c8');
    await waitState(page, 'player');
    files.forEach((f, i) => writeFileSync(dist + f, saved[i].replaceAll(v1, 'v2test0002')));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await expect(page.locator('#update-dot')).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(1000);
    expect(await version(page)).toBe(v1); // mid-puzzle: not applied
    expect((await page.evaluate(() => window.__nc.puzzle())).moves).toHaveLength(3);
    await page.click('#btn-next');
    await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v2test0002', null, { timeout: 15000 });
    await waitState(page, 'player');
    // The reload opened straight onto the next puzzle (the one saved before it), and the one left was counted.
    const next = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:puzzle')).data);
    expect(next.pz.id).not.toBe('Pkr3J');
    expect((await page.evaluate(() => window.__nc.puzzle())).id).toBe(next.pz.id);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:puzzles')).data.att.Pkr3J[1])).toBe(0);
  } finally {
    files.forEach((f, i) => writeFileSync(dist + f, saved[i]));
  }
});
