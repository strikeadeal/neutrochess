// The engine (DECISIONS §33): Stockfish 19, the lite single-threaded WASM build in src/stockfish/, does every search.
// This module speaks UCI to it and turns its scores into what the app asks for: a level's move, a hint, a position's
// score for the review, or two moves judged side by side. It runs on the page's main thread (Stockfish is the worker)
// and in Node for the tests and tools/calibrate.mjs, over any transport that carries UCI lines both ways.
//
// What's kept of the house engine: its material and piece-square tables, for "tunnel vision" (a level's 1-ply look
// that sees what a move captures, not what it loses). Stockfish can't give that view: its shallowest search already
// resolves captures, and its network is trained to see them coming.
import { openingMove } from './repertoire.js';
import { START_FEN, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, moveTo, setPieceSquareTables, Position } from './chess.js';

export const MATE = 31000, MATE_BOUND = 30000; // a mate in n plies scores MATE - n (review.js reads the same scale)

// ---------- Tunnel vision's static look: the house engine's material and piece-square tables (centipawns) ----------
const MG_VAL = [0, 100, 320, 335, 480, 950, 0];
const EG_VAL = [0, 125, 300, 325, 530, 960, 0];

// Tables are written as seen from White, rank 8 first.
const T = {
  [PAWN]: [
    [0, 0, 0, 0, 0, 0, 0, 0, 45, 50, 50, 55, 55, 50, 50, 45, 12, 18, 25, 32, 32, 25, 18, 12, 4, 8, 12, 24, 24, 12, 8, 4,
      0, 2, 8, 20, 20, 6, 0, -2, 4, 2, 2, 6, 6, -4, 2, 4, 4, 6, 6, -14, -14, 8, 8, 4, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 60, 60, 55, 50, 50, 55, 60, 60, 35, 32, 28, 24, 24, 28, 32, 35, 16, 14, 12, 10, 10, 12, 14, 16,
      6, 6, 4, 2, 2, 4, 6, 6, 0, 0, 0, 0, 0, 0, 0, 0, -2, -2, -2, -2, -2, -2, -2, -2, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  [KNIGHT]: [
    [-50, -35, -25, -20, -20, -25, -35, -50, -35, -15, 0, 5, 5, 0, -15, -35, -25, 5, 12, 18, 18, 12, 5, -25, -20, 6, 18, 24, 24, 18, 6, -20,
      -20, 2, 15, 22, 22, 15, 2, -20, -25, 2, 12, 12, 12, 12, 2, -25, -35, -15, 0, 4, 4, 0, -15, -35, -50, -28, -25, -20, -20, -25, -28, -50],
    [-45, -30, -20, -15, -15, -20, -30, -45, -30, -12, 0, 5, 5, 0, -12, -30, -20, 2, 10, 15, 15, 10, 2, -20, -15, 5, 15, 20, 20, 15, 5, -15,
      -15, 5, 15, 20, 20, 15, 5, -15, -20, 0, 8, 12, 12, 8, 0, -20, -30, -12, 0, 2, 2, 0, -12, -30, -45, -30, -20, -15, -15, -20, -30, -45],
  ],
  [BISHOP]: [
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 6, 10, 10, 6, 0, -10, -10, 5, 6, 12, 12, 6, 5, -10,
      -10, 2, 12, 12, 12, 12, 2, -10, -10, 10, 10, 8, 8, 10, 10, -10, -10, 12, 2, 4, 4, 2, 12, -10, -20, -10, -14, -10, -10, -14, -10, -20],
    [-15, -10, -8, -6, -6, -8, -10, -15, -10, -2, 0, 2, 2, 0, -2, -10, -8, 0, 6, 8, 8, 6, 0, -8, -6, 2, 8, 12, 12, 8, 2, -6,
      -6, 2, 8, 12, 12, 8, 2, -6, -8, 0, 6, 8, 8, 6, 0, -8, -10, -2, 0, 2, 2, 0, -2, -10, -15, -10, -8, -6, -6, -8, -10, -15],
  ],
  [ROOK]: [
    [6, 8, 8, 10, 10, 8, 8, 6, 18, 22, 22, 22, 22, 22, 22, 18, -4, 0, 2, 2, 2, 2, 0, -4, -6, 0, 0, 0, 0, 0, 0, -6,
      -6, 0, 0, 0, 0, 0, 0, -6, -6, 0, 0, 0, 0, 0, 0, -6, -10, -2, 0, 2, 2, 0, -2, -10, -4, -2, 4, 10, 10, 6, -2, -4],
    [8, 8, 8, 8, 8, 8, 8, 8, 12, 12, 12, 12, 12, 12, 12, 12, 4, 4, 4, 4, 4, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2,
      0, 0, 0, 0, 0, 0, 0, 0, -2, -2, -2, -2, -2, -2, -2, -2, -4, -4, -4, -4, -4, -4, -4, -4, -6, -4, -2, 0, 0, -2, -4, -6],
  ],
  [QUEEN]: [
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
      -5, 0, 5, 5, 5, 5, 0, -5, -10, 2, 5, 5, 5, 5, 0, -10, -10, 0, 2, 2, 0, 0, 0, -10, -20, -10, -10, 0, -5, -10, -10, -20],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 5, 5, 5, 0, -10, -10, 5, 10, 12, 12, 10, 5, -10, -5, 5, 12, 15, 15, 12, 5, -5,
      -5, 5, 12, 15, 15, 12, 5, -5, -10, 5, 10, 12, 12, 10, 5, -10, -10, 0, 5, 5, 5, 5, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  ],
  [KING]: [
    [-40, -45, -45, -50, -50, -45, -45, -40, -35, -40, -40, -45, -45, -40, -40, -35, -30, -35, -35, -40, -40, -35, -35, -30, -25, -30, -30, -35, -35, -30, -30, -25,
      -15, -20, -20, -25, -25, -20, -20, -15, -5, -10, -10, -15, -15, -10, -10, -5, 12, 12, -4, -10, -10, -4, 12, 12, 18, 30, 12, -5, 0, 8, 32, 20],
    [-50, -35, -25, -20, -20, -25, -35, -50, -30, -10, 0, 5, 5, 0, -10, -30, -25, 5, 15, 20, 20, 15, 5, -25, -25, 5, 20, 28, 28, 20, 5, -25,
      -25, 5, 20, 28, 28, 20, 5, -25, -25, 0, 15, 20, 20, 15, 0, -25, -30, -15, 0, 0, 0, 0, -15, -30, -50, -35, -30, -25, -25, -30, -35, -50],
  ],
};

