// Recent games (DECISIONS.md#history, REVIEW.md December rank 1): every finished game is kept, with its review scores once
// they're checked, and reopens from Records into the same review. A reopened game is history: it never replaces the game
// in progress, never changes records or Story progress, and isn't saved.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, stored } from './helpers.js';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
// 2...Qg5?? hangs the queen; 3.a3? lets it go (try.spec.js). White, the player, resigns next.
const QUEEN = ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'];
const san = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);
const history = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:history') || 'null')?.data.games ?? {});
const raw = (page, keys) => page.evaluate((ks) => ks.map((k) => localStorage.getItem('neutrochess:v1:' + k)), keys);

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

async function resignQueenGame(page, chose = 'w') {
  const g = savedGame({ opp: 'ofori', moves: QUEEN, chose });
  await seed(page, g, SOUND_OFF);
  await page.goto('./'); // a game in progress: launch opens it
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  return g.id;
}
// The check is done (accuracy, and Try again's confirmation of 3.a3) and kept with the game.
const kept = (page, id) => expect.poll(async () => (await history(page))[id]?.s?.checked?.['5'] !== undefined, { timeout: 60000 }).toBe(true);

test('a finished game is kept with its check, and reopens from Records in review without touching the game in progress', async ({ page }) => {
  const id = await resignQueenGame(page);
  await kept(page, id);
  const h = (await history(page))[id];
  expect(h.g.moves).toEqual(QUEEN);
  expect(h.s.evals).toHaveLength(QUEEN.length + 1);

  // A relaunch: the last game's review is back at once, not checked again.
  await page.reload();
  await page.click('#continue-game');
  await page.click('#show-result');
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: you \d+\.\d%, Dr\. Ofori \d+\.\d%\.$/, { timeout: 1000 });

  // A new game, under way.
  await page.click('#over-rematch');
  await move(page, 'e2', 'e4');
  await expect.poll(async () => (await stored(page))?.data.moves.length, { timeout: 30000 }).toBe(2);
  const live = await stored(page), before = await raw(page, ['game', 'records', 'history', 'story']);

  // Records lists the resigned game; it opens on the result card, its review ready.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#go-records');
  const row = page.locator('#records-body .past').first();
  await expect(row).toHaveAttribute('aria-label', /^Your game against Dr\. Ofori: You lost, 3 moves, .+\.$/);
  await row.click();
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-title')).toHaveText('You lost');
  await expect(page.locator('#over-marks')).toHaveText(/^Accuracy: you \d+\.\d%/, { timeout: 1000 });
  await page.click('#over-board');
  await expect(page.locator('#btn-undo')).toBeHidden(); // history: nothing to take back
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // back from the background: the stored game stays stored
  await expect(page.locator('#moves .san')).toHaveCount(QUEEN.length);
  await san(page, 5).click();
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 1000 }); // confirmed before, not checked again
  await page.click('#btn-try');
  await expect(page.locator('#opp-say')).toHaveText('Find a better move than a3.');
  await san(page, 5).click(); // ends the try

  // Play here would replace the game in progress: it asks first.
  await page.click('#btn-here');
  await expect(page.locator('#sheet-abandon')).toHaveClass(/open/);
  await page.locator('#sheet-abandon [data-close]').click();
  expect(await raw(page, ['game', 'records', 'history', 'story'])).toEqual(before);

  // Home's Continue brings the game in progress back, as it was.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#continue-game'); // Home's featured row: the game in progress
  await expect(page.locator('#moves .san')).toHaveCount(2);
  expect((await stored(page)).data.id).toBe(live.data.id);
  expect(await raw(page, ['game', 'records', 'history', 'story'])).toEqual(before);
});

test('Undo after the game takes it out of Recent games until it ends again', async ({ page }) => {
  const id = await resignQueenGame(page);
  await expect.poll(async () => !!(await history(page))[id]).toBe(true);
  await page.click('#over-board');
  await page.click('#btn-undo');
  await expect.poll(async () => !!(await history(page))[id]).toBe(false);
  await page.click('#btn-options');
  await page.click('#opt-records');
  await expect(page.locator('#records-body .past')).toHaveCount(0);
  await expect(page.locator('#records-body')).toContainText('Your finished games show here');
});

test('a reopened Story game changes nothing: no ladder, record or save, and no Rematch', async ({ page }) => {
  const g = savedGame({ mode: 'story', opp: 'pip', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], color: 'b', chose: 'b', result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() - 86400000 });
  const hist = { schema: 1, rev: 1, tab: 'seed', at: 0, data: { games: { [g.id]: { at: g.endedAt, g } } } };
  await seed(page, null, { ...SOUND_OFF, 'neutrochess:v1:history': JSON.stringify(hist) });
  await page.goto('./');
  const keys = ['game', 'story-game', 'story', 'records', 'history'], before = await raw(page, keys);
  await page.click('#go-records');
  await page.locator('#records-body .past').first().click();
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-title')).toHaveText('You won');
  await expect(page.locator('#over-rematch')).toBeHidden(); // the ladder has moved on: The ladder says what's next
  await expect(page.locator('#over-new')).toHaveText('The ladder');
  await page.click('#over-board');
  await page.reload(); // nothing was saved: launch opens Home, with no game to continue
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#continue-game')).toBeHidden();
  expect(await raw(page, keys)).toEqual(before);
});

