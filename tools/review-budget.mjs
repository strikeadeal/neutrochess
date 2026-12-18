// Dev-only: what the review's search budget (ANALYSE) costs in Playwright WebKit, position by position, the way the
// coach runs it (one worker, one game id per game, positions in order). Run against a build:
//   node tools/build.mjs && taskset -c 0,1 node tools/review-budget.mjs 50000:400 150000:1200
//   THROTTLE=2 taskset -c 0,1 node tools/review-budget.mjs ...   (CPU cut to 1/2 with a cgroup quota; needs root)
//   DIST=/path/to/other/dist ...                                  (another build's engine.js and Stockfish)
// Each argument is nodes:maxMs. Prints, per budget: nodes reached, how often the time cap stopped the search first
// (fewer nodes than the budget and the cap used up: a search can also end early on its own, at a forced mate),
// depth, time per position, and the whole review of each game. A dash in an argument (50000:-) means no cap.
//   taskset -c 0,1 node tools/review-budget.mjs app      (the build's own budget, as the player meets it: move feedback's
//   latency and Aiko's reply with feedback and the bar on and off, and the full review of G3 and LONG in the app)
import { webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Position } from '../src/chess.js';

const THROTTLE = +process.env.THROTTLE || 1;
if (THROTTLE > 1) { // every process started from here (WebKit and its workers) shares 1/THROTTLE of one core
  const cg = '/sys/fs/cgroup/cpu/neutrochess-throttle';
  mkdirSync(cg, { recursive: true });
  writeFileSync(`${cg}/cpu.cfs_period_us`, '10000');
  writeFileSync(`${cg}/cpu.cfs_quota_us`, String(Math.round(10000 / THROTTLE)));
  writeFileSync(`${cg}/cgroup.procs`, String(process.pid));
}
const PORT = 4250 + Math.floor(Math.random() * 50), APP = `http://localhost:${PORT}/neutrochess/`;
const server = spawn('node', [new URL('./serve.mjs', import.meta.url).pathname, String(PORT)], { stdio: 'ignore', env: process.env });
process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 800));

const uci = (sans) => { const p = new Position(), out = []; for (const s of sans.split(' ')) { const m = p.moveFromSan(s); out.push(p.uci(m)); p.make(m); } return out; };
// G3 (REVIEW.md, 39 moves, ends in mate) stands for a 40-move game; LONG (80 moves, a self-play game between two
// Story captains, seed 4) for an 80-move one. The last position of G3 is mate, which the app scores without a search.
export const GAMES = {
  G3: uci('e4 Nc6 Nf3 e6 d4 Nf6 Nc3 Bb4 Bd3 d5 e5 Bxc3+ bxc3 Ne4 Bxe4 dxe4 Ng5 Qd5 Qh5 g6 Qh4 Qd8 Qxe4 Qd5 Qf3 Qxf3 Nxf3 a5 Ba3 b6 O-O h5 Nd2 a4 Ne4 Ba6 Nf6+ Kd8 Rfd1 Kc8 d5 Nxe5 dxe6 fxe6 Re1 Nc4 Bb4 c5 Rxe6 cxb4 cxb4 Rd8 Ne4 Bb7 Nc3 g5 Rh6 h4 Rh5 Rg8 Rd1 Kc7 Rd4 Na3 Rd2 Rad8 Re2 Rd7 f3 Rgg7 Ne4 Bxe4 fxe4 Rd1+ Kf2 Rf7+ Ke3 Nc4#'),
  LONG: uci('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5 exd5 Nxd5 Qb3 Nce7 O-O a5 Rfe1 O-O a4 Nb6 Bd3 Ned5 h3 Nb4 Be4 Qf6 Rac1 Qd6 Ng5 g6 Bb1 Qf4 Nge4 Be6 Qd1 Rad8 g3 Qf5 Nf3 N6d5 Neg5 Qf6 Qd2 Rfe8 Rc5 Bf5 Rxe8+ Rxe8 Ba2 c6 Bxd5 cxd5 g4 Bb1 Rc7 Re7 Rc1 Be4 Nxe4 Qxf3 Ng5 Qf6 Rc3 Kg7 b3 h6 Nf3 Re4 Ne5 Nc6 Nxc6 bxc6 Rd3 h5 gxh5 Qf4 Qxf4 Rxf4 Kf1 g5 Kg2 Kh6 Rd2 Re4 Rd1 f5 Rc1 f4 Rxc6+ Kxh5 Rc5 Rxd4 Rb5 Kh4 Rb6 f3+ Kxf3 Kh5 Rb8 Rd3+ Kg2 Rc3 Rd8 Rd3 Rd6 g4 Rb6 gxh3+ Kh1 Kh4 b4 Rd2 Kg1 d4 Rb7 Rb2 Rh7+ Kg4 Rg7+ Kf3 Rf7+ Ke2 bxa5 h2+ Kxh2 Rb8 Re7+ Kf3 a6 Ra8 Kg1 Rxa6 Kf1 Ra8 Rf7+ Kg4 f3+ Kg3 Ke2 d3+ Kxd3 Rxa4 Ke2 Ra3 f4 Kg4 Re7 Kf5 Rf7+ Ke4 Kf1 Ra2 Kg1 Kf3'),
};

