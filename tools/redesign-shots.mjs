// The redesign study's captures: the brief's six screens, from the same seeded saves on main and on each direction.
// Playwright Chromium at 393x852 (iPhone 14 Pro) with its 59/34 pt insets, default and large text (28 px root). Dev-only.
//   node tools/build.mjs && DIST=dist node tools/serve.mjs 4300 &
//   BASE_URL=http://localhost:4300/neutrochess/ node tools/redesign-shots.mjs --out=review/redesign/main [--only=home] [--video]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { RUNGS } from '../src/story.js';
import { COURSES, readLine } from '../src/course.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const out = arg('out', 'review/redesign/main'), only = arg('only', ''), base = process.env.BASE_URL || 'http://localhost:4300/neutrochess/';
const scale = Number(arg('scale', 2)), text = arg('text', 'both'), theme = arg('theme', 'sage');
mkdirSync(out, { recursive: true });

export const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', now = Date.now(), DAY = 864e5, uci = (s) => s.split(' ');
const game = (x) => ({ id: 'g-shot', opp: 'marco', color: 'w', chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, startedAt: now, endedAt: null, feedback: true, evalBar: false, ...x });
const settings = (x) => env({ sound: false, opp: 'marco', color: 'w', feedback: true, evalBar: false, names: ['Alice', 'Bob'], theme, ...x });
// Two captures each, a check answered, and a last move of yours to rate.
export const LIVE = uci('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 f6d5 g5f7 e8f7 d1f3 f7e6 b1c3 c6e7 d2d3 c7c6');
const OPERA = uci('e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8');
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: uci('b8b6 c1c8 f6d8 c8d8 a4e8 d8e8'), rating: 1218, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const puzzle = (moves = ['b8b6']) => env({ id: 'pz-shot', mode: 'puzzle', color: 'w', fen: P.fen, moves, result: null, hints: 0, undos: 0, startedAt: now, endedAt: null,
  pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 3, fb: null } });
