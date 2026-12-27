// An opponent gives up a lost game (DECISIONS.md#resigns): in Computer, in Story and after Undo, then everything that
// follows from it. The game is one Tomasz lost against himself, a rook and a queen down for six of his turns, as long as he
// ever holds on. By its id he's willing, and every reply he has at the end leaves him lost with no quick mate in sight.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState, stored } from './helpers.js';
import { RUNGS } from '../../src/story.js';

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const MOVES = 'e2e4 c7c6 g1f3 d7d5 b1c3 c8g4 h2h3 g4f3 d1f3 e7e6 f1e2 h7h6 g2g4 d8f6 f3e3 f6h4 e4d5 c6d5 c3d5 b8c6 d5c7 e8d8 c7a8 g8f6 e3g3 g7g6 g3h4 g6g5 h4g3 f6d5 c2c4 d5f4 b2b3 f8c5 c1b2 h8f8'.split(' ');
const lost = (extra = {}) => savedGame({ id: 't11', opp: 'tomasz', moves: MOVES, ...extra });
const SETTINGS = { [`${K}settings`]: env({ sound: false, opp: 'tomasz' }) };
const heard = (page) => page.addInitScript(() => { // everything VoiceOver is told
  window.__heard = [];
  document.addEventListener('DOMContentLoaded', () => { for (const el of document.querySelectorAll('[aria-live]')) new MutationObserver(() => { if (el.textContent.trim()) window.__heard.push(el.textContent.trim()); }).observe(el, { childList: true, characterData: true, subtree: true }); });
});
const card = async (page) => {
  await expect(page.locator('#sheet-over')).toHaveClass(/open/, { timeout: 30000 });
  await expect(page.locator('#over-title')).toHaveText('You won');
  await expect(page.locator('#over-reason')).toHaveText('Tomasz resigned.');
  await expect(page.locator('#over-say')).toHaveText('Impressive. You earned that.'); // his losing line, not his winning one
};
const data = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null')?.data, K + key);

test('Computer: Tomasz resigns; the card, the review, Records, the reopened game, its PGN and a rematch', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await heard(page);
  await page.addInitScript(() => { navigator.share = undefined; navigator.clipboard.writeText = async (t) => { window.__copied = t; }; });
  await seed(page, lost(), SETTINGS);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'a8', 'b6');
  await waitState(page, 'over');
  await expect(page.locator('#status')).toHaveText('Tomasz resigned');
  expect((await stored(page)).data.result).toEqual({ result: '1-0', reason: 'resign' });
  expect((await stored(page)).data.moves).toHaveLength(37); // he gave up instead of moving
  await card(page);
  await expect.poll(() => page.evaluate(() => window.__heard.join(' | '))).toContain('Tomasz resigned. You won.');
  expect((await data(page, 'records')).games.t11).toMatchObject({ opp: 'tomasz', res: 'win', plies: 37 });
  await page.click('#over-share');
  await expect.poll(() => page.evaluate(() => window.__copied)).toBeTruthy();
  const text = (await page.evaluate(() => window.__copied)).replace(/\s+/g, ' ');
  expect(text).toContain('[Result "1-0"]');
  expect(text).toContain('{You won, by resignation.} 1-0');
  await page.click('#over-review');
  await expect(page.locator('#sheet-over')).not.toHaveClass(/open/);
  await expect(page.locator('#sheet-report')).toHaveClass(/open/);
  await page.click('#report-start', { timeout: 60000 });
  await expect(page.locator('#return-live')).toBeVisible();
  await page.reload();
  await page.click('#go-records');
  const row = page.locator('#records-body .past').first();
  await expect(row).toContainText('You won');
  await row.click();
  await card(page);
  await page.click('#over-rematch');
  await waitState(page, 'player');
  expect((await stored(page)).data).toMatchObject({ opp: 'tomasz', moves: [], result: null });
  expect(errors).toEqual([]);
});

test('Undo takes the resignation back, and the win out of Records; Tomasz plays on', async ({ page }) => {
  await seed(page, lost(), SETTINGS);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'a8', 'b6');
  await card(page);
  await page.click('#over-board');
  await page.click('#btn-undo');
  await waitState(page, 'player');
  expect((await stored(page)).data).toMatchObject({ result: null, undos: 1 });
  expect((await data(page, 'records')).games.t11).toBeUndefined();
  await move(page, 'a8', 'b6');
  await waitState(page, 'player');
  expect((await stored(page)).data.moves).toHaveLength(38); // he answers this time
});

test('Story: his resignation moves you up the ladder', async ({ page }) => {
  const n = RUNGS.findIndex((r) => r.id === 'tomasz'), seen = { prologue: 1 }, beaten = {};
  RUNGS.slice(0, n + 1).forEach((r, i) => { seen[`intro:${r.id}`] = 1; seen[`ch:${r.ch}`] = 1; if (i < n) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}` }; seen[`onward:${r.id}`] = 1; } });
  await seed(page, null, { ...SETTINGS, [`${K}story`]: env({ beaten, seen, last: 'b' }), [`${K}story-game`]: env(lost({ mode: 'story', feedback: false }), 3) });
  await page.goto('./');
  await page.click('#continue-story');
  await waitState(page, 'player');
  await move(page, 'a8', 'b6');
  await card(page);
  await expect(page.locator('#over-rematch')).toHaveText('Continue');
  expect((await data(page, 'story')).beaten.tomasz).toMatchObject({ gid: 't11' });
  expect((await data(page, 'records')).games.t11).toMatchObject({ res: 'win', story: true });
});

test('a sheet or Home over the board: the result waits underneath, and nothing opens over it', async ({ page }) => {
  await seed(page, lost(), SETTINGS);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'a8', 'b6');
  await page.click('.actions button >> nth=0');
  await page.click('#opt-home');
  await waitState(page, 'over');
  await page.waitForTimeout(1200);
  await expect(page.locator('#sheet-over')).not.toHaveClass(/open/);
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Last game. You v Tomasz. You won · 19 moves.');
  await page.click('#continue-game');
  await expect(page.locator('#status')).toHaveText('Tomasz resigned');
  await expect(page.locator('#sheet-over')).not.toHaveClass(/open/);
  await page.click('#show-result');
  await card(page);
});

test('your own resignation says so, and he keeps his winning line', async ({ page }) => {
  await seed(page, lost(), SETTINGS);
  await page.goto('./');
  await waitState(page, 'player');
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#over-title')).toHaveText('You lost');
  await expect(page.locator('#over-reason')).toHaveText('You resigned against Tomasz.');
  await expect(page.locator('#over-say')).toHaveText('No hurry. Same time tomorrow?');
});

test('a game from a set position is never given up: it’s practice (Play here)', async ({ page }) => {
  await seed(page, lost({ from: { by: 'play', ply: 2 } }), SETTINGS);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'a8', 'b6');
  await waitState(page, 'player');
  expect((await stored(page)).data).toMatchObject({ result: null });
});
