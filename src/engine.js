// The engine (DECISIONS §33): Stockfish 19, the lite single-threaded WASM build in src/stockfish/, does every search.
// This module speaks UCI to it and turns its scores into what the app asks for: a level's move, a hint, a position's
// score for the review, or two moves judged side by side. It runs on the page's main thread (Stockfish is the worker)
// and in Node for the tests and tools/calibrate.mjs, over any transport that carries UCI lines both ways.
//
// What's kept of the house engine: its material and piece-square tables, for "tunnel vision" (a level's 1-ply look
// that sees what a move captures, not what it loses). Stockfish can't give that view: its shallowest search already
// resolves captures, and its network is trained to see them coming.
import { openingMove } from './repertoire.js';
import { START_FEN, FLAG_CASTLE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, moveFrom, moveTo, movePromo, setPieceSquareTables, Position, VALUE, gain } from './chess.js';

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
// square it moved to; won replaces settings when five pawns or more ahead, so Pip and Rosa still finish a game.
// From Tomasz to Joon tunnel vision sees recapture, and from Aiko up there's none: before, it gave the queen for a
// minor 8 or more times as often as humans of the level's rating (§39).
// Rosa plays on what she sees. She takes back, grabs pawns and guards the piece she moves, but overlooks a free piece and
// a threat against her. That pays for her reasons (DECISIONS.md#reasons).
const ROSA = { cap: 1500, why: 2.3, piece: -0.3, pawn: 3, even: 0.4, bad: -1.4, take: 3, castle: 1.2, check: 0.8, attack: 0.3, save: -0.4, centre: 2, lost: -2.4 };
export const LEVELS = [
  { depth: 1, top: 99, temp: 1500, blunder: 0.4, eye: { cap: 1500, why: 0.2, take: 10 }, won: { temp: 650 } },
  { depth: 1, top: 10, temp: 1500, blunder: 1, eye: ROSA, won: { temp: 370, eye: { cap: 2000, why: 0.8 } } },
  { depth: 2, top: 7, temp: 305, blunder: 1, eye: { why: 0.7, castle: 6, save: 1 } },
  { depth: 2, top: 5, temp: 185, blunder: 0.48 },
  { depth: 2, top: 5, temp: 120, blunder: 0.26, recapture: true },
  { depth: 4, top: 3, temp: 80, margin: 150, blunder: 0, eye: { why: 1.2 } },
  { nodes: 3500, top: 3, temp: 32, margin: 150, blunder: 0 },
  { nodes: 600000, top: 1, temp: 0, blunder: 0, maxMs: 6000 },
];
// Story-only rungs (§24): between levels 6 and 7 (the captain) and 7 and 8 (the champion).
export const STORY_LEVELS = {
  captain: { nodes: 2500, top: 3, temp: 50, margin: 150, blunder: 0 },
  champion: { nodes: 8000, top: 3, temp: 26, margin: 150, blunder: 0 },
};
// Between Tomasz (5) and Aiko (6), in normal play and on the ladder (DECISIONS.md#added): Femi, Margit and Joon. Named, so levels 1-8
// keep their numbers (repertoire profiles, saves and tests key on them). Set for even steps against people-like players (DECISIONS.md#even-steps).
export const MID_LEVELS = {
  '5a': { depth: 3, top: 4, temp: 90, blunder: 0.2, recapture: true },
  '5b': { depth: 3, top: 4, temp: 85, margin: 150, blunder: 0.12, recapture: true },
  '5c': { depth: 3, top: 4, temp: 85, margin: 150, blunder: 0.02, recapture: true },
};
export const levelOf = (level) => (typeof level === 'string' ? STORY_LEVELS[level] || MID_LEVELS[level] : LEVELS[level - 1]);
export const HINT = { nodes: 300000, maxMs: 2000 };
// The review (§18-19): every position at this budget, with the two best moves, so `second` says whether the best was
// the only good one. Puzzles and Try again (§22, §28): two moves searched side by side, at this budget each.
export const ANALYSE = { nodes: 100000, maxMs: 1500 };
export const PUZZLE = { nodes: 100000, maxMs: 500 };
const HASH_MB = 16, MAX_MS = 8000; // the same hash everywhere, so a level plays the same on every device

