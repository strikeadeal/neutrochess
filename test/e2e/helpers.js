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

export async function startGame(page, opp = 'Pip', color = 'White') {
  await expect(page.locator('#home')).toHaveClass(/open/);
  await page.click('#tab-solo'); // the Computer module (§37)
  await page.locator('.opp-card', { hasText: opp }).click();
  await page.locator('#color-pick button', { hasText: color }).click();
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

// Layout checks, shared by Home (home.spec.js) and Story (story.spec.js).
// Every control in the given screen that's on screen: taps at its centre land on it (nothing invisible covers it), and
// it's at least 44 x 44 px.
export async function reachable(page, root) {
  const bad = await page.evaluate((sel) => [...document.querySelector(sel).querySelectorAll('button, input, select, summary, [role="tab"]')].filter((b) => {
    const r = b.getBoundingClientRect();
    const mid = r.top + r.height / 2, box = b.closest('.screen-scroll')?.getBoundingClientRect();
    if (!r.width || !r.height || b.closest('[hidden]') || mid < 0 || r.top > innerHeight || (box && mid < box.top)) return false; // scrolled out of view (of the window, or above its screen's scrolling part, under the header)
    if (b.matches('input[type="checkbox"]')) return false; // a switch: its whole row is the target (checked below)
    const cx = r.left + r.width / 2, cy = Math.min(r.top + r.height / 2, innerHeight - 1);
    const hit = document.elementFromPoint(cx, cy), covered = !(b.contains(hit) || (b.labels && [...b.labels].some((l) => l.contains(hit))));
    const f = document.querySelector(sel).querySelector('.home-foot') || document.querySelector('.home-foot'), fr = f && f.getBoundingClientRect(), under = !!f && !f.contains(b) && cy >= fr.top && f.closest('.open'); // scrolled under the start bar: not a fault
    return (covered && !under) || r.height < 43.5 || r.width < 43.5;
  }).map((b) => { const r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + r.height / 2, innerHeight - 1)); return `${b.id || b.textContent.trim().slice(0, 20)} (${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top)}; under the finger: ${h ? h.id || h.className || h.tagName : 'nothing'})`; }), root);
  expect(bad, `controls in ${root} are reachable and at least 44 px`).toEqual([]);
}
// Nothing scrolls sideways or clips its text.
export async function noClipping(page, root) {
  const bad = await page.evaluate((sel) => {
    const el = document.querySelector(sel), out = [];
    for (const n of [el, ...el.querySelectorAll('*')]) {
      if (!n.getClientRects().length || n.closest('[hidden]') || n.closest('svg') || n.closest('.thumb') || n.closest('.sr-only')) continue;
      const cs = getComputedStyle(n);
      if (n.scrollWidth > n.clientWidth + 1 && cs.overflowX !== 'visible' && !n.matches('.moves, select')) out.push(`${n.id || n.className || n.tagName} ${n.scrollWidth}>${n.clientWidth}`);
      if (n.children.length === 0 && n.textContent.trim()) { // text stays inside the screen, and inside its own control
        const r = n.getBoundingClientRect(), p = el.getBoundingClientRect(), c = n.closest('button, label, [role="tab"], select, summary');
        if (r.right > p.right + 1 || r.left < p.left - 1) out.push(`${n.textContent.trim().slice(0, 20)} outside`);
        else if (c && c !== n) { const q = c.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) out.push(`${n.textContent.trim().slice(0, 20)} spills out of its control`); }
      }
    }
    return out;
  }, root);
  expect(bad, `nothing in ${root} clips or overflows sideways`).toEqual([]);
}
