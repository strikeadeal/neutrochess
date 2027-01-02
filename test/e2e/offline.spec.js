// Offline launch and the update flow, against the real service worker.
import { test as base, expect } from '@playwright/test';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { seed, savedGame, duoGame, sq, move, waitState, moves, stored } from './helpers.js';
import { Position } from '../../src/chess.js';

// All update scenarios run against the built site, one worker at a time. Each staged
// release starts from the original build, including the second update in the Story test.
const test = base.extend({
  stageRelease: async ({ page }, use) => {
    const files = ['sw.js', 'app.js'].map((name) => {
      const path = new URL('../../dist/' + name, import.meta.url);
      return { path, original: readFileSync(path, 'utf8') };
    });
    try {
      await use(async (originalVersion, newVersion) => {
        for (const { path, original } of files) {
          writeFileSync(path, original.replaceAll(originalVersion, newVersion));
        }
        await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
      });
    } finally {
      for (const { path, original } of files) writeFileSync(path, original);
    }
  },
});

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
  await expect(page.locator('#next-puzzle .thumb i')).toHaveCount(64); // today's puzzle, from the set saved with the app
  await page.click('#tab-solo');
  await page.locator('.opp-card', { hasText: 'Aiko' }).click();
  await page.click('#play');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player', 30000);
  expect((await moves(page)).length).toBe(2);
  await context.setOffline(false);
});

test('an update never interrupts a game; it installs between games and the game survives', async ({ page, stageRelease }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  await controlled(page);
  const v1 = await version(page);
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');

  // "Push" a new version: same files, new version stamp.
  await stageRelease(v1, 'v2test0000');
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
});

test('an update waits while a backup is being chosen or asked about, and installs as Settings closes', async ({ page, stageRelease }) => {
  await seed(page, null);
  await page.goto('./');
  await controlled(page);
  const old = await version(page), back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // back from the picker
  await page.click('#go-settings');
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.click('#backup-restore')]);
  await stageRelease(old, 'next000007');
  await expect(page.locator('#opt-update')).toBeVisible({ timeout: 15000 });
  await back();
  await page.waitForTimeout(1000);
  expect(await version(page)).toBe(old);
  await picker.setFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('not one') });
  await expect(page.locator('#sheet-restore')).toHaveClass(/open/);
  await back();
  await page.waitForTimeout(1000);
  expect(await version(page)).toBe(old);
  await page.locator('#sheet-restore [data-close]').click();
  await page.click('#settings [data-back]');
  await expect(page.locator('#about-version')).toHaveText('next000007', { timeout: 15000 });
});

test('Update ready installs immediately and resumes the same unfinished game', async ({ page, stageRelease }) => {
  const game = savedGame({ moves: ['e2e4', 'e7e5'] });
  await seed(page, game);
  await page.goto('./');
  await controlled(page);
  const oldVersion = await version(page), newVersion = 'manual0001';
  await stageRelease(oldVersion, newVersion);
  await page.click('#btn-options');
  await expect(page.locator('#opt-update')).toBeVisible({ timeout: 15000 });
  expect(await version(page)).toBe(oldVersion);

  await page.click('#opt-update');
  await expect(page.locator('#about-version')).toHaveText(newVersion, { timeout: 15000 });
  await waitState(page, 'player');
  expect(await moves(page)).toEqual(['e4', 'e5']);
  expect((await stored(page)).data).toMatchObject({ id: game.id, moves: game.moves, result: null });
});

test('an update never interrupts a two-player game either; it installs between games and the game survives', async ({ page, stageRelease }) => {
  await seed(page, duoGame({ players: { w: 'Alice', b: 'Bob' } }));
  await page.goto('./');
  await controlled(page);
  const v1 = await version(page);
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  await stageRelease(v1, 'v2test0001');
  await expect(page.locator('#update-dot')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1000);
  expect(await version(page)).toBe(v1);
  expect((await moves(page)).length).toBe(1);
  await page.click('#btn-resign');
  await page.click('#end-resign-b');
  await page.click('#over-new');
  await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v2test0001', null, { timeout: 15000 });
  // The finished game and its record survived the update; the app reloads onto Home (§37).
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')));
  expect(g.schema).toBe(2);
  expect(g.data.result).toEqual({ result: '1-0', reason: 'resign' });
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('neutrochess:v1:duo-records')).data.games))).toEqual([g.data.id]);
});

