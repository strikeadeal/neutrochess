// Review screenshots for pass-and-play (DECISIONS §21): the start flow, mid-game for each player, a handover (the board
// mid-turn), check, checkmate, the result card and the review, in both views, at iPhone SE and Pro Max sizes.
// Chromium stills at device scale 2 (Playwright's WebKit screenshots flatten 3D: see VERIFICATION.md). Dev-only;
// output goes to review/duo/ (never shipped: the build copies only src/).
//   node tools/serve.mjs 4175 &
//   node tools/duo-shots.mjs [outDir]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] || 'review/duo';
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });
const PHONES = [{ name: 'se', width: 375, height: 667, safe: '20,0' }, { name: 'promax', width: 430, height: 932, safe: '59,34' }];
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const env = (schema, data) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const duo = (moves, extra = {}) => ({ id: 'shot' + Math.random().toString(36).slice(2, 6), mode: 'duo', players: { w: 'Alice', b: 'Bob' }, chose: 'w', fen: START, moves, result: null, hints: 0, undos: 0, hintsBy: [0, 0], undosBy: [0, 0], startedAt: Date.UTC(2026, 10, 30), endedAt: null, ...extra });
const ITALIAN = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'];

const sqC = async (p, n) => { const b = await p.locator(`#squares .sq[aria-label="${n}"], #squares .sq[aria-label^="${n},"]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const tap = async (p, n) => p.mouse.click(...(await sqC(p, n)));
const settle = (p) => p.waitForFunction(() => window.__nc && window.__nc.facing(), null, { timeout: 10000 }).then(() => p.waitForTimeout(500));

// [file name, seeded game (null: none), action]
const MOMENTS = [
  ['01-home-two-players', null, async (p) => { await p.click('#mode-pick [data-mode="duo"]'); await p.fill('#name-1', 'Alice'); await p.fill('#name-2', 'Bob'); await p.locator('#name-2').blur(); }],
  ['02-start', null, async (p) => { await p.click('#mode-pick [data-mode="duo"]'); await p.fill('#name-1', 'Alice'); await p.fill('#name-2', 'Bob'); await p.click('#play'); await p.waitForTimeout(1300); }],
  ['03-white-to-move', duo(ITALIAN), settle],
  ['04-handover-mid-turn', duo(ITALIAN.slice(0, 4)), async (p, v) => {
    await settle(p); await tap(p, 'f1'); await tap(p, 'c4');
    await p.waitForFunction(() => document.getElementById('board').classList.contains('spinning'), null, { timeout: 5000 });
    await p.waitForTimeout(v === '3d' ? 300 : 170);
  }],
  ['05-black-to-move', duo(ITALIAN.slice(0, 5)), settle],
  ['06-check', duo(['e2e4', 'f7f5', 'd1h5']), settle],
  ['07-checkmate', duo(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6']), async (p) => { await settle(p); await tap(p, 'h5'); await tap(p, 'f7'); await p.waitForTimeout(1700); }],
  ['08-result-card', duo(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6']), async (p) => {
    await settle(p); await tap(p, 'h5'); await tap(p, 'f7');
    await p.waitForFunction(() => /Accuracy/.test(document.getElementById('over-marks').textContent), null, { timeout: 60000 }); await p.waitForTimeout(400);
  }],
  ['09-review-report', duo(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6']), async (p) => {
    await settle(p); await tap(p, 'h5'); await tap(p, 'f7');
    await p.waitForFunction(() => /Accuracy/.test(document.getElementById('over-marks').textContent), null, { timeout: 60000 });
    await p.click('#over-review'); await p.waitForTimeout(500);
  }],
  ['10-review-key-moment', duo(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6']), async (p) => {
    await settle(p); await tap(p, 'h5'); await tap(p, 'f7');
    await p.waitForFunction(() => /Accuracy/.test(document.getElementById('over-marks').textContent), null, { timeout: 60000 });
    await p.click('#over-review'); await p.waitForTimeout(350); await p.click('#report-start'); await p.waitForTimeout(700);
  }],
  ['11-end-sheet', duo(ITALIAN), async (p) => { await settle(p); await p.click('#btn-resign'); await p.waitForTimeout(450); }],
];

const browser = await chromium.launch();
for (const ph of PHONES) {
  for (const v of ['3d', '2d']) {
    for (const [name, game, action] of MOMENTS) {
      const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear();
        ${game ? `localStorage.setItem('neutrochess:v1:game', ${JSON.stringify(env(2, game))});` : ''}
        localStorage.setItem('neutrochess:v1:settings', ${JSON.stringify(env(1, { sound: false, mode: 'duo' }))});
        localStorage.setItem('neutrochess:v1:view', ${JSON.stringify(env(1, { view: v }))}); }`);
      await page.goto(`${base}?debugsafe=${ph.safe}`);
      await page.waitForTimeout(900);
      await action(page, v);
      await page.screenshot({ path: `${out}/${ph.name}-${v}-${name}.jpg`, type: 'jpeg', quality: 82 });
      await ctx.close();
      console.log(`${ph.name} ${v} ${name}`);
    }
  }
}
await browser.close();
