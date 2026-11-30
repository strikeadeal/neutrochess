// Review captures: every screen and moment from the redesign brief, at three phone sizes, in Playwright
// WebKit (or Chromium), plus short recordings. Dev-only; output goes to review/ (never shipped).
//   node tools/serve.mjs 4175 &   (DIST=... to serve another build)
//   node tools/review.mjs <outDir> [webkit|chromium] [--video] [--frames] [--2d] [--only=se,393] [--moments=20,21]
// --frames (WebKit): Playwright's WebKit screenshot API paints 3D-transformed layers without perspective, but its
// video screencast comes from the real compositor. --frames records each moment and keeps the last frame (1x).
import { webkit, chromium } from '@playwright/test';
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Position } from '../src/chess.js';

const out = process.argv[2] || 'review/out';
const engine = process.argv.includes('chromium') ? chromium : webkit;
const video = process.argv.includes('--video'), framesMode = process.argv.includes('--frames');
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const moments = (process.argv.find((a) => a.startsWith('--moments=')) || '').slice(10).split(',').filter(Boolean); // e.g. 20,21
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });

export const PHONES = [
  { name: 'se', width: 375, height: 667, safe: '20,0' },
  { name: '393', width: 393, height: 852, safe: '59,34' },
  { name: 'promax', width: 430, height: 932, safe: '59,34' },
];
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const G3 = (() => { // Game 3 from REVIEW.md, as UCI
  const p = new Position();
  return 'e4 Nc6 Nf3 e6 d4 Nf6 Nc3 Bb4 Bd3 d5 e5 Bxc3+ bxc3 Ne4 Bxe4 dxe4 Ng5 Qd5 Qh5 g6 Qh4 Qd8 Qxe4 Qd5 Qf3 Qxf3 Nxf3 a5 Ba3 b6 O-O h5 Nd2 a4 Ne4 Ba6 Nf6+ Kd8 Rfd1 Kc8 d5 Nxe5 dxe6 fxe6 Re1 Nc4 Bb4 c5 Rxe6 cxb4 cxb4 Rd8 Ne4 Bb7 Nc3 g5 Rh6 h4 Rh5 Rg8 Rd1 Kc7 Rd4 Na3 Rd2 Rad8 Re2 Rd7 f3 Rgg7 Ne4 Bxe4 fxe4 Rd1+ Kf2 Rf7+ Ke3 Nc4#'
    .split(' ').map((s) => { const m = p.moveFromSan(s), u = p.uci(m); p.make(m); return u; });
})();
const MID = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1', 'e4c3', 'b2c3', 'b4c3', 'd1b3', 'c3a1'];
const game = (extra) => ({ id: 'shot' + Math.random().toString(36).slice(2, 6), opp: 'priya', color: 'w', chose: 'w', fen: START, moves: MID, result: null, hints: 1, undos: 0, startedAt: Date.UTC(2026, 10, 28), endedAt: null, ...extra });
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
const seedScript = (g, settings, view) => `if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear();
  ${g ? `localStorage.setItem('neutrochess:v1:game', ${JSON.stringify(env(g))});` : ''}
  localStorage.setItem('neutrochess:v1:settings', ${JSON.stringify(env({ sound: false, ...settings }))});
  ${view ? `localStorage.setItem('neutrochess:v1:view', ${JSON.stringify(env({ view }))});` : ''} }`;