// Story (DECISIONS §24): an update waits for the end of a story card and of a Story game, and the game it installs
// in front of survives it.
test('an update never interrupts a Story game or a story card; it installs as the next Story game starts, which survives it', async ({ page, stageRelease }) => {
  const story = () => page.evaluate(() => window.__nc.story());
  await seed(page, null, { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) });
  await page.goto('./');
  await controlled(page);
  const v1 = await version(page);
  // Home is "between games", but a story card is open: the update waits.
  await page.click('#tab-story');
  await page.click('#play'); // the prologue
  await expect(page.locator('#beat-title')).toHaveText('The Ladder');
  await stageRelease(v1, 'v2test0002');
  await expect(page.locator('#home-dot')).toBeVisible({ timeout: 15000 }); // on the bar's Home, since Settings is on Home's hub (§37)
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
  await stageRelease(v1, 'v3test0003');
  await expect(page.locator('#update-dot')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.click('#btn-options');
  await page.click('#opt-home'); // Home (§37)
  await page.click('#continue-story'); // Continue against Pip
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
  await expect(page.locator('#home-hub')).toBeVisible(); // launch opens Home (§37)
  await page.click('#tab-puzzle');
  await page.click('#play'); // Start
  await waitState(page, 'player');
  const p = await page.evaluate(() => window.__nc.puzzle());
  // A move that's neither the line's nor a mate: the engine (its worker loaded from the cache) has to judge it.
  const pos = new Position(p.fen);
  for (const u of p.moves) pos.make(pos.moveFromUci(u));
  const other = pos.legalMoves().map((m) => pos.uci(m)).find((u) => { if (u === p.line[1]) return false; const m = pos.moveFromUci(u); pos.make(m); const mate = pos.inCheck() && !pos.hasLegalMove(); pos.unmake(); return !mate; });
  await move(page, other.slice(0, 2), other.slice(2, 4));
  if (other[4]) await page.click(`#promo [data-pr="${' pnbrqk'.indexOf(other[4])}"]`); // its own piece: a queen here could be the puzzle's move
  // Well before the 6 s watchdog: a real verdict.
  await expect(page.locator('#feedback')).toContainText(/Also good|Excellent|Inaccuracy|Mistake|Missed chance|Blunder/, { timeout: 4000 });
  await context.setOffline(false);
});

test('an update never interrupts a puzzle in progress; it installs on Next, straight onto the next puzzle', async ({ page, stageRelease }) => {
  await seed(page, null, { ...pzSettings, 'neutrochess:v1:puzzle': JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data: BACKRANK3 }) });
  await page.goto('./');
  await controlled(page);
  const v1 = await version(page);
  await waitState(page, 'player');
  await move(page, 'c1', 'c8');
  await waitState(page, 'player');
  await stageRelease(v1, 'v2test0002');
  await expect(page.locator('#update-dot')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1000);
  expect(await version(page)).toBe(v1); // mid-puzzle: not applied
  expect((await page.evaluate(() => window.__nc.puzzle())).moves).toHaveLength(3);
  await page.click('#btn-next');
  await expect(page.locator('#sheet-skip')).toHaveClass(/open/);
  expect(await version(page)).toBe(v1);
  await page.click('#skip-confirm');
  await page.waitForFunction(() => document.getElementById('about-version').textContent === 'v2test0002', null, { timeout: 15000 });
  await waitState(page, 'player');
  // The reload opened straight onto the next puzzle (the one saved before it), and the one left was counted.
  const next = await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:puzzle')).data);
  expect(next.pz.id).not.toBe('Pkr3J');
  expect((await page.evaluate(() => window.__nc.puzzle())).id).toBe(next.pz.id);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:puzzles')).data.att.Pkr3J[1])).toBe(0);
});

const workers = page => page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration('/neutrochess/');
  return [reg.active?.state, reg.waiting?.state ?? null, (await caches.keys()).sort()];
});

// WebKit can leave the reloading document's worker object at "activating".
// Read the registration from a fresh same-origin document outside the app scope.
async function activated(page, target) {
  const observer = await page.context().newPage();
  try {
    await observer.goto(new URL('/observer', page.url()).href);
    await expect.poll(() => workers(observer)).toEqual(['activated', null, ['neutrochess-' + target]]);
  } finally {
    await observer.close();
  }
}