// PST[piece * 128 + sq] (piece = colour<<3 | type), from White's point of view, material included.
const PST_MG = new Int16Array(16 * 128), PST_EG = new Int16Array(16 * 128);
for (let type = PAWN; type <= KING; type++) {
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) continue;
    const r = sq >> 4, f = sq & 7;
    const wi = (7 - r) * 8 + f, bi = r * 8 + f;
    PST_MG[type * 128 + sq] = MG_VAL[type] + T[type][0][wi];
    PST_EG[type * 128 + sq] = EG_VAL[type] + T[type][1][wi];
    PST_MG[(8 | type) * 128 + sq] = -(MG_VAL[type] + T[type][0][bi]);
    PST_EG[(8 | type) * 128 + sq] = -(EG_VAL[type] + T[type][1][bi]);
  }
}

setPieceSquareTables(PST_MG, PST_EG);
// Material plus piece-square tables, tapered by phase, for the side to move. The rules core keeps mg/eg up to date.
function staticEval(pos) {
  const c = pos.count, phase = Math.min(24, c[KNIGHT] + c[BISHOP] + c[8 | KNIGHT] + c[8 | BISHOP] + 2 * (c[ROOK] + c[8 | ROOK]) + 4 * (c[QUEEN] + c[8 | QUEEN]));
  const s = ((pos.mg * phase + pos.eg * (24 - phase)) / 24) | 0;
  return pos.side ? -s : s;
}

