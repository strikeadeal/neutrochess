// Offline launch and the update flow, against the real service worker.
import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { seed, savedGame, duoGame, move, waitState, moves, stored } from './helpers.js';
import { Position } from '../../src/chess.js';

const dist = new URL('../../dist/', import.meta.url).pathname;
const controlled = (page) => page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
const version = (page) => page.locator('#about-version').textContent();

test('automatic update eligibility on the board, at Home and during Story cards', async ({ page }) => {
  await page.goto('./');
  // Expected eligibility on the board and at Home, respectively.
  const cases = [
    [{ hasGame: false, finished: false, plies: 0 }, true, true],
    [{ hasGame: true, finished: false, plies: 0 }, true, true],
    [{ hasGame: true, finished: false, plies: 2 }, false, false],
    [{ hasGame: true, finished: true, plies: 2 }, false, true],
    [{ hasGame: true, finished: true, plies: 0 }, true, true], // resigned before the first move
  ];
  for (const [game, onBoard, atHome] of cases) {
    for (const homeOpen of [false, true]) {
      for (const storyCardOpen of [false, true]) {
        const state = { ...game, homeOpen, storyCardOpen };
        const eligible = await page.evaluate((s) => window.__nc.canAutoUpdate(s), state);
        expect(eligible, JSON.stringify(state)).toBe(!storyCardOpen && (homeOpen ? atHome : onBoard));
      }
    }
  }
});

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
    // "Update ready" stays reachable from Home too: Settings carries the dot and the row. Opening Home mid-game doesn't install it.
    await page.click('#btn-options');
    await expect(page.locator('#opt-update')).toBeVisible();
    await page.click('#opt-home');
    await expect(page.locator('#settings-dot')).toBeVisible();
    await page.click('#go-settings');
    await expect(page.locator('#settings #opt-update')).toBeVisible();
    await page.click('#settings [data-back]');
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

test('Update ready installs immediately and resumes the same unfinished game', async ({ page }) => {
  const game = savedGame({ moves: ['e2e4', 'e7e5'] });
  await seed(page, game);
  await page.goto('./');
  await controlled(page);
  const oldVersion = await version(page), newVersion = 'manual0001';
  const files = ['sw.js', 'app.js'], saved = files.map((f) => readFileSync(dist + f, 'utf8'));
  try {
    files.forEach((f, i) => writeFileSync(dist + f, saved[i].replaceAll(oldVersion, newVersion)));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await page.click('#btn-options');
    await expect(page.locator('#opt-update')).toBeVisible({ timeout: 15000 });
    expect(await version(page)).toBe(oldVersion);

    await page.click('#opt-update');
    await expect(page.locator('#about-version')).toHaveText(newVersion, { timeout: 15000 });
    await waitState(page, 'player');
    expect(await moves(page)).toEqual(['e4', 'e5']);
    expect((await stored(page)).data).toMatchObject({ id: game.id, moves: game.moves, result: null });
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
    await expect(page.locator('#mode-pick [data-mode="duo"]')).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('neutrochess:v1:duo-records')).data.games))).toEqual([g.data.id]);
  } finally {
    files.forEach((f, i) => writeFileSync(dist + f, saved[i]));
  }
});

// Story (DECISIONS §24): an update waits for the end of a story card and of a Story game, and the game it installs
// in front of survives it.
test('an update never interrupts a Story game or a story card; it installs as the next Story game starts, which survives it', async ({ page }) => {
  const files = ['sw.js', 'app.js'], saved = files.map((f) => readFileSync(dist + f, 'utf8'));
  const story = () => page.evaluate(() => window.__nc.story());
  try {
    await seed(page, null, { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) });
    await page.goto('./');
    await controlled(page);
    const v1 = await version(page);
    // Home is "between games", but a story card is open: the update waits.
    await page.click('#go-story');
    await expect(page.locator('#beat-title')).toHaveText('The Ladder');
    files.forEach((f, i) => writeFileSync(dist + f, saved[i].replaceAll(v1, 'v2test0002')));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await expect(page.locator('#settings-dot')).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(1500);
    expect(await version(page)).toBe(v1);
    await expect(page.locator('#beat-title')).toHaveText('The Ladder');
    // Starting the Story game installs it; the app reloads into the new game.
    await page.click('#beat-skip');
    await page.click('#beat-next'); // Play as White
    await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v2test0002', null, { timeout: 15000 });
    await waitState(page, 'player');
    expect((await story()).game).toMatchObject({ opp: 'pip', color: 'w', moves: 0 });
    expect((await story()).progress.seen.prologue).toBeTruthy();
    await expect(page.locator('#btn-hint')).toBeHidden();

    // Mid-game: an update waits, through Home, the ladder and back.
    await move(page, 'e2', 'e4');
    await waitState(page, 'player');
    files.forEach((f, i) => writeFileSync(dist + f, saved[i].replaceAll(v1, 'v3test0003')));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await expect(page.locator('#update-dot')).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(1000);
    await page.click('#btn-options');
    await page.click('#opt-home');
    await page.click('#go-story');
    await page.click('#story-play'); // Continue against Pip
    await page.waitForTimeout(800);
    expect(await version(page)).toBe('v2test0002');
    expect((await story()).game.moves).toBe(2);
    // Lose it, try again: the update installs as the new Story game starts, which survives it.
    await page.click('#btn-resign');
    await page.click('#resign-confirm');
    await page.click('#over-rematch'); // Try again as Black
    await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v3test0003', null, { timeout: 15000 });
    await waitState(page, ['player', 'thinking', 'waiting']);
    expect((await story()).game).toMatchObject({ opp: 'pip', color: 'b' });
    expect(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('neutrochess:v1:records')).data.games))).toMatchObject([{ opp: 'pip', res: 'loss', story: true }]);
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
  await expect(page.locator('#puzzle-setup')).toBeVisible();
  await page.click('#play'); // Start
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