const sqBox = async (p, name) => {
  const b = await p.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const tap = async (p, name) => { const c = await sqBox(p, name); await p.mouse.click(c.x, c.y); };
const settle = (p, ms = 900) => p.waitForTimeout(ms);

// Each moment: [name, game, settings, action]. Action runs after load and settle.
const MOMENTS = [
  ['01-home', null, {}, null],
  ['02-game-start', null, {}, async (p) => { await p.click('.opp-card[data-opp="priya"]'); await p.click('#play'); await p.waitForTimeout(160); }, { noSettle: true }],
  ['03-game-start-settled', null, {}, async (p) => { await p.click('.opp-card[data-opp="priya"]'); await p.click('#play'); await settle(p, 1400); }],
  ['04-selected', game({}), {}, async (p) => { await tap(p, 'b3'); await settle(p, 500); }],
  ['05-drag', game({ moves: [] , opp: 'pip' }), {}, async (p) => {
    const a = await sqBox(p, 'g1'), b = await sqBox(p, 'f3');
    await p.mouse.move(a.x, a.y); await p.mouse.down();
    await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2 - 10, { steps: 6 }); await p.mouse.move(b.x, b.y, { steps: 6 });
    await p.waitForTimeout(120);
  }],
  ['06-capture-mid', game({}), {}, async (p) => { await tap(p, 'b3'); await settle(p, 300); await tap(p, 'b7'); await p.waitForTimeout(150); }],
  ['07-capture-after', game({}), {}, async (p) => { await tap(p, 'b3'); await settle(p, 300); await tap(p, 'b7'); await p.waitForTimeout(700); }],
  ['08-check', game({ moves: ['e2e4', 'e7e5', 'f2f4', 'd8h4'], opp: 'marco' }), {}, null],
  ['09-checkmate', game({ opp: 'pip', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'], hints: 0 }), {}, async (p) => { await tap(p, 'h5'); await settle(p, 300); await tap(p, 'f7'); await p.waitForTimeout(650); }],
  ['10-game-over', game({ opp: 'pip', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'], hints: 0 }), {}, async (p) => { await tap(p, 'h5'); await settle(p, 300); await tap(p, 'f7'); await p.waitForTimeout(2600); }],
  ['11-promotion', game({ fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', moves: [], opp: 'neutro' }), {}, async (p) => { await tap(p, 'a7'); await settle(p, 300); await tap(p, 'a8'); await settle(p, 500); }],
  ['12-hint', game({ moves: ['e2e4', 'e7e5'], opp: 'rosa' }), {}, async (p) => { await p.click('#btn-hint'); await p.waitForSelector('#arrows line, #arrows .arrow', { timeout: 20000, state: 'attached' }); await settle(p, 600); }],
  ['13-review', game({}), {}, async (p) => { await p.click('#moves .san >> nth=9'); await settle(p, 900); }],
  ['14-theme-sage', game({}), { theme: 'sage' }, null],
  ['15-theme-walnut', game({}), { theme: 'walnut' }, null],
  ['16-theme-slate', game({}), { theme: 'slate' }, null],
  ['17-flipped', game({}), {}, async (p) => { await p.click('#btn-options'); await settle(p, 400); await p.click('#opt-flip'); await settle(p, 1400); }],
  ['18-black', game({ color: 'b', chose: 'b', moves: MID.slice(0, 19) }), {}, null],
  ['19-options', game({}), {}, async (p) => { await p.click('#btn-options'); await settle(p, 500); }],
  // Post-game review (Game 3 in REVIEW.md): the result card's accuracy, 38.Kf2 with Re1 drawn as the better move,
  // and the game report.
  ['20-review-card', game({ opp: 'ofori', color: 'b', chose: 'b', moves: G3.slice(0, -1) }), {}, async (p) => {
    await tap(p, 'a3'); await settle(p, 300); await tap(p, 'c4');
    await p.waitForFunction(() => /^Accuracy/.test(document.getElementById('over-marks').textContent), null, { timeout: 120000 }); await settle(p, 600);
  }],
  ['21-key-moment', game({ opp: 'ofori', moves: G3, result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.UTC(2026, 10, 28) }), {}, async (p) => {
    await p.click('#home-close');
    await p.waitForSelector('#moves .san[data-ply="77"] .mk, #moves .san[data-ply="75"] .mk', { timeout: 120000 }); await settle(p, 1500);
    await p.click('#moves .san[data-ply="75"]'); await settle(p, 1200);
  }],
  ['22-report', game({ opp: 'ofori', color: 'b', chose: 'b', moves: G3, result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.UTC(2026, 10, 28) }), {}, async (p) => {
    await p.click('#home-close');
    await p.waitForSelector('#moves .san[data-ply="75"] .mk', { timeout: 120000 });
    await p.click('#btn-options'); await settle(p, 400); await p.click('#opt-report');
    await p.waitForFunction(() => /^Accuracy is/.test(document.getElementById('report-status').textContent), null, { timeout: 120000 }); await settle(p, 600);
  }],
  // Move feedback: 2...Qh4?? rated as you play; Rosa has replied and the rating stays.
  ['23-feedback', game({ opp: 'rosa', color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3'], hints: 0, feedback: true }), {}, async (p) => {
    await p.waitForSelector('#moves .san[data-ply="2"][aria-label$="book move."]', { timeout: 60000 });
    await tap(p, 'd8'); await settle(p, 300); await tap(p, 'h4');
    await p.waitForSelector('#moves .san[data-ply="4"] .mk', { timeout: 60000 });
    await p.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 60000 }); await settle(p, 1200);
  }],
];
const V2D = process.argv.includes('--2d'); // the same moments in the 2D view (the first release's design)

const browser = await engine.launch();
for (const ph of PHONES.filter((p) => !only.length || only.includes(p.name))) {
  const opts = { viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: framesMode ? 1 : 2, isMobile: true, hasTouch: true };
  let ctx = framesMode ? null : await browser.newContext(opts);
  for (const [name, g, settings, act, o = {}] of MOMENTS.filter((m) => !moments.length || moments.includes(m[0].slice(0, 2)))) {
    if (framesMode) ctx = await browser.newContext({ ...opts, recordVideo: { dir: `${out}/video-tmp`, size: { width: ph.width, height: ph.height } } });
    const page = await ctx.newPage();
    await page.addInitScript(seedScript(g, settings, V2D ? '2d' : null));
    await page.goto(`${base}?debugsafe=${ph.safe}`);
    await page.waitForTimeout(o.noSettle ? 700 : 1200);
    if (act) await act(page);
    const file = `${out}/${ph.name}-${name}${V2D ? '-2d' : ''}`;
    if (framesMode) {
      await page.waitForTimeout(120);
      const v = page.video();
      await ctx.close();
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-sseof', '-0.1', '-i', await v.path(), '-frames:v', '1', '-q:v', '3', file + '.jpg']);
      continue;
    }
    await page.screenshot({ path: file + '.jpg', type: 'jpeg', quality: 78 });
    await page.mouse.up().catch(() => {});
    await page.close();
  }
  if (!framesMode) await ctx.close();
  rmSync(`${out}/video-tmp`, { recursive: true, force: true });
}

// Recordings (393x852 only): a full move with the computer's reply, a capture, and checkmate.
if (video) {
  const ph = PHONES[1];
  const clips = [
    ['move', game({ moves: [], opp: 'pip' }), async (p) => { await tap(p, 'e2'); await settle(p, 400); await tap(p, 'e4'); await p.waitForTimeout(2600); }],
    ['capture', game({}), async (p) => { await tap(p, 'b3'); await settle(p, 400); await tap(p, 'b7'); await p.waitForTimeout(2200); }],
    ['checkmate', game({ opp: 'pip', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'], hints: 0 }), async (p) => { await tap(p, 'h5'); await settle(p, 400); await tap(p, 'f7'); await p.waitForTimeout(3200); }],
  ];
  for (const [name, g, act] of clips) {
    const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir: `${out}/video-tmp`, size: { width: ph.width, height: ph.height } } });
    const page = await ctx.newPage();
    await page.addInitScript(seedScript(g, {}, null));
    await page.goto(`${base}?debugsafe=${ph.safe}`);
    await page.waitForTimeout(1200);
    await act(page);
    const v = page.video();
    await ctx.close();
    await v.saveAs(`${out}/${ph.name}-${name}.webm`);
  }
  rmSync(`${out}/video-tmp`, { recursive: true, force: true });
}
await browser.close();
console.log('review captures in', out);