let rng = Math.random;
export function seedRandom(seed) {
  let s = seed >>> 0 || 1;
  rng = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// Why a person would play a move (21 December review, ranks 1, 2 and 3; DECISIONS.md#reasons): a head start in the choice,
// in units of the level's temperature, so it means the same at every level. The sizes come from what Maia-2 says people
// play in the review's games. A capture that wins a piece or a pawn, comes out level or loses; take: extra for taking back
// what was just captured. A move that gives check, castles, attacks something, saves something, pushes a passed pawn or
// one nobody can stop, or heads for the centre. Against it: an edge pawn, a piece back to the first rank, or a move to
// where the piece or pawn is lost. trade: more for a level swap of pieces when winning, or from `ahead` centipawns.
// An opponent's habit (`style` in opponents.js, DECISIONS.md#style-habits) replaces some of these. Two are only habits: king,
// moves at the other king, and storm, a pawn move on the wing where that king stands.
export const WHY = {
  piece: 4, pawn: 3.5, even: 1, bad: -3, take: 2.5, trade: 1,
  castle: 2.3, check: 2.2, attack: 1.7, save: 2, passer: 2, push: 3, centre: 1.3, edge: -1, home: -1.4, lost: -5, lostPawn: -2.5,
  king: 0, storm: 0,
};
// Two scores in centipawns: cap, where a lead stops counting, and mate, how far above that a mate in one stands (half as
// far for mate in two, and so on). why scales the reasons, for a level that should miss them.
const EYE = { ...WHY, cap: 5000, mate: 140, why: 1 };

// A passed pawn move that wins the race alone: only pawns and a king left against it, and the king too far away.
function unstoppable(pos, m) {
  const from = moveFrom(m), me = pos.side, foe = me ^ 1, up = me ? -16 : 16, f = from & 7;
  if ((pos.board[from] & 7) !== PAWN || (moveTo(m) & 7) !== f) return false;
  for (const t of [KNIGHT, BISHOP, ROOK, QUEEN]) if (pos.count[foe << 3 | t]) return false;
  let steps = 0;
  for (let q = from + up; !(q & 0x88); q += up, steps++) {
    if (pos.board[q]) return false;
    for (const s of [q - 1, q + 1]) if (!(s & 0x88) && pos.board[s] === (foe << 3 | PAWN)) return false;
  }
  if (steps === 6) steps = 5; // two squares at once
  const k = pos.kings[foe];
  return Math.max(Math.abs((k & 7) - f), Math.abs((k >> 4) - (me ? 0 : 7))) > steps;
}

// The pieces of `side` the other side could win where they stand, undefended or attacked by something cheaper: square → pawns.
const caps = new Int32Array(256);
function loose(pos, side) {
  const { side: was, ep, board: b } = pos, out = new Map();
  pos.side = side ^ 1; pos.ep = -1; // as if it were the other side's move
  const n = pos.gen(caps, 0, false);
  pos.side = was; pos.ep = ep;
  for (let i = 0; i < n; i++) {
    const q = moveTo(caps[i]), v = VALUE[b[q] & 7], w = pos.isAttacked(q, side) ? v - (VALUE[b[moveFrom(caps[i])] & 7] || 20) : v;
    if (w > (out.get(q) || 0)) out.set(q, w);
  }
  return out;
}
const total = (l) => { let s = 0; for (const v of l.values()) s += v; return s; };
const edge = (q) => Math.max(Math.abs((q >> 4) - 3.5), Math.abs((q & 7) - 3.5));

// A pawn move on the wing where the other king has castled.
function storms(pos, m) {
  const k = pos.kings[pos.side ^ 1] & 7, f = moveFrom(m) & 7;
  return (k >= 5 && f >= 5) || (k <= 2 && f <= 2);
}

// How many temperatures of head start each move gets, read from the board alone. `back` is the square the opponent just
// captured on, or -1.
function reasons(pos, K, back, winning) {
  const b = pos.board, me = pos.side, them = (me ^ 1) << 3, up = me ? -16 : 16, home = me ? 7 : 0, mine = total(loose(pos, me)), theirs = loose(pos, me ^ 1);
  return (m) => {
    const from = moveFrom(m), to = moveTo(m), pc = b[from] & 7, quiet = !b[to] && !movePromo(m);
    let s = K.king ? K.king * pressure(pos, m) : 0;
    if (K.storm && pc === PAWN && storms(pos, m)) s += K.storm;
    if (!quiet) {
      const g = gain(pos, m);
      s += g >= 3 ? K.piece : g > 0 ? K.pawn : g < 0 ? K.bad : K.even;
      if (to === back && g >= 0) s += K.take;
      if (winning && g === 0 && VALUE[pc] >= 3) s += K.trade;
    } else if (m & FLAG_CASTLE) s += K.castle;
    else if (pc === PAWN) {
      let passed = true;
      for (let q = from + up; !(q & 0x88); q += up) for (const x of [q - 1, q, q + 1]) if (!(x & 0x88) && b[x] === (them | PAWN)) passed = false;
      s += unstoppable(pos, m) ? K.push : passed ? K.passer : (from & 7) % 7 === 0 ? K.edge : 0;
    } else if (pc !== ROOK) {
      if (pc !== KING || !pos.count[them | QUEEN]) s += K.centre * (edge(from) - edge(to)) / 3; // a king only once the queen is off
      if (pc !== KING && to >> 4 === home && from >> 4 !== home) s += K.home;
    }
    pos.make(m);
    if (pos.inCheck()) s += K.check;
    const left = loose(pos, me), now = loose(pos, me ^ 1);
    pos.unmake();
    if (quiet && left.has(to)) return s + (pc === PAWN ? K.lostPawn : K.lost);
    for (const [q, v] of now) if (v > (theirs.get(q) || 0)) { s += K.attack; break; }
    return quiet && total(left) < mine ? s + K.save : s;
  };
}

// Pick by score and head start (x.lead).
function softmaxPick(scored, temp, K) {
  // Clamp so that "mate" isn't infinitely attractive to weak levels (they can miss mates).
  // A mate gets no head start, so a slower one can't pass a quicker one.
  const v = scored.map(({ s, lead }) => (s > MATE_BOUND ? K.cap + K.mate / Math.ceil((MATE - s) / 2) : Math.max(-1500, Math.min(K.cap, s)) + lead * temp));
  const top = Math.max(...v), w = v.map((x) => Math.exp((x - top) / temp));
  let r = rng() * w.reduce((a, c) => a + c, 0);
  for (let i = 0; i < scored.length; i++) { r -= w[i]; if (r <= 0) return scored[i]; }
  return scored[0];
}

// How much a move bothers the other king: a check 1, a move to within two squares of it a half. K.king weighs it.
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
      this.lines.at(-1)?.push({ move: at('pv'), pv: s.slice(s.indexOf(' pv ') + 4), s: toScore(t[sc + 1], +t[sc + 2]), depth: +at('depth'), nodes: +at('nodes'), bound: /bound$/.test(t[sc + 3]) });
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
  //   opts.analyse: { move, score, second, book, pv, alt: { score, pv } }, the best line and the next; opts.judge: [moves] → { scores }: each move's score for the mover.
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
      const full = await this.go(fen, moves, { multipv: Math.min(2, roots.length), ...ANALYSE }), l = full.last;
      // The lines, for the coach's reasons (DECISIONS.md#coach-reasons). A limit's stop cuts lines short, so each is the longer of the two batches'.
      const pv = [...l, ...full].filter((x) => x.move === l[0].move).reduce((a, x) => (x.pv.length > a.length ? x.pv : a), '').trim().split(' ');
      const alt = full.find((x) => x.move !== l[0].move);
      return { move: l[0].move, score: l[0].s, second: l[1] ? l[1].s : null, pv, alt: alt ? { score: alt.s, pv: alt.pv.trim().split(' ') } : null, book: await inBook(pos), depth: l[0].depth, nodes: l[0].nodes, ms: Date.now() - t0 };
    }
    if (opts.hint) { const l = (await this.go(fen, moves, HINT)).last; return { move: l[0].move, score: l[0].s, depth: l[0].depth, nodes: l[0].nodes, ms: Date.now() - t0 }; }
    if (fen === START_FEN) {
      const move = openingMove(game, moves, opts.level, rng);
      if (move && pos.moveFromUci(move)) return { move, book: true, quick: true, score: null, ms: Date.now() - t0 };
    }
    return { ...await this.play(pos, fen, moves, levelOf(opts.level), opts.style), ms: Date.now() - t0 };
  }

  // A level's move (§4): Stockfish's best `top` moves, then a softmax pick among those near the best. With
  // probability `blunder`, tunnel vision instead: the pick is made from a 1-ply static look that misses recaptures.
  async play(pos, fen, moves, L, style) {
    // Well ahead, a person stops looking at one move and finishes the game: no tunnel vision (it stalemates, and never sees a mate)
    // and no habit.
    if (L.blunder && staticEval(pos) >= 500) { L = { ...L, blunder: 0, ...L.won }; style = null; }
    const all = pos.legalMoves(), K = L.temp ? { ...EYE, ...L.eye, ...style } : { cap: 1500, mate: 0 }; // Neutro needs no reasons
    // Promote to a queen (REVIEW rank 8), unless a lesser piece mates and a queen doesn't, or a queen is stalemate.
    // ponytail: a knight that wins by a fork is missed too; compare scores if a strong level ever needs it.
    const end = (m) => { pos.make(m); const r = pos.hasLegalMove() ? '' : pos.inCheck() ? 'mate' : 'stale'; pos.unmake(); return r; };
    const roots = L.temp ? all.filter((m) => {
      if (!movePromo(m) || movePromo(m) === QUEEN) return true;
      const q = end((m & ~(7 << 14)) | (QUEEN << 14));
      return q === 'stale' || (end(m) === 'mate' && !q);
    }) : all;
    const back = pos.n && pos.uCap[pos.n - 1] ? moveTo(pos.uMove[pos.n - 1]) : -1;
    if (roots.length === 1) return { move: pos.uci(roots[0]), score: 0, quick: true };
    let temp = L.temp;
    const variety = temp < 12 && pos.full <= 5; // opening variety for the strongest levels
    if (variety) temp = 12;
    if (L.blunder && rng() < L.blunder) {
      const why = reasons(pos, K, back);
      const scored = roots.map((m) => {
        pos.make(m);
        let s = -staticEval(pos);
        // recapture: it sees its piece taken back on the square it moved to, not what the move leaves behind (§39)
        if (L.recapture) for (const r of pos.legalMoves()) if (moveTo(r) === moveTo(m)) { pos.make(r); s = Math.min(s, staticEval(pos)); pos.unmake(); }
        pos.unmake();
        return { m, s, lead: K.why * why(m) };
      });
      const pick = softmaxPick(scored, Math.max(temp, 60), K);
      const [a, b] = scored.map((x) => x.s + x.lead * temp).sort((x, y) => y - x);
      return { move: pos.uci(pick.m), score: pick.s, blunder: true, quick: moveTo(pick.m) === back, close: b > a - 25 };
    }
    const l = await this.go(fen, moves, { multipv: Math.min(roots.length, variety ? Math.max(3, L.top) : L.top), depth: L.depth, nodes: L.nodes, maxMs: L.maxMs, searchmoves: roots.length < all.length ? roots.map((m) => pos.uci(m)) : undefined });
    const margin = L.margin ?? (temp >= 25 ? Infinity : temp * 4);
    const pool = l.filter((x) => x.s >= l[0].s - margin).map((x) => ({ ...x, m: pos.moveFromUci(x.move), lead: 0 }));
    const winning = l[0].s >= 500;
    // Won, with a pawn nobody can stop: pushing it is always among the choices, even below the level's few lines.
    if (L.temp && winning) for (const m of roots) if (unstoppable(pos, m) && end(m) !== 'stale' && !pool.some((x) => x.m === m)) pool.push({ move: pos.uci(m), m, s: pool.at(-1).s });
    // Ahead, a player with that habit weighs every even swap of pieces too, unless one move stands out or something can be won.
    const ahead = l[0].s >= (K.ahead ?? 500);
    if (K.ahead && ahead && pool.length > 1 && !pool.some((x) => gain(pos, x.m) > 0)) for (const m of roots) if (VALUE[pos.board[moveTo(m)] & 7] >= 3 && gain(pos, m) === 0 && !pool.some((x) => x.m === m)) pool.push({ move: pos.uci(m), m, s: pool.at(-1).s });
    if (L.temp) { const why = reasons(pos, K, back, ahead); for (const x of pool) x.lead = K.why * why(x.m); }
    const pick = temp > 0 ? softmaxPick(pool, temp, K) : { move: l.best }; // no weakening: Stockfish's own choice
    return { move: pick.move, score: (l.find((x) => x.move === pick.move) || l[0]).s, depth: l[0].depth, nodes: l[0].nodes, quick: moveTo(pos.moveFromUci(pick.move)) === back, close: l[1]?.s > l[0].s - 25 };
  }
}
