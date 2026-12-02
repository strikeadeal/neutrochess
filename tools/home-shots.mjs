// Review screenshots for the Home redesign (DECISIONS §23, §24): every Home state and navigation path, at iPhone SE,
// 393x852 and Pro Max sizes, with normal and large text, in real WebKit (Playwright's WebKit; Home is flat, so its
// screenshots are exact. Moments that show the 3D board are also taken in Chromium, whose stills keep perspective).
// Dev-only; output goes to review/home/ (never shipped: the build copies only src/).
//   node tools/build.mjs && node tools/serve.mjs 4175 &
//   node tools/home-shots.mjs [--before] [--browser=webkit|chromium] [--out=review/home/after]
// --before captures the build from before the redesign (serve it on BASE_URL): the old Home's selectors.
import { webkit, chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const before = process.argv.includes('--before');
const engine = arg('browser', 'webkit');
const out = arg('out', before ? 'review/home/before' : 'review/home/after');
const only = arg('only', '');
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });

const PHONES = [
  { name: 'se', width: 375, height: 667, safe: '20,0' },
  { name: '393', width: 393, height: 852, safe: '59,34' },
  { name: 'promax', width: 430, height: 932, safe: '59,34' },
];
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const T0 = Date.UTC(2026, 10, 20);
// Records against the computer: Pip 5-0-1, Rosa 1-0-0, Priya 1-0-0, Tomasz 1-0-1, Marco 0-0-1.
const recs = {};
const rec = (opp, res, n) => { for (let i = 0; i < n; i++) recs[`${opp}-${res}-${i}`] = { opp, res, color: 'w', plies: 40, at: T0 + Object.keys(recs).length * 3600e3 }; };
rec('pip', 'win', 5); rec('pip', 'loss', 1); rec('rosa', 'win', 1); rec('priya', 'win', 1); rec('tomasz', 'win', 1); rec('tomasz', 'loss', 1); rec('marco', 'loss', 1);
const duoRecs = { d1: { w: 'Alice', b: 'Bob', res: '1-0', reason: 'checkmate', plies: 41, at: T0 }, d2: { w: 'Bob', b: 'Alice', res: '1-0', reason: 'resign', plies: 30, at: T0 + 1e6 }, d3: { w: 'Alice', b: 'Bob', res: '1/2-1/2', reason: 'agreed', plies: 60, at: T0 + 2e6 } };
const att = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`x${i}`, [T0 + i * 3600e3, i === 3 || i === 7 || i === 9 ? 0 : 1, 1050 + i * 25]]));
const progress = { att, daily: { '2026-11-29': 1, '2026-11-30': 1 } };
const game = { id: 'g-shot', opp: 'marco', color: 'w', chose: 'w', fen: START, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'], result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null };
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 451, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const puzzle = { id: 'pz-shot', mode: 'puzzle', color: 'w', fen: P.fen, moves: ['b8b6'], result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null,
  pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } };
const settings = (extra) => ({ sound: false, opp: 'marco', color: 'w', names: ['Alice', 'Bob'], ...extra });

// Seeds: what is saved when the app opens.
const SEEDS = {
  fresh: {},
  returning: { records: env({ games: recs }), 'duo-records': env({ games: duoRecs }), puzzles: env(progress), settings: env(settings({})) },
  midgame: { game: env(game), records: env({ games: recs }), 'duo-records': env({ games: duoRecs }), puzzles: env(progress), settings: env(settings({})) },
  midgame2d: { game: env(game), records: env({ games: recs }), 'duo-records': env({ games: duoRecs }), puzzles: env(progress), settings: env(settings({ theme: 'walnut' })), view: env({ view: '2d' }) },
  // The state in the iPhone screenshots after the first release: a game and a puzzle in progress, Neutro, random colour, 2D.
  both: { game: env({ ...game, opp: 'neutro', color: 'b', chose: 'r' }), puzzle: env(puzzle), records: env({ games: recs }), puzzles: env(progress), settings: env(settings({ opp: 'neutro', color: 'r' })), view: env({ view: '2d' }) },
  midpuzzle: { game: env(game), puzzle: env(puzzle), records: env({ games: recs }), puzzles: env(progress), settings: env(settings({ mode: 'puzzle' })) },
};

