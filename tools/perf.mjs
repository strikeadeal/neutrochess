// Dev-only: the engine's costs in Playwright WebKit, pinned to two CPU cores (an iPhone 14 Pro has two performance
// cores; see DECISIONS §33 for why this stands in for it). Run it on any build, so before and after compare like for like:
//   node tools/build.mjs && taskset -c 0,1 node tools/perf.mjs            (this build)
//   DIST=/path/to/old/dist taskset -c 0,1 node tools/perf.mjs            (another build)
// Measures: launch to first tap, the first computer move, hint time, a full-game review, memory with both searches, and
// the first computer move offline.
import { webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { Position } from '../src/chess.js';

const PORT = 4190 + Math.floor(Math.random() * 50), APP = `http://localhost:${PORT}/neutrochess/`;
const server = spawn('node', [new URL('./serve.mjs', import.meta.url).pathname, String(PORT)], { stdio: 'ignore', env: process.env });
process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 800));

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const uci = (sans) => { const p = new Position(), out = []; for (const s of sans.split(' ')) { const m = p.moveFromSan(s); out.push(p.uci(m)); p.make(m); } return out; };
const MID = uci('e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5'); // a closed Ruy Lopez, White to move
const G3 = uci('e4 Nc6 Nf3 e6 d4 Nf6 Nc3 Bb4 Bd3 d5 e5 Bxc3+ bxc3 Ne4 Bxe4 dxe4 Ng5 Qd5 Qh5 g6 Qh4 Qd8 Qxe4 Qd5 Qf3 Qxf3 Nxf3 a5 Ba3 b6 O-O h5 Nd2 a4 Ne4 Ba6 Nf6+ Kd8 Rfd1 Kc8 d5 Nxe5 dxe6 fxe6 Re1 Nc4 Bb4 c5 Rxe6 cxb4 cxb4 Rd8 Ne4 Bb7 Nc3 g5 Rh6 h4 Rh5 Rg8 Rd1 Kc7 Rd4 Na3 Rd2 Rad8 Re2 Rd7 f3 Rgg7 Ne4 Bxe4 fxe4 Rd1+ Kf2 Rf7+ Ke3 Nc4#');
const game = (x) => ({ id: 'p-' + Math.random().toString(36).slice(2), opp: 'tomasz', color: 'w', chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null, ...x });
const env = (data, settings = {}) => ({ 'neutrochess:v1:game': JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data }), 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false, ...settings } }) });

const PROBE = () => {
  window.__m = { input: [], opened: [] };
  for (const t of ['click']) document.addEventListener(t, (e) => window.__m.input.push({ delay: performance.now() - e.timeStamp, at: e.timeStamp }), true);
  addEventListener('DOMContentLoaded', () => new MutationObserver((l) => { for (const r of l) if (r.target.id === 'sheet-options' && r.target.classList.contains('open')) window.__m.opened.push(performance.now()); }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true }));
};