// ---------- Levels (DECISIONS §4, §12, §24, §33) ----------
// depth/nodes/maxMs limit Stockfish's search; top is how many of its best moves (MultiPV) the level chooses among;
// temp is the softmax temperature (cp) for that choice; margin (cp) leaves out moves its search scored that far below
// its best; blunder is the per-move chance of tunnel vision; recapture makes that look see its piece taken back on the
// square it moved to. Tomasz keeps tunnel vision but with recapture, and from Aiko up there's none and a 150 cp margin:
// before, tunnel vision gave the queen for a minor 8 or more times as often as humans of the level's rating (§39).
export const LEVELS = [
  { depth: 1, top: 99, temp: 300, blunder: 0.4 },
  { depth: 1, top: 8, temp: 210, blunder: 0.28 },
  { depth: 2, top: 7, temp: 160, blunder: 0.18 },
  { depth: 2, top: 5, temp: 120, blunder: 0.13 },
  { depth: 3, top: 4, temp: 75, blunder: 0.06, recapture: true },
  { depth: 4, top: 3, temp: 70, margin: 150, blunder: 0 },
  { nodes: 3500, top: 3, temp: 34, margin: 150, blunder: 0 },
  { nodes: 600000, top: 1, temp: 0, blunder: 0, maxMs: 6000 },
];
// Story-only rungs (§24): between levels 6 and 7 (the captain) and 7 and 8 (the champion).
export const STORY_LEVELS = {
  captain: { nodes: 2500, top: 3, temp: 42, margin: 150, blunder: 0 },
  champion: { nodes: 8000, top: 3, temp: 26, margin: 150, blunder: 0 },
};
// Between Tomasz (5) and Aiko (6), in normal play and on the ladder (DECISIONS.md#added): Femi, Margit and Joon. Named, so levels 1-8
// keep their numbers (repertoire profiles, saves and tests key on them). Each knob steps from Tomasz's toward Aiko's.
export const MID_LEVELS = {
  '5a': { depth: 3, top: 4, temp: 75, blunder: 0.015, recapture: true },
  '5b': { depth: 3, top: 4, temp: 75, margin: 150, blunder: 0 },
  '5c': { depth: 3, top: 3, temp: 70, margin: 150, blunder: 0 },
};
export const levelOf = (level) => (typeof level === 'string' ? STORY_LEVELS[level] || MID_LEVELS[level] : LEVELS[level - 1]);
export const HINT = { nodes: 300000, maxMs: 2000 };
// The review (§18-19): every position at this budget, with the two best moves, so `second` says whether the best was
// the only good one. It also drives move feedback, the evaluation bar and the courses' check, so they all agree
// (DECISIONS.md#review-budget). Nodes decide; the cap only protects a slow or hot phone. Puzzles and Try again (§22,
// §28): two moves searched side by side, at this budget each. Keep ANALYSE.nodes at or below 2 x PUZZLE.nodes, or the
// review would search deeper than Try again's confirmation of it.
export const ANALYSE = { nodes: 200000, maxMs: 1600 };
export const PUZZLE = { nodes: 100000, maxMs: 500 };
const HASH_MB = 16, MAX_MS = 8000; // the same hash everywhere, so a level plays the same on every device