const wait = (p, ms = 450) => p.waitForTimeout(ms);
const optionsSheet = async (p) => { await p.click('#btn-options'); await wait(p); };

// [file, seed, action] — the old Home (before) and the new one (after).
const BEFORE = [
  ['01-first-launch', 'fresh', async () => {}],
  ['02-computer-returning', 'returning', async () => {}],
  ['03-computer-scrolled', 'returning', async (p) => { await p.locator('.screen-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 200); }],
  ['04-two-players', 'returning', async (p) => { await p.click('#mode-pick [data-mode="duo"]'); await wait(p, 200); }],
  ['05-puzzles', 'returning', async (p) => { await p.click('#mode-pick [data-mode="puzzle"]'); await wait(p, 200); }],
  ['06-game-in-progress', 'midgame', async () => {}],
  ['07-home-over-game', 'midgame', async (p) => { await optionsSheet(p); await p.click('#opt-new'); await wait(p); }],
  ['08-puzzle-in-progress', 'midpuzzle', async () => {}],
  ['09-home-over-puzzle', 'midpuzzle', async (p) => { await optionsSheet(p); await p.click('#opt-new'); await wait(p); }],
  ['10-options-sheet', 'midgame', async (p) => { await optionsSheet(p); }],
];
const AFTER = [
  ['01-first-launch', 'fresh', async () => {}],
  ['02-computer', 'returning', async () => {}],
  ['03-computer-scrolled', 'returning', async (p) => { await p.locator('#home .screen-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 200); }],
  ['04-two-players', 'returning', async (p) => { await p.click('#mode-pick [data-mode="duo"]'); await wait(p, 200); }],
  ['05-puzzles', 'returning', async (p) => { await p.click('#mode-pick [data-mode="puzzle"]'); await wait(p, 200); }],
  ['06-records', 'returning', async (p) => { await p.click('#go-records'); await wait(p); }],
  ['07-settings', 'returning', async (p) => { await p.click('#go-settings'); await wait(p); }],
  ['08-game-in-progress', 'midgame', async () => {}],
  ['09-home-over-game', 'midgame', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['10-puzzle-in-progress', 'midpuzzle', async () => {}],
  ['11-home-over-puzzle', 'midpuzzle', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['12-options-sheet', 'midgame', async (p) => { await optionsSheet(p); }],
  ['13-options-sheet-scrolled', 'midgame', async (p) => { await optionsSheet(p); await p.locator('#sheet-options').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 200); }],
  ['14-records-from-game', 'midgame', async (p) => { await optionsSheet(p); await p.click('#opt-records'); await wait(p); }],
  ['15-2d-home-over-game', 'midgame2d', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['17-2d-home-both-in-progress', 'both', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['18-2d-options-sheet', 'both', async (p) => { await optionsSheet(p); }],
  ['16-2d-settings', 'midgame2d', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); await p.click('#go-settings'); await wait(p); }],
];
const BOARD = /game-in-progress|puzzle-in-progress|\d-options-sheet|from-game/; // moments with the 3D board on screen

const browser = await (engine === 'chromium' ? chromium : webkit).launch();
for (const ph of PHONES) {
  for (const large of [false, true]) {
    for (const [name, seed, action] of before ? BEFORE : AFTER) {
      if (only && !name.includes(only)) continue;
      if (engine === 'chromium' && !BOARD.test(name)) continue; // Chromium only for the 3D board
      const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: engine === 'chromium' ? true : undefined, hasTouch: true });
      const page = await ctx.newPage();
      const items = Object.entries(SEEDS[seed]).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(v)});`).join('');
      await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); ${items} }`);
      // Large text: iOS's body text at the first accessibility size (AX1, 28 pt) where the page follows Dynamic Type.
      if (large) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }); });
      await page.goto(`${base}?debugsafe=${ph.safe}`);
      await wait(page, 1100);
      await action(page);
      const file = `${out}/${ph.name}${large ? '-large' : ''}-${name}${engine === 'chromium' ? '-chromium' : ''}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
      await ctx.close();
      console.log(file);
    }
  }
}
await browser.close();
