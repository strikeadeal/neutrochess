// Dev-only: what the review's search budget (ANALYSE) costs in Playwright WebKit, position by position, the way the
// coach runs it (one worker, one game id per game, positions in order). Run against a build:
//   node tools/build.mjs && taskset -c 0,1 node tools/review-budget.mjs 50000:400 150000:1200
//   THROTTLE=2 taskset -c 0,1 node tools/review-budget.mjs ...   (CPU cut to 1/2 with a cgroup quota; needs root)
//   DIST=/path/to/other/dist ...                                  (another build's engine.js and Stockfish)
// Each argument is nodes:maxMs. Prints, per budget: nodes reached, how often the time cap stopped the search first
// (fewer nodes than the budget and the cap used up: a search can also end early on its own, at a forced mate),
// depth, time per position, and the whole review of each game. A dash in an argument (50000:-) means no cap.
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
