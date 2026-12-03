import { expect } from '@playwright/test';

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function savedGame(extra = {}) {
  return {
    id: 'g-' + Math.random().toString(36).slice(2), opp: 'pip', color: 'w', chose: 'w', fen: START, moves: [], result: null,
    hints: 0, undos: 0, startedAt: Date.now(), endedAt: null, ...extra,
  };
}

// Seed localStorage before the app boots (only on the first navigation of this page).
export async function seed(page, game, extra = {}) {
  await page.addInitScript(([g, ex]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    if (g) localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: g.mode === 'duo' ? 2 : 1, rev: 1, tab: 'seed', at: 0, data: g })); // two-player games are schema 2
    for (const [k, v] of Object.entries(ex)) localStorage.setItem(k, v);
  }, [game, extra]);
}

export const sq = (page, name) => page.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`);

export async function tap(page, name) {
  await sq(page, name).click();
}

export async function move(page, from, to) {
  await tap(page, from);
  await tap(page, to);
}

export const state = (page) => page.evaluate(() => document.body.dataset.state);
export async function waitState(page, s, timeout = 60000) {
  await page.waitForFunction((want) => [].concat(want).includes(document.body.dataset.state), s, { timeout });
}
export const moves = (page) => page.locator('#moves .san span').allTextContents();
export const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game') || 'null'));

// Home's set-up screen for a way to play (DECISIONS §24): from the Play hub, another tab, or the other set-up screen.
export async function openSetup(page, mode = 'solo') {
  await expect(page.locator('#home')).toHaveClass(/open/);
  if (await page.locator('#tab-play').getAttribute('aria-selected') !== 'true') await page.click('#tab-play');
  const want = mode === 'duo' ? '#duo-setup' : '#solo-setup';
  if (!(await page.locator('#page-play').evaluate((e) => e.classList.contains('pushed')))) await page.click(mode === 'duo' ? '#go-duo' : '#go-solo');
  else if (await page.locator(want).isHidden()) await page.click(mode === 'duo' ? '#to-duo' : '#to-solo');
  await expect(page.locator(want)).toBeVisible();
}
export const colourButton = (page, color) => page.locator(`#color-pick [aria-label="${color}"]`);

export async function startGame(page, opp = 'Pip', color = 'White') {
  await openSetup(page, 'solo');
  await page.locator('.opp-card', { hasText: opp }).click();
  await colourButton(page, color).click();
  await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
}

// A two-player game (DECISIONS §21), as the app saves it.
export function duoGame(extra = {}) {
  return {
    id: 'd-' + Math.random().toString(36).slice(2), mode: 'duo', players: { w: '', b: '' }, chose: 'w', fen: START, moves: [], result: null,
    hints: 0, undos: 0, hintsBy: [0, 0], undosBy: [0, 0], startedAt: Date.now(), endedAt: null, ...extra,
  };
}