const beaten = Object.fromEntries(RUNGS.slice(0, 6).map((r, i) => [r.id, { at: i + 1, gid: `seed-${r.id}`, ladder: RUNGS.length }]));
const seen = { prologue: 1, 'ch:0': 1, 'ch:1': 1, ...Object.fromEntries(RUNGS.slice(0, 7).flatMap((r) => [[`intro:${r.id}`, 1], [`onward:${r.id}`, 1]])) };
const story = env({ beaten, seen, last: 'b' });
const it = COURSES.find((c) => c.id === 'italian'), giuoco = readLine(it, it.lines[0]);
const recs = {}; uci('pip pip rosa marco priya tomasz').forEach((opp, i) => { recs[`w${i}`] = { opp, res: 'win', color: 'w', plies: 40, at: now - (20 - i) * DAY }; });
recs.l0 = { opp: 'marco', res: 'loss', color: 'w', plies: 40, at: now - DAY }; recs.l1 = { opp: 'aiko', res: 'loss', color: 'b', plies: 50, at: now - 2 * DAY };
const lines = {};
for (const [c, n] of [['italian', 3], ['london', 2]]) COURSES.find((x) => x.id === c).lines.slice(0, n).forEach((l) => { lines[`${c}/${l.id}`] = { learnt: now - 9 * DAY, box: 2, due: now - DAY, done: now - 8 * DAY, drills: 3, misses: 1, at: now - 2 * DAY }; });
const att = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`x${i}`, [now - (20 - i) * 36e5, i % 5 === 3 ? 0 : 1, 1050 + i * 20]]));
const CLUB = { records: env({ games: recs }), courses: env({ lines }), story, puzzles: env({ att, daily: {} }), settings: settings() };
export const BUSY = {
  ...CLUB, game: env(game({ moves: LIVE })), puzzle: puzzle(),
  'coach-game': env({ ...game({ id: 'k-shot', opp: 'bea', moves: uci('d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7') }), mode: 'coach', plays: 'marco', hi: 'Good to see you again.', said: {}, slips: [], stop: null, focus: null, eased: null }, 8),
  'story-game': env({ ...game({ id: 's-shot', opp: 'margit', moves: uci('e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5'), feedback: false }), mode: 'story' }, 5),
  course: env({ id: 'c-shot', mode: 'course', color: 'w', fen: giuoco.fen, moves: giuoco.uci.slice(0, 6), result: null, hints: 0, undos: 0, startedAt: now, endedAt: null,
    cs: { course: 'italian', line: it.lines[0].id, kind: 'learn', uci: giuoco.uci, queue: [], help: 0, missed: false, done: false, fb: null } }),
};
const wait = (p, ms = 450) => p.waitForTimeout(ms);
export const tap = async (p, name) => p.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`).click();
const home = async (p) => { if (!await p.locator('#home.open').count()) { await p.click('#btn-options'); await wait(p); await p.click('#opt-home'); await p.waitForSelector('#home.open'); } await wait(p, 900); };
const verdict = async (p) => { await p.waitForSelector('#feedback .kdot', { timeout: 60000 }); await wait(p, 300); };

// [file, saves, what to do once it's open]
const SHOTS = [
  ['01-home-first', {}, async (p) => wait(p, 900)],
  ['02-home-busy', BUSY, home],
  ['03-computer', { ...CLUB }, async (p) => { await p.click('#tab-solo'); await wait(p); }],
  ['04-game', { ...CLUB, game: env(game({ moves: LIVE })) }, verdict],
  ['05-game-selected', { ...CLUB, game: env(game({ moves: LIVE })) }, async (p) => { await verdict(p); await tap(p, 'f3'); await wait(p, 200); }],
  ['06-result', { ...CLUB, game: env(game({ moves: OPERA })) }, async (p) => { await tap(p, 'd1'); await tap(p, 'd8'); await p.waitForSelector('#sheet-over.open', { timeout: 20000 }); await p.waitForFunction(() => /Accuracy|accuracy/.test(document.querySelector('#over-marks').textContent), null, { timeout: 120000 }).catch(() => {}); await wait(p, 600); }],
  ['07-puzzle', { ...CLUB, puzzle: puzzle(), settings: settings({ mode: 'puzzle' }) }, async (p) => wait(p, 600)],
  ['08-puzzle-solving', { ...CLUB, puzzle: puzzle(), settings: settings({ mode: 'puzzle' }) }, async (p) => { await wait(p, 600); await tap(p, 'c1'); await tap(p, 'c8'); await wait(p, 1400); }],
  ['09-ladder', CLUB, async (p) => { await p.click('#tab-story'); await wait(p); await p.click('#go-ladder'); await wait(p, 900); }],
  ['10-story', CLUB, async (p) => { await p.click('#tab-story'); await wait(p); }],
];

const browser = await chromium.launch();
const open = async (seed, large, opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { if (!/waiting/.test(e.message)) console.log('ERROR', e.message); }); // the update check has no service worker here
  const items = Object.entries(seed).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(v)});`).join('');
  await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); ${items} }`);
  if (large) await page.route((u) => u.pathname.endsWith('/neutrochess/'), async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace('</head>', '<style>html{font-size:28px!important}</style></head>') }); }); // in the page from the start, as on the phone: Chromium doesn't re-run container queries for it later
  await page.goto(`${base}?debugsafe=59,34`);
  await wait(page, 1000);
  return [ctx, page];
};
if (!process.argv.includes('--video')) {
  const jobs = [false, true].filter((l) => text === 'both' || (text === 'large') === l)
    .flatMap((large) => SHOTS.filter(([n]) => !only || only.split(',').some((o) => n.includes(o))).map((s) => [large, ...s]));
  const worker = async () => {
    for (let j; (j = jobs.shift());) {
      const [large, name, seed, act] = j, [ctx, page] = await open(seed, large);
      try { await act(page); } catch (e) { console.log('FAILED', name, e.message.split('\n')[0]); }
      await page.screenshot({ path: `${out}/${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: 88 });
      await ctx.close();
    }
  };
  await Promise.all([worker(), worker(), worker()]);
} else { // Home, into the game, a move and its verdict, back out to Story and the ladder
  const size = { width: 393, height: 852 };
  const [ctx, p] = await open({ ...BUSY, settings: settings({ mode: 'puzzle' }), puzzle: env({ ...JSON.parse(puzzle()).data, pz: { ...JSON.parse(puzzle()).data.pz, done: 'solved' } }) }, false, { deviceScaleFactor: 1, recordVideo: { dir: out, size } });
  await wait(p, 1200);
  await p.tap('#continue-game'); await wait(p, 1500);
  await tap(p, 'f3'); await wait(p, 700); await tap(p, 'e4'); await wait(p, 4200);
  await p.tap('#btn-options'); await wait(p, 900); await p.tap('#opt-home'); await wait(p, 1100);
  await p.tap('#tab-solo'); await wait(p, 900); await p.tap('#opponents [data-opp="aiko"]'); await wait(p, 800);
  await p.tap('#tab-story'); await wait(p, 900); await p.tap('#go-ladder'); await wait(p, 1600);
  const v = p.video(); await ctx.close(); await v.saveAs(`${out}/walk.webm`); await v.delete();
}
await browser.close();