test('Try again explains the wait and checks the first mistake before the last position', async ({ page }) => {
  // Hold the actual comparison at the worker boundary so even a fast machine shows the waiting state.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (line, ...args) {
      if (typeof line === 'string' && line.includes('searchmoves') && !window.releaseCheck) {
        window.releaseCheck = () => post.call(this, line, ...args);
      } else post.call(this, line, ...args);
    };
  });
  const id = await resignQueenGame(page);
  await page.click('#over-board');
  await san(page, 5).click();
  await page.waitForFunction(() => !!window.releaseCheck);
  const button = page.locator('#btn-try');
  await expect(button).toBeDisabled();
  await expect(button).toHaveAccessibleName('Try again, checking this move');
  await expect(button).toContainText('Checking…');
  const order = await page.evaluate(() => {
    const requests = window.__asks.map(r => r.opts.judge ? 'judge' : 'score');
    window.releaseCheck();
    return requests;
  });
  expect(order.indexOf('judge')).toBeLessThan(order.lastIndexOf('score'));
  await expect(button).toBeEnabled({ timeout: 15000 });
  await expect(button).toHaveAccessibleName('Try again');
  await kept(page, id);
  await page.reload();
  await page.click('#continue-game');
  await san(page, 5).click();
  await expect(button).toBeEnabled();
  expect(await page.evaluate(() => window.__asks || [])).toEqual([]);
});

test('Undo, another tab finishing a different line and Play here cannot reuse the old check', async ({ page, context }) => {
  const id = await resignQueenGame(page);
  await kept(page, id);
  const old = await raw(page, ['history']);
  await page.click('#over-board');
  await page.click('#btn-undo');
  await expect(page.locator('#review-score')).toBeEmpty();
  await expect(page.locator('#btn-try')).toBeHidden();
  const other = await context.newPage();
  await other.goto('./');
  // The other tab finishes a different six-ply game under the same id. Even an old history
  // snapshot left behind must not supply 3.a3's check to 3.Bc4.
  await other.evaluate(([snapshot]) => {
    const key = 'neutrochess:v1:game', env = JSON.parse(localStorage.getItem(key));
    env.data.moves = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'];
    env.data.result = { result: '0-1', reason: 'resign' };
    env.data.endedAt = Date.now();
    env.rev++;
    env.tab = 'other';
    localStorage.setItem('neutrochess:v1:history', snapshot);
    localStorage.setItem(key, JSON.stringify(env));
  }, old);
  await expect(san(page, 5)).toContainText('Bc4');
  await san(page, 5).click();
  await expect(page.locator('#btn-try')).toBeDisabled();
  await expect(san(page, 5)).toHaveAttribute('aria-label', /book move|best move|excellent|good|inaccuracy/, { timeout: 30000 });
  await san(page, 4).click();
  await page.click('#btn-here');
  expect((await stored(page)).data.id).not.toBe(id);
  await expect(page.locator('#review-score')).toBeEmpty();
  await expect(page.locator('#btn-try')).toBeHidden();
});

for (const release of ['b73a20f', 'd1220f1', 'cfcf87d']) test(`${release} reopens the saved check and keeps history intact`, async ({ page, context }) => {
  const random = release === 'cfcf87d';
  const id = await resignQueenGame(page, random ? 'r' : 'w');
  await kept(page, id);
  const snapshot = await page.evaluate(() => ({ ...localStorage }));
  const dir = mkdtempSync(join(tmpdir(), 'nc-before-check-'));
  const url = 'http://localhost:4185/neutrochess/';
  let server;
  try {
    execSync(`git archive ${release} src tools | tar -x -C ${dir}`);
    execSync(`node ${join(dir, 'tools/build.mjs')}`);
    server = spawn(process.execPath, [join(dir, 'tools/serve.mjs'), '4185'], { stdio: 'ignore' });
    await expect.poll(() => fetch(url).then(r => r.ok, () => false)).toBe(true);
    const old = await context.newPage();
    await old.addInitScript(data => Object.assign(localStorage, data), snapshot);
    await old.goto(url);
    await old.click('#continue-game');
    await san(old, 5).click();
    await expect(old.locator('#btn-try')).toBeEnabled();
    expect(await old.evaluate(() => window.__asks || [])).toEqual([]);
    expect(await raw(old, ['history'])).toEqual([snapshot['neutrochess:v1:history']]);
    await old.close();

    // Carry the same history alongside a live replacement line, saved by this build.
    await page.click('#over-rematch');
    if (random) {
      // The previous game was White. Wait for the computer's first move.
      await expect.poll(async () => (await stored(page)).data.moves.length, { timeout: 30000 }).toBe(1);
    } else {
      await move(page, 'e2', 'e4');
      await expect.poll(async () => (await stored(page)).data.moves.length, { timeout: 30000 }).toBe(2);
      await page.click('#btn-undo');
      await page.click('#btn-hint');
      await expect.poll(async () => (await stored(page)).data.hints, { timeout: 30000 }).toBe(1);
      await move(page, 'd2', 'd4');
      await expect.poll(async () => (await stored(page)).data.moves.length, { timeout: 30000 }).toBe(2);
    }
    const live = await page.evaluate(() => ({ ...localStorage }));
    const resumed = await context.newPage();
    await resumed.addInitScript(data => Object.assign(localStorage, data), live);
    await resumed.goto(url);
    if (random) {
      await expect(resumed.locator('body')).toHaveAttribute('data-state', 'player');
      expect((await stored(resumed)).data).toMatchObject({ color: 'b', chose: 'r', moves: (await stored(page)).data.moves });
    } else expect(await resumed.evaluate(() => window.__nc.pgn())).toContain('Hints: 1, takebacks: 1} 1. d4');
    expect(await raw(resumed, ['history'])).toEqual([snapshot['neutrochess:v1:history']]);
    await resumed.close();
  } finally {
    server?.kill();
    rmSync(dir, { recursive: true, force: true });
  }
});
