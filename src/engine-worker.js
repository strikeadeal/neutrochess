// All engine work happens here, off the main thread.
import { Position } from './chess.js';
import { think, judge, clearMemory, inBook, levelOf, HINT, ANALYSE } from './engine.js';

let lastGame = null;

self.onmessage = (e) => {
  const { id, game, fen, moves, opts } = e.data;
  try {
    if (game !== lastGame) { clearMemory(); lastGame = game; }
    const pos = new Position(fen);
    for (const u of moves) {
      const m = pos.moveFromUci(u);
      if (!m) throw new Error('bad move ' + u);
      pos.make(m);
    }
    if (opts.judge) { self.postMessage({ id, scores: judge(pos, opts.judge) }); return; } // puzzles (DECISIONS §22)
    const r = think(pos, opts.analyse ? ANALYSE : opts.hint ? HINT : { ...levelOf(opts.level), style: opts.style }); // level: 1-8, or a Story rung's name (§24)
    self.postMessage({ id, move: r.move ? pos.uci(r.move) : null, score: r.score, second: r.second, book: opts.analyse ? inBook(pos) : undefined, depth: r.depth, nodes: r.nodes, ms: r.ms });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};
self.postMessage({ ready: true });
