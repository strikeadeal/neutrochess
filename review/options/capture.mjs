// Captures every key screen of the redesign brief (review/options/), for the current design or a prototype branch,
// in real WebKit (Playwright's WebKit 26.6) at iPhone SE and Pro Max sizes, plus one screen at large text and a short
// recording. Dev-only: nothing here ships (tools/build.mjs copies only src/).
//
// Stills are the last frame of WebKit's video screencast at device scale 2, not its screenshot API: on Linux the
// screenshot API paints 3D-transformed layers without perspective (VERIFICATION.md), the screencast comes from the
// compositor. Every screen is captured the same way, so the four designs compare like for like.
//
//   node tools/build.mjs && DIST=dist node tools/serve.mjs 4181 &
//   node review/options/capture.mjs --base=http://localhost:4181/neutrochess/ --out=review/options/shots/current [--only=03,10] [--phones=se] [--no-record]
import { webkit } from '@playwright/test';
import { mkdirSync, rmSync, readdirSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Position } from '../../src/chess.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3) || d;
const out = arg('out', 'review/options/shots/current');
const base = arg('base', 'http://localhost:4181/neutrochess/');
const only = arg('only', '').split(',').filter(Boolean);
const phonesWanted = arg('phones', 'se,promax').split(',');
const record = !process.argv.includes('--no-record');
const quality = arg('q', '4');
mkdirSync(out, { recursive: true });
const tmp = `${out}/.video-tmp`;

const PHONES = [
  { name: 'se', width: 375, height: 667, safe: '20,0' },
  { name: 'promax', width: 430, height: 932, safe: '59,34' },
];
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const T0 = Date.UTC(2026, 10, 20);
const uci = (sans, fen) => { const p = new Position(fen); return sans.split(' ').map((s) => { const m = p.moveFromSan(s), u = p.uci(m); p.make(m); return u; }); };

// Records against the computer, two-player records and puzzle progress (the same as tools/home-shots.mjs).
const recs = {};
const rec = (opp, res, n) => { for (let i = 0; i < n; i++) recs[`${opp}-${res}-${i}`] = { opp, res, color: 'w', plies: 40, at: T0 + Object.keys(recs).length * 3600e3 }; };
rec('pip', 'win', 5); rec('pip', 'loss', 1); rec('rosa', 'win', 1); rec('marco', 'win', 2); rec('priya', 'win', 1); rec('tomasz', 'win', 1); rec('tomasz', 'loss', 1); rec('aiko', 'loss', 2); rec('aiko', 'draw', 1);
const duoRecs = { d1: { w: 'Alice', b: 'Bob', res: '1-0', reason: 'checkmate', plies: 41, at: T0 }, d2: { w: 'Bob', b: 'Alice', res: '1-0', reason: 'resign', plies: 30, at: T0 + 1e6 }, d3: { w: 'Alice', b: 'Bob', res: '1/2-1/2', reason: 'agreed', plies: 60, at: T0 + 2e6 } };
const att = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`x${i}`, [T0 + i * 3600e3, i === 3 || i === 7 || i === 9 ? 0 : 1, 1050 + i * 25]]));
const puzzles = { att, daily: { '2026-11-29': 1, '2026-11-30': 1 } };

// Story progress: rungs 1-6 beaten, Ines next (as tools/story-shots.mjs).
const RUNG_IDS = ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko', 'ines', 'ofori', 'emil', 'neutro'];
const CH = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2];
function story(n, unseen = []) {
  const seen = { prologue: 1 }, beaten = {};
  RUNG_IDS.forEach((id, i) => {
    if (i <= n) { seen[`intro:${id}`] = 1; seen[`ch:${CH[i]}`] = 1; }
    if (i < n) { beaten[id] = { at: i + 1, gid: `seed-${id}` }; seen[`onward:${id}`] = 1; }
  });
  if (n >= 9) seen.boss = 1;
  for (const k of unseen) delete seen[k];
  return env({ beaten, seen, last: 'b' });
}
const OPENING = uci('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6');

// Games. MID: a middlegame with captures on both sides; G3: REVIEW.md's Game 3 (the review moments).
const MID = uci('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Nc3 Nxe4 O-O Nxc3 bxc3 Bxc3 Qb3 Bxa1');
const G3 = uci('e4 Nc6 Nf3 e6 d4 Nf6 Nc3 Bb4 Bd3 d5 e5 Bxc3+ bxc3 Ne4 Bxe4 dxe4 Ng5 Qd5 Qh5 g6 Qh4 Qd8 Qxe4 Qd5 Qf3 Qxf3 Nxf3 a5 Ba3 b6 O-O h5 Nd2 a4 Ne4 Ba6 Nf6+ Kd8 Rfd1 Kc8 d5 Nxe5 dxe6 fxe6 Re1 Nc4 Bb4 c5 Rxe6 cxb4 cxb4 Rd8 Ne4 Bb7 Nc3 g5 Rh6 h4 Rh5 Rg8 Rd1 Kc7 Rd4 Na3 Rd2 Rad8 Re2 Rd7 f3 Rgg7 Ne4 Bxe4 fxe4 Rd1+ Kf2 Rf7+ Ke3 Nc4#');
const game = (extra) => ({ id: 'g-' + Math.random().toString(36).slice(2, 7), opp: 'priya', color: 'w', chose: 'w', fen: START, moves: MID, result: null, hints: 1, undos: 0, startedAt: T0, endedAt: null, ...extra });
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 451, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const puzzle = (moves = []) => ({ id: 'pz-shot', mode: 'puzzle', color: 'w', fen: P.fen, moves, result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null,
  pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } });
