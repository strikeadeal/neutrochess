// Review screenshots for the Home redesign (DECISIONS §24): every Home screen and state, at iPhone SE, 393x852 and
// Pro Max sizes, with normal and large text, in real WebKit (Playwright's WebKit; Home is flat, so its screenshots are
// exact. Moments that show the 3D board are also taken in Chromium, whose stills keep perspective).
// Dev-only; output goes to review/home-v2/ (never shipped: the build copies only src/).
//   node tools/build.mjs && node tools/serve.mjs 4175 &
//   node tools/home-shots.mjs [--before] [--browser=webkit|chromium] [--out=review/home-v2/after] [--only=name]
// --before captures §23's Home (the build before this redesign, served on BASE_URL) with its own selectors.
import { webkit, chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const before = process.argv.includes('--before');
const engine = arg('browser', 'webkit');
const out = arg('out', before ? 'review/home-v2/before' : 'review/home-v2/after');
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
const base4 = { records: env({ games: recs }), 'duo-records': env({ games: duoRecs }), puzzles: env(progress) };

// Seeds: what is saved when the app opens.
const SEEDS = {
  fresh: {},
  returning: { ...base4, settings: env(settings({})) },
  midgame: { ...base4, game: env(game), settings: env(settings({})) },
  midgame2d: { ...base4, game: env(game), settings: env(settings({ theme: 'walnut' })), view: env({ view: '2d' }) },
  // A game and a puzzle in progress, Neutro, random colour, 2D.
  both: { ...base4, game: env({ ...game, opp: 'neutro', color: 'b', chose: 'r' }), puzzle: env(puzzle), settings: env(settings({ opp: 'neutro', color: 'r' })), view: env({ view: '2d' }) },
  midpuzzle: { ...base4, game: env(game), puzzle: env(puzzle), settings: env(settings({ mode: 'puzzle' })) },
  lastgame: { ...base4, game: env({ ...game, result: { result: '0-1', reason: 'resign' }, endedAt: T0 + 1e6 }), settings: env(settings({})) },
};

const wait = (p, ms = 450) => p.waitForTimeout(ms);
const optionsSheet = async (p) => { await p.click('#btn-options'); await wait(p); };
const OPPS = ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko', 'ofori', 'neutro'];

// [file, seed, action]: §23's Home (before) and this one (after). The same number is the same state.
const BEFORE = [
  ['01-first-launch', 'fresh', async () => {}],
  ['03-computer', 'returning', async () => {}],
  ['04-computer-scrolled', 'returning', async (p) => { await p.locator('#home .screen-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 200); }],
  ...OPPS.map((id, i) => [`05-opponent-${i + 1}-${id}`, 'returning', async (p) => { await p.click(`.opp-card[data-opp="${id}"]`); await wait(p, 200); }]),
  ['06-computer-game-in-progress', 'midgame', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['08-two-players', 'returning', async (p) => { await p.click('#mode-pick [data-mode="duo"]'); await wait(p, 200); }],
  ['09-puzzles', 'returning', async (p) => { await p.click('#mode-pick [data-mode="puzzle"]'); await wait(p, 200); }],
  ['10-puzzles-puzzle-in-progress', 'midpuzzle', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['11-records', 'returning', async (p) => { await p.click('#go-records'); await wait(p); }],
  ['12-records-empty', 'fresh', async (p) => { await p.click('#go-records'); await wait(p); }],
  ['13-settings', 'returning', async (p) => { await p.click('#go-settings'); await wait(p); }],
  ['14-game-in-progress', 'midgame', async () => {}],
  ['15-puzzle-in-progress', 'midpuzzle', async () => {}],
  ['16-in-game-options-sheet', 'midgame', async (p) => { await optionsSheet(p); }],
  ['17-in-game-options-sheet-scrolled', 'midgame', async (p) => { await optionsSheet(p); await p.locator('#sheet-options').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 200); }],
  ['19-last-game', 'lastgame', async () => {}],
  ['20-2d-home-both-in-progress', 'both', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['21-2d-in-game-options-sheet', 'both', async (p) => { await optionsSheet(p); }],
];
const AFTER = [
  ['01-first-launch', 'fresh', async () => {}],
  ['02-hub-returning', 'returning', async (p) => { await p.click('#setup-back'); await wait(p); }],
  ['03-computer', 'returning', async () => {}],
  ['04-computer-scrolled', 'returning', async (p) => { await p.locator('#setup-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 200); }],
  ...OPPS.map((id, i) => [`05-opponent-${i + 1}-${id}`, 'returning', async (p) => { await p.click(`.opp-card[data-opp="${id}"]`); await wait(p, 200); await p.locator('#setup-scroll').evaluate((e) => { e.scrollTop = 0; }); await wait(p, 100); }]),
  ['06-computer-game-in-progress', 'midgame', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['07-options-sheet', 'returning', async (p) => { await p.click('#solo-options'); await wait(p); }],
  ['08-two-players', 'returning', async (p) => { await p.click('#to-duo'); await wait(p); }],
  ['09-puzzles', 'returning', async (p) => { await p.click('#tab-puzzles'); await wait(p, 300); }],
  ['10-puzzles-puzzle-in-progress', 'midpuzzle', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
  ['11-records', 'returning', async (p) => { await p.click('#tab-records'); await wait(p); }],
  ['12-records-empty', 'fresh', async (p) => { await p.click('#tab-records'); await wait(p); }],
  ['13-settings', 'returning', async (p) => { await p.click('#tab-settings'); await wait(p); }],
  ['14-game-in-progress', 'midgame', async () => {}],
  ['15-puzzle-in-progress', 'midpuzzle', async () => {}],
  ['16-in-game-options-sheet', 'midgame', async (p) => { await optionsSheet(p); }],
  ['17-in-game-options-sheet-scrolled', 'midgame', async (p) => { await optionsSheet(p); await p.locator('#sheet-options').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 200); }],
  ['18-hub-game-in-progress', 'midgame', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); await p.click('#tab-play'); await wait(p); }],
  ['19-last-game', 'lastgame', async () => {}],
  ['20-2d-home-both-in-progress', 'both', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); await p.click('#tab-play'); await wait(p); }],
  ['21-2d-in-game-options-sheet', 'both', async (p) => { await optionsSheet(p); }],
  ['22-2d-computer', 'midgame2d', async (p) => { await optionsSheet(p); await p.click('#opt-home'); await wait(p); }],
];
const BOARD = /game-in-progress$|puzzle-in-progress$|in-game-options/; // moments with the 3D board on screen

const browser = await (engine === 'chromium' ? chromium : webkit).launch();
for (const ph of PHONES) {
  for (const large of [false, true]) {
    for (const [name, seed, action] of before ? BEFORE : AFTER) {
      if (only && !name.includes(only)) continue;
      if (engine === 'chromium' && !BOARD.test(name)) continue; // Chromium only for the 3D board
      const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: engine === 'chromium' ? true : undefined, hasTouch: true, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const items = Object.entries(SEEDS[seed]).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(v)});`).join('');
      await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); ${items} }`);
      // Large text: iOS's body text at the first accessibility size (AX1, 28 pt) where the page follows Dynamic Type.
      if (large) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }); });
      await page.goto(`${base}?debugsafe=${ph.safe}`);
      await wait(page, 1100);
      await action(page);
      const file = `${out}/${ph.name}${large ? '-large' : ''}-${name}${engine === 'chromium' ? '-chromium' : ''}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 72 });
      await ctx.close();
      console.log(file);
    }
  }
}
await browser.close();