if (process.argv[2] === 'app') {
  const browser = await webkit.launch(), RATED = /, (brilliant|great move|best move|excellent|good|book move|inaccuracy|mistake|missed chance|blunder)\b/;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const game = (x) => ({ id: 'b-' + Math.random().toString(36).slice(2), opp: 'aiko', color: 'w', chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null, ...x });
  async function open(g) {
    const page = await browser.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
    await page.addInitScript(([g]) => {
      Math.random = () => 0.5; // fixed opponent pacing: Aiko waits her 500 ms
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data: g }));
      localStorage.setItem('neutrochess:v1:settings', JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }));
    }, [g]);
    await page.goto(APP);
    return page;
  }
  const out = { on: { feedback: [], reply: [] }, off: { reply: [] }, review: {} };
  for (let r = 0; r < (+process.env.RUNS || 6); r++) for (const on of r % 2 ? [true, false] : [false, true]) {
    // After 1.e4 e5, outside Aiko's repertoire (as tools/evaluation-perf.mjs): you play 2.Nf3.
    const page = await open(game({ fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2', feedback: on, evalBar: on }));
    await page.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 60000 });
    if (on) await page.waitForFunction(() => { const e = document.getElementById('evaluation'); return e.dataset.ply === '0' && e.dataset.label && e.dataset.label !== '…'; }, null, { timeout: 60000 });
    else await page.waitForTimeout(1500);
    await page.locator('#squares .sq[aria-label^="g1"]').tap();
    await page.evaluate((src) => {
      const RATED = new RegExp(src), moves = document.getElementById('moves');
      window.sample = new Promise((resolve) => {
        let start, reply, feedback;
        const done = () => { if (reply && (feedback || !window.wantFeedback)) resolve({ reply, feedback }); };
        new MutationObserver(() => {
          const sans = moves.querySelectorAll('.san');
          if (!start && sans.length) start = performance.now(); // your move is on the board
          if (start && !reply && sans.length >= 2) reply = performance.now() - start;
          if (start && !feedback && RATED.test(sans[0]?.getAttribute('aria-label') || '')) feedback = performance.now() - start;
          done();
        }).observe(moves, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label'] });
      });
    }, RATED.source);
    await page.evaluate((on) => { window.wantFeedback = on; }, on);
    await page.locator('#squares .sq[aria-label^="f3"]').tap();
    const s = await page.evaluate(() => window.sample);
    out[on ? 'on' : 'off'].reply.push(Math.round(s.reply));
    if (on) out.on.feedback.push(Math.round(s.feedback));
    await page.close();
  }
  for (const [name, moves] of Object.entries(GAMES)) { // from opening the finished game to its last move's category
    const page = await open(game({ opp: 'ofori', moves, result: name === 'G3' ? { result: '0-1', reason: 'checkmate' } : { result: '1-0', reason: 'resign' }, endedAt: Date.now() }));
    await page.click('#continue-game');
    const t0 = Date.now();
    await page.evaluate(() => { // the main thread while the coach works: gaps between frames (WebKit has no Long Tasks API)
      window.gaps = [];
      let last = 0;
      const tick = (t) => { if (last) window.gaps.push(t - last); last = t; if (!window.stopFrames) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    await page.waitForFunction((src) => new RegExp(src).test([...document.querySelectorAll('#moves .san')].at(-1)?.getAttribute('aria-label') || ''), RATED.source, { timeout: 900000, polling: 50 });
    const gaps = await page.evaluate(() => { window.stopFrames = true; return window.gaps; });
    out.review[name] = { moves: moves.length, seconds: +((Date.now() - t0) / 1000).toFixed(1), frames: gaps.length,
      longestFrameMs: Math.round(Math.max(...gaps)), framesOver50ms: gaps.filter((g) => g > 50).length };
    await page.close();
  }
  const med = (xs) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
  console.log(JSON.stringify({ dist: process.env.DIST || 'dist', feedbackMs: { median: med(out.on.feedback), all: out.on.feedback },
    replyMs: { feedbackOn: { median: med(out.on.reply), all: out.on.reply }, feedbackOff: { median: med(out.off.reply), all: out.off.reply } }, review: out.review }));
  await browser.close();
  process.exit(0);
}
const budgets = process.argv.slice(2).map((a) => { const [n, t] = a.split(':'); return { nodes: +n, maxMs: t === '-' ? 1e9 : +t }; });
const browser = await webkit.launch();
const page = await browser.newPage();
await page.goto(APP + 'manifest.webmanifest'); // any page of the app's origin, so engine.js and the worker load as the app's do
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(s.length * p) - 1)]; };
for (const b of budgets) {
  const rows = [], totals = {};
  for (const [name, moves] of Object.entries(GAMES)) {
    const positions = name === 'G3' ? moves.length : moves.length + 1; // G3's last position is mate: no search
    const r = await page.evaluate(async ({ b, moves, positions, name }) => {
      const E = await import('./engine.js');
      Object.assign(E.ANALYSE, b);
      const w = new Worker('./stockfish/stockfish-19-lite-single.js'), e = new E.Engine((l) => w.postMessage(l));
      w.onmessage = (ev) => { if (typeof ev.data === 'string') e.line(ev.data); };
      const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', out = [];
      await e.request({ game: 'warm', fen, moves: [], opts: { analyse: true } }); // wasm compiled, book built
      const t0 = performance.now();
      for (let i = 0; i < positions; i++) {
        const t = performance.now(), x = await e.request({ game: name, fen, moves: moves.slice(0, i), opts: { analyse: true } });
        out.push({ nodes: x.nodes, depth: x.depth, ms: performance.now() - t });
      }
      const total = performance.now() - t0;
      w.terminate();
      return { out, total };
    }, { b, moves, positions, name });
    rows.push(...r.out.map((x) => ({ ...x, capped: x.nodes < b.nodes && x.ms >= b.maxMs - 20 })));
    totals[name] = { positions, seconds: +(r.total / 1000).toFixed(1) };
  }
  const ms = rows.map((x) => x.ms), nodes = rows.map((x) => x.nodes), depth = rows.map((x) => x.depth);
  console.log(JSON.stringify({
    budget: b, throttle: THROTTLE, positions: rows.length,
    capped: rows.filter((x) => x.capped).length,
    nodes: { min: Math.min(...nodes), p05: q(nodes, 0.05), median: q(nodes, 0.5) },
    depth: { p05: q(depth, 0.05), median: q(depth, 0.5), p95: q(depth, 0.95) },
    ms: { median: Math.round(q(ms, 0.5)), p95: Math.round(q(ms, 0.95)), max: Math.round(Math.max(...ms)) },
    review: totals,
  }));
}
await browser.close();
process.exit(0);