const settings = (extra) => env({ sound: false, opp: 'aiko', color: 'w', names: ['Alice', 'Bob'], theme: 'sage', ...extra });
const storyGame = (opp, moves, color = 'w') => env({ id: `s-${opp}`, mode: 'story', opp, color, chose: color, fen: START, moves, result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null, feedback: false }, 3);

const HIST = { records: env({ games: recs }), 'duo-records': env({ games: duoRecs }), puzzles: env(puzzles) };
const view2d = { view: env({ view: '2d' }) };

const wait = (p, ms = 500) => p.waitForTimeout(ms);
const sqBox = async (p, name) => {
  const b = await p.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const tap = async (p, name) => { const c = await sqBox(p, name); await p.mouse.click(c.x, c.y); };
const options = async (p) => { await p.click('#btn-options'); await wait(p, 500); };
// Home from a game: Options -> Home in the current design and in A and C; B (board-first) has its own key.
const homeFromGame = async (p) => {
  if (await p.locator('#btn-new').isVisible().catch(() => false)) { await p.click('#btn-new'); await wait(p, 600); return; }
  await options(p); await p.click('#opt-home'); await wait(p, 600);
};
const showMode = async (p, mode) => { // the Home tab (current, A, B) or, in C, the card for the mode scrolled into view
  const tab = p.locator(`#mode-pick [data-mode="${mode}"]`);
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await wait(p, 300); }
  const card = p.locator(`[data-card="${mode}"]`);
  if (await card.count()) { await card.first().evaluate((e) => e.scrollIntoView({ block: 'start' })); await wait(p, 300); }
};
// A finished game opens Home at launch (its "Last game" card): back to the board.
const toBoard = async (p) => { if (await p.locator('#continue-game').isVisible().catch(() => false)) { await p.click('#continue-game'); await wait(p, 900); } };
const gameReady = (p) => p.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 60000 }).catch(() => {});
const ladder = async (p) => { await p.click('#go-story'); await wait(p, 800); };