let rng = Math.random;
export function seedRandom(seed) {
  let s = seed >>> 0 || 1;
  rng = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

function softmaxPick(scored, temp) {
  // Clamp so that "mate" isn't infinitely attractive to weak levels (they can miss mates).
  const clamp = (s) => Math.max(-1500, Math.min(1500, s));
  const top = Math.max(...scored.map((x) => clamp(x.s)));
  const w = scored.map((x) => Math.exp((clamp(x.s) - top) / temp));
  let r = rng() * w.reduce((a, c) => a + c, 0);
  for (let i = 0; i < scored.length; i++) { r -= w[i]; if (r <= 0) return scored[i]; }
  return scored[0];
}

// Style (§4): an aggressive player leans toward checks and moves next to the enemy king, a positional one away from
// them, by up to 40 cp, among the moves the level was choosing between anyway.
export function pressure(pos, m) {
  const k = pos.kings[pos.side ^ 1], t = moveTo(m);
  pos.make(m);
  const check = pos.inCheck();
  pos.unmake();
  return check ? 1 : Math.max(Math.abs((t >> 4) - (k >> 4)), Math.abs((t & 7) - (k & 7))) <= 2 ? 0.5 : 0;
}

// Stockfish's score: cp, or mate in n moves (negative: being mated), on this module's scale.
const toScore = (kind, v) => (kind === 'cp' ? Math.max(-MATE_BOUND + 1, Math.min(MATE_BOUND - 1, v)) : v > 0 ? MATE - (2 * v - 1) : -(MATE + 2 * v));

// Opening-book positions (§19), built on first use in slices, so building it never holds up the main thread.
let book = null;
export function inBook(pos) {
  book ||= (async () => {
    const set = new Set(), p = new Position(), lines = (await import('./book.js')).BOOK.split('\n'); // not loaded at launch
    let prev = [];
    for (let i = 0; i < lines.length; i++) {
      if (i % 100 === 99) await new Promise((r) => setTimeout(r, 0));
      const l = lines[i].split(' ');
      let c = 0;
      while (c < prev.length && prev[c] === l[c]) c++;
      for (let j = prev.length; j > c; j--) p.unmake();
      for (let j = c; j < l.length; j++) { p.make(p.moveFromUci(l[j])); set.add(p.hlo + ',' + p.hhi); }
      prev = l;
    }
    return set;
  })();
  const key = pos.hlo + ',' + pos.hhi;
  return book.then((set) => set.has(key));
}

// One Stockfish over UCI. post(line) sends a command; call line(text) with each line it prints. Requests run one at
// a time; stop() ends the search in progress (its result is dropped) and skips any request still waiting.
export class Engine {
  constructor(post) {
    this.post = post; this.wait = null; this.lines = null; this.game = undefined; this.multipv = 1; this.epoch = 0;
    this.chain = this.cmd('uci', 'uciok').then(() => { post(`setoption name Hash value ${HASH_MB}`); return this.cmd('isready', 'readyok'); });
  }
  line(s) {
    if (this.lines && s.startsWith('info ') && s.includes(' pv ')) { // a batch is one line per MultiPV slot, slot 1 first
      const t = s.split(' '), at = (k) => t[t.indexOf(k) + 1], sc = t.indexOf('score');
      if ((+at('multipv') || 1) === 1) this.lines.push([]);
      this.lines.at(-1)?.push({ move: at('pv'), s: toScore(t[sc + 1], +t[sc + 2]), depth: +at('depth'), nodes: +at('nodes'), bound: /bound$/.test(t[sc + 3]) });
    }
    if (this.wait && s.startsWith(this.wait.word)) { const w = this.wait; this.wait = null; w.resolve(s); }
  }
  cmd(c, word) { return new Promise((resolve) => { this.wait = { word, resolve }; this.post(c); }); }
  stop() { this.epoch++; if (this.lines) this.post('stop'); }

  // Search fen + moves. Resolves to its lines, best first: [{ move, s, depth, nodes }] (s for the side to move), with
  // Stockfish's own choice as .best. Stockfish prints a batch at the end of each iteration, one more when a limit stops
  // it mid-iteration, and after 3 s one after each line. Those extra batches are half searched: two depths, a bound for
  // the line it was on, and stale bounds printed as scores below it (DECISIONS §39). So the lines are the last complete
  // iteration: the last batch with every line at one depth and no bound, leaving out the batch a limit's stop printed.
  // That's what a level chooses from. .last is the last batch, as Stockfish left it: the review, a hint and a puzzle
  // verdict read that, as before, because as a score for the position it measured as good (§39).
  async go(fen, moves, { multipv = 1, depth, nodes, maxMs = MAX_MS, searchmoves }) {
    if (multipv !== this.multipv) { this.post(`setoption name MultiPV value ${multipv}`); this.multipv = multipv; }
    this.post(`position fen ${fen}${moves.length ? ' moves ' + moves.join(' ') : ''}`);
    const batches = this.lines = [];
    const best = (await this.cmd(`go${depth ? ' depth ' + depth : ''}${nodes ? ' nodes ' + nodes : ''} movetime ${maxMs}${searchmoves ? ' searchmoves ' + searchmoves.join(' ') : ''}`, 'bestmove')).split(' ')[1];
    this.lines = null;
    const done = (b) => b.every((x) => x.depth === b[0].depth && !x.bound), last = batches.at(-1) || [];
    const lines = (last[0]?.depth === depth && done(last) ? batches : batches.slice(0, -1)).findLast(done) || last;
    lines.best = best;
    lines.last = last;
    return lines;
  }

  // The app's requests ({ game, fen, moves, opts }, as engine-worker.js took them before §33):
  //   opts.level (1-8 or a Story rung) [+ style]: { move, score }; opts.hint: { move, score };
  //   opts.analyse: { move, score, second, book }; opts.judge: [moves] → { scores }: each move's score for the mover.
  request(req) {
    const epoch = this.epoch;
    const run = this.chain.then(() => (epoch === this.epoch ? this.serve(req) : Promise.reject('cancelled')));
    this.chain = run.catch(() => {});
    return run.then((r) => (epoch === this.epoch ? r : Promise.reject('cancelled')));
  }
  async serve({ game, fen, moves, opts }) {
    const t0 = Date.now();
    if (game !== this.game) { this.post('ucinewgame'); await this.cmd('isready', 'readyok'); this.game = game; }
    if (opts.judge) { // the moves side by side, in one search, at PUZZLE's budget each
      const list = [...new Set(opts.judge)], l = (await this.go(fen, moves, { multipv: list.length, nodes: PUZZLE.nodes * list.length, maxMs: PUZZLE.maxMs * list.length, searchmoves: list })).last;
      return { scores: opts.judge.map((u) => l.find((x) => x.move === u).s), ms: Date.now() - t0 };
    }
    const pos = new Position(fen);
    for (const u of moves) { const m = pos.moveFromUci(u); if (!m) throw new Error('bad move ' + u); pos.make(m); }
    const roots = pos.legalMoves();
    if (!roots.length) return { move: null, score: 0 };
    if (opts.analyse) {
      const l = (await this.go(fen, moves, { multipv: Math.min(2, roots.length), ...ANALYSE })).last;
      return { move: l[0].move, score: l[0].s, second: l[1] ? l[1].s : null, book: await inBook(pos), depth: l[0].depth, nodes: l[0].nodes, ms: Date.now() - t0 };
    }
    if (opts.hint) { const l = (await this.go(fen, moves, HINT)).last; return { move: l[0].move, score: l[0].s, depth: l[0].depth, nodes: l[0].nodes, ms: Date.now() - t0 }; }
    if (fen === START_FEN) {
      const move = openingMove(game, moves, opts.level, rng);
      if (move && pos.moveFromUci(move)) return { move, book: true, score: null, ms: Date.now() - t0 };
    }
    return { ...await this.play(pos, fen, moves, levelOf(opts.level), opts.style), ms: Date.now() - t0 };
  }

  // A level's move (§4): Stockfish's best `top` moves, then a softmax pick among those near the best. With
  // probability `blunder`, tunnel vision instead: the pick is made from a 1-ply static look that misses recaptures.
  async play(pos, fen, moves, L, style) {
    const roots = pos.legalMoves();
    if (roots.length === 1) return { move: pos.uci(roots[0]), score: 0 };
    let temp = L.temp;
    const variety = temp < 12 && pos.full <= 5; // opening variety for the strongest levels
    if (variety) temp = 12;
    if (L.blunder && rng() < L.blunder) {
      const scored = roots.map((m) => {
        pos.make(m);
        let s = -staticEval(pos);
        // recapture: it sees its piece taken back on the square it moved to, not what the move leaves behind (§39)
        if (L.recapture) for (const r of pos.legalMoves()) if (moveTo(r) === moveTo(m)) { pos.make(r); s = Math.min(s, staticEval(pos)); pos.unmake(); }
        pos.unmake();
        return { m, s };
      });
      const pick = softmaxPick(scored, Math.max(temp, 60));
      return { move: pos.uci(pick.m), score: pick.s, blunder: true };
    }
    const l = await this.go(fen, moves, { multipv: Math.min(roots.length, variety ? Math.max(3, L.top) : L.top), depth: L.depth, nodes: L.nodes, maxMs: L.maxMs });
    const margin = L.margin ?? (temp >= 25 ? Infinity : temp * 4);
    const pool = l.filter((x) => x.s >= l[0].s - margin).map((x) => ({ ...x, m: pos.moveFromUci(x.move) }));
    const lean = style && style.aggression !== 1 ? (style.aggression - 1) * 40 : 0;
    if (lean) for (const x of pool) x.s += lean * pressure(pos, x.m);
    const pick = temp > 0 ? softmaxPick(pool, temp) : { move: l.best }; // no weakening: Stockfish's own choice
    return { move: pick.move, score: (l.find((x) => x.move === pick.move) || l[0]).s, depth: l[0].depth, nodes: l[0].nodes };
  }
}
