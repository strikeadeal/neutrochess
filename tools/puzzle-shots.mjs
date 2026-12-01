// Review screenshots for puzzles (DECISIONS §22): Home's Puzzles tab, a puzzle as it opens, a right move, a wrong move,
// a hint, the solved result and a move the engine accepted, in both views, at iPhone SE and Pro Max sizes. Chromium
// stills at device scale 2 (Playwright's WebKit screenshots flatten 3D: see VERIFICATION.md). Dev-only; output goes to
// review/puzzles/ (never shipped: the build copies only src/).
//   node tools/serve.mjs 4175 &
//   node tools/puzzle-shots.mjs [outDir]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] || 'review/puzzles';
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });
const PHONES = [{ name: 'se', width: 375, height: 667, safe: '20,0' }, { name: 'promax', width: 430, height: 932, safe: '59,34' }];
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
// A real puzzle (Lichess Pkr3J, CC0): White mates in 3 on the back rank.
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 451, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
// Crafted: a rook up, Black's queen drops; Qxd5 is as good as the line's Rxd5.
const H = { id: 'THANG', fen: '6k1/5ppp/2q5/R7/8/8/5PPP/3Q2K1 b - - 0 1', line: ['c6d5', 'a5d5'], rating: 1020, themes: ['crushing', 'hangingPiece'] };
const save = (p) => ({ id: 'shot-' + p.id, mode: 'puzzle', color: 'w', fen: p.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
  pz: { id: p.id, line: p.line, rating: p.rating, themes: p.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } });
// Some progress, so Home and the result show real numbers: 14 puzzles, the last four solved cleanly.
const att = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`x${i}`, [Date.UTC(2026, 10, 20, i), i === 3 || i === 7 || i === 9 ? 0 : 1, 1050 + i * 25]]));
const progress = { att, daily: { '2026-11-29': 1, '2026-11-30': 1 } };

const sqC = async (p, n) => { const b = await p.locator(`#squares .sq[aria-label="${n}"], #squares .sq[aria-label^="${n},"]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const tap = async (p, n) => p.mouse.click(...(await sqC(p, n)));
const yours = (p) => p.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 10000 });

// [file name, seeded puzzle (null: Home), action]
const MOMENTS = [
  ['01-home', null, async (p) => { await p.waitForTimeout(400); }],
  ['02-puzzle', P, async (p) => { await yours(p); await p.waitForTimeout(500); }],
  ['03-correct', P, async (p) => { await yours(p); await tap(p, 'c1'); await tap(p, 'c8'); await p.waitForTimeout(420); }],
  ['04-wrong', P, async (p) => { await yours(p); await tap(p, 'g4'); await tap(p, 'g5'); await p.waitForSelector('.sq.pz-no', { timeout: 5000 }); await p.waitForTimeout(250); }],
  ['05-hint', P, async (p) => { await yours(p); for (let i = 0; i < 3; i++) await p.click('#btn-hint'); await p.waitForTimeout(300); }],
  ['06-solved', P, async (p) => {
    for (const [a, b] of [['c1', 'c8'], ['c8', 'd8'], ['d8', 'e8']]) { await yours(p); await tap(p, a); await tap(p, b); }
    await p.waitForTimeout(1600);
  }],
  ['07-also-good', H, async (p) => { await yours(p); await tap(p, 'd1'); await tap(p, 'd5'); await p.waitForFunction(() => /Solved/.test(document.getElementById('feedback').textContent), null, { timeout: 5000 }); await p.waitForTimeout(900); }],
];

const browser = await chromium.launch();
for (const ph of PHONES) {
  for (const v of ['3d', '2d']) {
    for (const [name, puzzle, action] of MOMENTS) {
      const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear();
        ${puzzle ? `localStorage.setItem('neutrochess:v1:puzzle', ${JSON.stringify(env(save(puzzle)))});` : ''}
        localStorage.setItem('neutrochess:v1:puzzles', ${JSON.stringify(env(progress))});
        localStorage.setItem('neutrochess:v1:settings', ${JSON.stringify(env({ sound: false, mode: 'puzzle', ptheme: 'any', pdiff: 'normal' }))});
        localStorage.setItem('neutrochess:v1:view', ${JSON.stringify(env({ view: v }))}); }`);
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