// [file, seed, action, opts]
const SHOTS = [
  ['01-home-first-launch', {}, null],
  ['02-home-in-progress', { game: env(game({ opp: 'marco', moves: OPENING.slice(0, 6), hints: 0 })), puzzle: env(puzzle(['b8b6'])), ...HIST, settings: settings({ opp: 'marco' }) },
    async (p) => { await gameReady(p); await homeFromGame(p); }],
  ['03-choose-opponent', { ...HIST, settings: settings() }, async (p) => { await showMode(p, 'solo'); }],
  ['04-story-ladder', { ...HIST, settings: settings(), story: story(6) }, ladder],
  ['05-story-moment', { ...HIST, settings: settings(), story: story(6, ['intro:ines']) }, async (p) => { await ladder(p); await p.click('#story-play'); await wait(p, 800); }],
  ['06-story-boss-game', { settings: settings({ mode: 'story' }), story: story(9), 'story-game': storyGame('neutro', OPENING.slice(0, 6)) }, async (p) => { await gameReady(p); await wait(p, 900); }],
  ['07-two-players', { ...HIST, settings: settings() }, async (p) => { await showMode(p, 'duo'); }],
  ['08-puzzles-home', { ...HIST, settings: settings({ mode: 'puzzle' }) }, async (p) => { await showMode(p, 'puzzle'); }],
  ['09-puzzle-in-play', { puzzle: env(puzzle(['b8b6'])), ...HIST, settings: settings({ mode: 'puzzle' }) }, async (p) => { await wait(p, 1200); }],
  ['10-game-3d', { game: env(game({ feedback: true, moves: MID.slice(0, 19), opp: 'aiko' })), ...HIST, settings: settings() }, async (p) => { await gameReady(p); await wait(p, 900); }],
  ['11-game-2d', { game: env(game({ feedback: true, moves: MID.slice(0, 19), opp: 'aiko' })), ...HIST, settings: settings(), ...view2d }, async (p) => { await gameReady(p); await wait(p, 900); }],
  ['12-check', { game: env(game({ moves: uci('e4 e5 f4 Qh4+'), opp: 'marco' })), settings: settings() }, async (p) => { await wait(p, 1500); }],
  ['13-checkmate', { game: env(game({ opp: 'pip', moves: uci('e4 e5 Bc4 Nc6 Qh5 Nf6'), hints: 0 })), settings: settings() },
    async (p) => { await tap(p, 'h5'); await wait(p, 300); await tap(p, 'f7'); await wait(p, 1200); }],
  ['14-result-card', { game: env(game({ opp: 'pip', moves: uci('e4 e5 Bc4 Nc6 Qh5 Nf6'), hints: 0 })), settings: settings() },
    async (p) => { await tap(p, 'h5'); await wait(p, 300); await tap(p, 'f7'); await p.waitForFunction(() => /^Accuracy/.test(document.getElementById('over-marks').textContent), null, { timeout: 60000 }).catch(() => {}); await wait(p, 800); }],
  ['15-review-key-moment', { game: env(game({ opp: 'ofori', moves: G3, result: { result: '0-1', reason: 'checkmate' }, endedAt: T0 })), settings: settings() }, async (p) => {
    await toBoard(p);
    await p.waitForSelector('#moves .san[data-ply="75"] .mk', { timeout: 120000 }); await wait(p, 1200);
    await p.click('#moves .san[data-ply="75"]'); await wait(p, 1300);
  }],
  ['16-game-report', { game: env(game({ opp: 'ofori', color: 'b', chose: 'b', moves: G3, result: { result: '0-1', reason: 'checkmate' }, endedAt: T0 })), settings: settings() }, async (p) => {
    await toBoard(p);
    await p.waitForSelector('#moves .san[data-ply="75"] .mk', { timeout: 120000 });
    await options(p); await p.click('#opt-report');
    await p.waitForFunction(() => /^Accuracy is/.test(document.getElementById('report-status').textContent), null, { timeout: 120000 }).catch(() => {}); await wait(p, 700);
  }],
  ['17-records', { ...HIST, settings: settings(), story: story(6) }, async (p) => { await p.click('#go-records'); await wait(p, 700); }],
  ['18-settings', { ...HIST, settings: settings() }, async (p) => { await p.click('#go-settings'); await wait(p, 700); }],
  ['19-options-sheet', { game: env(game({ moves: MID.slice(0, 19), opp: 'aiko' })), settings: settings() }, async (p) => { await gameReady(p); await options(p); }],
  // Large text (iOS's first accessibility size, AX1: a 28 px root where the page follows Dynamic Type), SE only.
  ['20-large-text-opponent', { ...HIST, settings: settings() }, async (p) => { await showMode(p, 'solo'); }, { large: true, phones: ['se'] }],
  ['21-large-text-game', { game: env(game({ moves: MID.slice(0, 19), opp: 'aiko' })), ...HIST, settings: settings() }, async (p) => { await gameReady(p); await wait(p, 900); }, { large: true, phones: ['se'] }],
];

async function frame(ctx, page, file) {
  const v = page.video();
  await ctx.close();
  const src = await v.path();
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-sseof', '-0.15', '-i', src, '-frames:v', '1', '-q:v', quality, file]);
  rmSync(src, { force: true });
}

const browser = await webkit.launch();
for (const ph of PHONES.filter((x) => phonesWanted.includes(x.name))) {
  for (const [name, seed, act, o = {}] of SHOTS) {
    if (only.length && !only.some((k) => name.startsWith(k))) continue;
    if (o.phones && !o.phones.includes(ph.name)) continue;
    const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block',
      recordVideo: { dir: tmp, size: { width: ph.width * 2, height: ph.height * 2 } } });
    const page = await ctx.newPage();
    await page.addInitScript((s) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(`neutrochess:v1:${k}`, v); }, seed);
    if (o.large) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }); });
    try {
      await page.goto(`${base}?debugsafe=${ph.safe}`);
      await wait(page, 1300);
      if (act) await act(page);
      await wait(page, 400);
    } catch (e) { console.log('  !', name, e.message.split('\n')[0]); }
    await frame(ctx, page, `${out}/${ph.name}-${name}.jpg`);
    console.log(ph.name, name);
  }
}

// The recording: Home, choose an opponent, start the game, and play four moves (two of yours), at SE size.
if (record && (!only.length || only.includes('rec'))) {
  const ph = PHONES[0];
  const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block',
    recordVideo: { dir: tmp, size: { width: ph.width * 2, height: ph.height * 2 } } });
  const page = await ctx.newPage();
  await page.addInitScript((s) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(`neutrochess:v1:${k}`, v); }, { ...HIST, settings: settings({ opp: 'rosa' }) });
  await page.goto(`${base}?debugsafe=${ph.safe}`);
  await wait(page, 1500);
  await showMode(page, 'solo');
  await page.click('.opp-card[data-opp="marco"]'); await wait(page, 900);
  const start = page.locator('[data-card="solo"] .card-go');
  if (await start.count()) await start.click(); else await page.click('#play');
  await wait(page, 1600);
  for (const [a, b] of [['e2', 'e4'], ['g1', 'f3'], ['f1', 'c4']]) {
    await tap(page, a); await wait(page, 450); await tap(page, b);
    await gameReady(page); await wait(page, 900);
  }
  await wait(page, 800);
  const v = page.video(); await ctx.close();
  const src = await v.path();
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', `${out}/se-recording.mp4`]);
  rmSync(src, { force: true });
  console.log('recording');
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
