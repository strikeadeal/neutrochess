// What Bea's explain() says of the moves that game review only labels. Run from the repository root:
//   node review/2026-12-29-competitors/review-reasons.mjs
// The game is game 1 in EVIDENCE.md (White by hand against Priya), scored by the app's own engine at the review's budget.
import { pathToFileURL } from 'node:url';
const at = (f) => import(pathToFileURL(`${process.cwd()}/${f}`).href);
const { Position, START_FEN } = await at('src/chess.js'), { classify, moveInfo } = await at('src/review.js'), { explain } = await at('src/explain.js');
const { ANALYSE } = await at('src/engine.js'), { nodeEngine } = await at('tools/sf-node.mjs');
ANALYSE.maxMs = 1e9; // nodes decide, not this machine's speed
const SAN = 'e4 e6 Nf3 d5 Bc4 dxc4 O-O Qd6 Nc3 Nc6 d3 Ne5 dxc4 Nxf3+ Qxf3 Be7 Bf4 e5 Nb5 Qc6 Bxe5 Qxc4 Nxc7+ Kf8 Rad1 Bf6 Bxf6 gxf6 Nxa8 Qxa2 Rd8+ Kg7 Rxc8 Qxb2 Qg4+ Kh6 Rd1 Ne7 Rxh8 Qxc2 h3 f5 Qf4+ Kg7 Qe5+ f6 Qxe7+ Kxh8 Rd8#'.split(' ');
const uci = [], q = new Position(START_FEN), name = (m) => 'abcdefgh'[m & 7] + (8 - (m >> 4));
for (const s of SAN) { const m = q.legalMoves().find((x) => q.san(x) === s); if (!m) throw new Error(s); uci.push(q.uci ? q.uci(m) : m); q.make(m); }
const e = nodeEngine(), r = [];
for (let i = 0; i <= uci.length; i++) r.push(await e.request({ game: 'g', fen: START_FEN, moves: uci.slice(0, i), opts: { analyse: true } }));
const g = { moves: uci, evals: r.map((x) => x.score), best: r.map((x) => x.move), second: r.map((x) => x.second ?? null), book: r.map((x) => !!x.book), info: [] };
const p = new Position(START_FEN);
for (let k = 1; k <= uci.length; k++) {
  const m = p.moveFromUci(uci[k - 1]);
  g.info[k - 1] = moveInfo(p, m);
  const c = classify(g, k);
  if (k & 1 && c && ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(c.kind)) {
    const x = explain(p, { move: uci[k - 1], kind: c.kind, before: g.evals[k - 1], now: g.evals[k], best: r[k - 1].pv, reply: r[k].pv, alt: r[k - 1].alt });
    console.log(`${(k + 1) / 2}.${SAN[k - 1]}  ${c.kind}${c.detail ? ` (${c.detail})` : ''}\n  ${x.sort}: ${x.why} ${x.better || ''}`);
    const b = new Position(p.fen()), line = [];
    for (const u of (r[k - 1].pv || []).slice(0, 6)) { const y = b.moveFromUci(u); line.push(b.san(y)); b.make(y); }
    console.log(`  engine's line: ${line.join(' ')}`);
  }
  p.make(m);
}
process.exit(0);