// Resident memory (MB) of each WebKit web content process (where a page and its workers run), by pid.
const procs = () => Object.fromEntries(readdirSync('/proc').filter((d) => /^\d+$/.test(d)).flatMap((d) => {
  try {
    if (!/WPEWebProcess|WebKitWebProcess/.test(readFileSync(`/proc/${d}/cmdline`, 'utf8'))) return [];
    return [[d, +/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${d}/status`, 'utf8'))[1] / 1024]];
  } catch { return []; }
}));

const browser = await webkit.launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'allow' });
await ctx.addInitScript(PROBE);
// Install the service worker once, so every launch below is a relaunch of the installed app, served from its cache.
{
  const p = await ctx.newPage();
  await p.goto(APP);
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  await p.close();
}
async function launch(seedKv) {
  const p = await ctx.newPage();
  await p.addInitScript((kv) => { // before the app's first line, once per page
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v);
  }, seedKv);
  await p.goto(APP, { waitUntil: 'commit' });
  return p;
}
const stateIs = (p, s, timeout = 60000) => p.waitForFunction((w) => document.body.dataset.state === w, s, { timeout, polling: 10 });
const tapSquare = (p, name) => p.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`).click();
const out = {}, only = process.env.ONLY ? process.env.ONLY.split(',') : null, step = (n) => !only || only.includes(n);

// 1. Launch to first tap: Options is tapped the moment it can be, then every 150 ms for 3 s while the engine starts.
for (let run = 0; run < 3 && step('launch'); run++) {
  const p = await launch(env(game({ moves: MID.slice(0, 4) })));
  await p.locator('#btn-options').click({ timeout: 10000 });
  await p.waitForFunction(() => window.__m.opened.length > 0, null, { timeout: 10000 });
  const first = await p.evaluate(() => window.__m.opened[0]);
  const times = [];
  for (let i = 0; i < 8; i++) {
    await p.click('#sheet-options [data-close]');
    await p.waitForTimeout(150);
    const n = await p.evaluate(() => window.__m.opened.length);
    await p.click('#btn-options');
    await p.waitForFunction((k) => window.__m.opened.length > k, n);
    times.push(await p.evaluate(() => window.__m.opened.at(-1) - window.__m.input.at(-1).at));
  }
  const worst = await p.evaluate(() => Math.max(...window.__m.input.map((x) => x.delay)));
  (out.launch ||= []).push({ firstTapOpenedAt: Math.round(first), worstInputDelay: +worst.toFixed(1), worstResponse: +Math.max(...times).toFixed(1) });
  await p.close();
}

// 2. The first computer move after launch (you play Black, so the computer opens), for Tomasz and for Neutro.
for (const opp of ['tomasz', 'neutro']) for (let run = 0; run < 3 && step('reply'); run++) {
  const p = await launch(env(game({ opp, color: 'b', chose: 'b' })));
  await p.waitForFunction(() => document.querySelectorAll('#moves .san').length >= 1, null, { timeout: 60000, polling: 10 });
  (out['firstReply_' + opp] ||= []).push(Math.round(await p.evaluate(() => performance.now())));
  await p.close();
}

// 3. Neutro's reply in a middlegame (from your move landing to its move), and a hint there.
for (let run = 0; run < 3 && step('hint'); run++) {
  const p = await launch(env(game({ opp: 'neutro', moves: MID })));
  await stateIs(p, 'player');
  await p.waitForTimeout(1500); // the engine has started
  await p.locator('#btn-hint').click();
  const t0 = Date.now();
  await p.waitForSelector('#arrows line', { state: 'attached', timeout: 30000 });
  (out.hint ||= []).push(Date.now() - t0);
  await tapSquare(p, 'd2'); await tapSquare(p, 'd4');
  const t1 = Date.now();
  await stateIs(p, 'thinking', 5000).catch(() => {});
  await stateIs(p, 'player');
  (out.neutroReply ||= []).push(Date.now() - t1);
  await p.close();
}

// 4. A full-game review: Game 3 (78 moves, 79 positions), from the board opening after the game to the last move's category.
for (let run = 0; run < 2 && step('review'); run++) {
  const p = await launch(env(game({ opp: 'ofori', moves: G3, result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() })));
  await p.click('#continue-game');
  const t0 = Date.now();
  await p.waitForFunction(() => /, (brilliant|great move|best move|excellent|good|book move|inaccuracy|mistake|missed chance|blunder)\b/.test([...document.querySelectorAll('#moves .san')].at(-1)?.getAttribute('aria-label') || ''), null, { timeout: 300000, polling: 50 }).catch(async (e) => { console.error(await p.evaluate(() => [...document.querySelectorAll('#moves .san')].slice(-3).map((b) => b.getAttribute('aria-label')))); throw e; });
  (out.review ||= []).push(Date.now() - t0);
  await p.close();
}

// 5. Memory with both searches running: Neutro thinking while the analyst rates your move (move feedback on). Measured on
// the page's own web content process (the one that appears when it opens).
for (let run = 0; run < 2 && step('memory'); run++) {
  const before = procs();
  const p = await launch(env(game({ opp: 'neutro', moves: MID, feedback: true })));
  await stateIs(p, 'player');
  const mine = Object.keys(procs()).filter((d) => !(d in before)), rss = () => mine.reduce((a, d) => a + (procs()[d] || 0), 0);
  const launched = rss();
  await p.waitForTimeout(2500);
  const ready = rss();
  await tapSquare(p, 'd2'); await tapSquare(p, 'd4');
  let peak = 0;
  const poll = setInterval(() => { peak = Math.max(peak, rss()); }, 50);
  await stateIs(p, 'thinking', 5000).catch(() => {});
  await stateIs(p, 'player');
  clearInterval(poll);
  (out.memoryMB ||= []).push({ processes: mine.length, firstFrame: Math.round(launched), engineReady: Math.round(ready), peakBothSearching: Math.round(peak) });
  await p.close();
}

// 6. Offline (last: it stops the server): the installed app launched with no server still gets the computer's first move,
// so Stockfish's wasm came from the service worker's cache. (Playwright's WebKit can't navigate in offline emulation.)
if (step('offline')) {
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  const p = await launch(env(game({ opp: 'tomasz', color: 'b', chose: 'b' })));
  await p.waitForFunction(() => document.querySelectorAll('#moves .san').length >= 1, null, { timeout: 60000, polling: 50 });
  out.offline = `server stopped: the computer's first move at ${Math.round(await p.evaluate(() => performance.now()))} ms`;
  await p.close();
}

console.log(JSON.stringify({ dist: process.env.DIST || 'dist', cpus: `affinity ${readFileSync('/proc/self/status', 'utf8').match(/Cpus_allowed_list:\s+(\S+)/)[1]}`, ...out }, null, 1));
await browser.close();
process.exit(0);