test('Finding 6: neither Home nor a manual restart can reload a sibling Story plan', async ({ page, context, browserName, stageRelease }) => {
  const story = await context.newPage();
  await story.goto('./');
  let navigations = 0;
  story.on('framenavigated', () => navigations++);
  await controlled(story);
  await page.goto('./');
  await controlled(page);
  await expect(page.locator('#home')).toHaveClass(/open/);
  const first = await version(page), next = 'feedc0de99';
  await page.evaluate(() => {
    window.blocked = [];
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data?.type === 'UPDATE_BLOCKED') window.blocked.push(e.data.manual);
    });
  });
  await story.click('#tab-story');
  await story.click('#play');
  await story.click('#beat-skip');
  await story.click('#beat-next');
  await waitState(story, 'player');
  await move(story, 'e2', 'e4');
  await waitState(story, 'player');
  await story.click('#btn-plan');
  await sq(story, 'd4').click();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:story-game')).data);
  const position = await saved();
  expect(position.moves).toHaveLength(2);
  // A frozen tab cannot answer messages. It must still prevent activation.
  const session = browserName === 'chromium' ? await context.newCDPSession(story) : null;
  await session?.send('Page.setWebLifecycleState', { state: 'frozen' });
  await stageRelease(first, next);
  await expect.poll(() => page.evaluate(() => window.blocked), { timeout: 15000 }).toContain(false);
  await page.click('#go-settings');
  await page.click('#opt-update');
  await expect(page.locator('#toast.show')).toContainText('Close other NeutroChess tabs');
  expect(await workers(page)).toEqual(['activated', 'installed', [first, next].sort().map(v => 'neutrochess-' + v)]);
  await session?.send('Page.setWebLifecycleState', { state: 'active' });
  expect(navigations).toBe(0);
  await expect(story.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'true');
  await expect(sq(story, 'd4')).toHaveAttribute('aria-label', /marked/);
  expect(await saved()).toEqual(position);

  // Once the busy client leaves, returning to the idle one can finish activation.
  await story.close();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('#about-version')).toHaveText(next, { timeout: 15000 });
  await activated(page, next);
  expect(await saved()).toEqual(position);
});

test('a live game upgrades from #58, then the next release can replace this worker', async ({ page, context, browserName }) => {
  const dir = mkdtempSync(join(tmpdir(), 'nc-upgrade-'));
  const url = 'http://localhost:4189/neutrochess/';
  const game = savedGame({ moves: ['e2e4', 'e7e5'] });
  let server;
  try {
    execSync(`git archive 801566d src tools | tar -x -C ${dir}`);
    execSync(`node ${join(dir, 'tools/build.mjs')}`);
    server = spawn(process.execPath, [join(dir, 'tools/serve.mjs'), '4189'], { stdio: 'ignore' });
    await expect.poll(() => fetch(url).then(r => r.ok, () => false)).toBe(true);
    await seed(page, game);
    await page.goto(url);
    await controlled(page);
    const old = await version(page);
    const expected = (await stored(page)).data;
    const site = join(dir, 'dist');
    cpSync('dist', site, { recursive: true });
    const current = /const VERSION = '([^']+)'/.exec(readFileSync(join(site, 'app.js'), 'utf8'))[1];
    expect(current).not.toBe(old);
    for (const target of [current, 'next000006']) {
      if (target !== current) {
        for (const name of ['app.js', 'sw.js']) {
          const path = join(site, name);
          writeFileSync(path, readFileSync(path, 'utf8').replaceAll(current, target));
        }
      }
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
      await page.click('#btn-options');
      await expect(page.locator('#opt-update')).toBeVisible({ timeout: 15000 });
      expect((await workers(page))[1]).toBe('installed');
      await page.click('#opt-update');
      await expect(page.locator('#about-version')).toHaveText(target, { timeout: 15000 });
      await waitState(page, 'player');
      await activated(page, target);
      expect((await stored(page)).data).toEqual(expected);
    }
    if (browserName === 'chromium') {
      await context.setOffline(true);
      await page.reload();
      await waitState(page, 'player');
      expect(await moves(page)).toEqual(['e4', 'e5']);
    }
  } finally {
    server?.kill();
    rmSync(dir, { recursive: true, force: true });
  }
});
