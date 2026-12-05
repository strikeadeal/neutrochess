// Search and evaluation. Runs inside a Web Worker in the app, and directly in Node for tests/calibration.
import { BOOK } from './book.js';
import {
  WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  FLAG_EP, N_OFF, B_DIR, R_DIR, setPieceSquareTables, Position,
} from './chess.js';

const INF = 32000, MATE = 31000, MATE_BOUND = 30000, MAX_PLY = 96;

// ---------- Evaluation (centipawns, original tables for this project) ----------
const MG_VAL = [0, 100, 320, 335, 480, 950, 0];
const EG_VAL = [0, 125, 300, 325, 530, 960, 0];
const PHASE = [0, 0, 1, 1, 2, 4, 0];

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

const PASSED_MG = [0, 5, 8, 14, 26, 42, 65, 0], PASSED_EG = [0, 12, 18, 32, 55, 90, 135, 0];
const KING_ATTACK = [0, 0, 6, 14, 24, 36, 50, 64, 78, 92, 104, 116, 126, 136, 144, 150];
// Chebyshev distance by 0x88 difference
const DIST = new Int8Array(240);
for (let a = 0; a < 128; a++) for (let b = 0; b < 128; b++) {
  if ((a | b) & 0x88) continue;
  DIST[a - b + 119] = Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
}
const CENTER_DIST = (sq) => Math.max(3 - (sq >> 4), (sq >> 4) - 4, 0) + Math.max(3 - (sq & 7), (sq & 7) - 4, 0);

const pawnFiles = new Int8Array(16);
const pawnMin = new Int8Array(16), pawnMax = new Int8Array(16);
const pieceSq = new Int16Array(32);

const LAZY = 280;

// Score from the side to move's point of view. With a window, may return a cheap
// material+PST estimate when that is clearly outside it (lazy evaluation).
export function evaluate(pos, style, alpha = -INF, beta = INF) {
  const b = pos.board, c = pos.count;
  let phase = c[KNIGHT] + c[BISHOP] + c[8 | KNIGHT] + c[8 | BISHOP] + 2 * (c[ROOK] + c[8 | ROOK]) + 4 * (c[QUEEN] + c[8 | QUEEN]);
  if (phase > 24) phase = 24;
  if (alpha > -INF) {
    let lazy = ((pos.mg * phase + pos.eg * (24 - phase)) / 24) | 0;
    if (pos.side !== WHITE) lazy = -lazy;
    lazy += 10;
    if (lazy - LAZY >= beta || lazy + LAZY <= alpha) return lazy;
  }
  let mg = pos.mg, eg = pos.eg, np = 0;
  pawnFiles.fill(0); pawnMin.fill(8); pawnMax.fill(-1);
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = b[sq];
    if (!p) continue;
    pieceSq[np++] = sq;
    if ((p & 7) === PAWN) {
      const k = (p >> 3) * 8 + (sq & 7), r = sq >> 4;
      pawnFiles[k]++;
      if (r < pawnMin[k]) pawnMin[k] = r;
      if (r > pawnMax[k]) pawnMax[k] = r;
    }
  }
  const wk = pos.kings[WHITE], bk = pos.kings[BLACK];
  let wAtt = 0, bAtt = 0, wBish = 0, bBish = 0;
  for (let i = 0; i < np; i++) {
    const sq = pieceSq[i], p = b[sq];
    const type = p & 7, c = p >> 3, sign = c === WHITE ? 1 : -1, f = sq & 7, r = sq >> 4;
    if (type === PAWN) {
      const own = c * 8, opp = (c ^ 1) * 8;
      if (pawnFiles[own + f] > 1) { mg -= 6 * sign; eg -= 10 * sign; } // doubled (counted per pawn)
      if ((f === 0 || !pawnFiles[own + f - 1]) && (f === 7 || !pawnFiles[own + f + 1])) { mg -= 10 * sign; eg -= 12 * sign; }
      let passed = true;
      for (let ff = f > 0 ? f - 1 : 0, fe = f < 7 ? f + 1 : 7; ff <= fe; ff++) {
        if (c === WHITE ? pawnMax[opp + ff] > r : pawnMin[opp + ff] < r) { passed = false; break; }
      }
      if (passed) {
        const rr = c === WHITE ? r : 7 - r;
        mg += PASSED_MG[rr] * sign; eg += PASSED_EG[rr] * sign;
        if (rr > 2) { // king proximity to the square in front matters in endgames
          const ahead = sq + (c === WHITE ? 16 : -16);
          eg += (DIST[(c === WHITE ? bk : wk) - ahead + 119] * 5 - DIST[(c === WHITE ? wk : bk) - ahead + 119] * 2) * sign;
        }
      }
    } else if (type === KNIGHT) {
      const ek = c === WHITE ? bk : wk;
      let mob = 0, att = 0;
      for (let k = 0; k < 8; k++) {
        const t = sq + N_OFF[k];
        if (t & 0x88) continue;
        const q = b[t];
        if (!q || (q >> 3) !== c) mob++;
        if (DIST[t - ek + 119] <= 1) att++;
      }
      mg += (mob - 4) * 4 * sign; eg += (mob - 4) * 4 * sign;
      if (c === WHITE) wAtt += att; else bAtt += att;
    } else if (type === BISHOP || type === ROOK) {
      const ek = c === WHITE ? bk : wk, dirs = type === BISHOP ? B_DIR : R_DIR;
      let mob = 0, att = 0;
      for (let k = 0; k < 4; k++) {
        const d = dirs[k];
        for (let t = sq + d; !(t & 0x88); t += d) {
          const q = b[t];
          if (DIST[t - ek + 119] <= 1) att++;
          if (q) { if ((q >> 3) !== c) mob++; break; }
          mob++;
        }
      }
      if (type === BISHOP) { mg += (mob - 6) * 4 * sign; eg += (mob - 6) * 5 * sign; if (c === WHITE) wBish++; else bBish++; }
      else {
        mg += (mob - 7) * 2 * sign; eg += (mob - 7) * 4 * sign;
        const own = c * 8, opp = (c ^ 1) * 8;
        if (!pawnFiles[own + f]) {
          if (!pawnFiles[opp + f]) { mg += 24 * sign; eg += 10 * sign; } else { mg += 12 * sign; eg += 5 * sign; }
        }
      }
      if (c === WHITE) wAtt += att; else bAtt += att;
    } else if (type === QUEEN) {
      // ponytail: queen uses tropism instead of a ray walk (eval speed); add queen mobility if play suffers
      const ek = c === WHITE ? bk : wk, d = DIST[sq - ek + 119];
      mg += (4 - d) * 3 * sign;
      if (d <= 2) { if (c === WHITE) wAtt += 3; else bAtt += 3; }
    }
  }
  if (wBish >= 2) { mg += 30; eg += 50; }
  if (bBish >= 2) { mg -= 30; eg -= 50; }
  // King attack only counts with a queen on the board
  const aggr = style ? style.aggression : 1;
  if (c[QUEEN]) mg += (KING_ATTACK[Math.min(15, wAtt)] * aggr) | 0;
  if (c[8 | QUEEN]) mg -= (KING_ATTACK[Math.min(15, bAtt)] * aggr) | 0;
  // Pawn shelter in front of a castled-looking king
  mg += shelter(b, wk, WHITE) - shelter(b, bk, BLACK);

  let score = ((mg * phase + eg * (24 - phase)) / 24) | 0;

  // Endgame knowledge: drive a lone king to the edge; damp drawish material edges.
  const wPieces = c[KNIGHT] * 3 + c[BISHOP] * 3 + c[ROOK] * 5 + c[QUEEN] * 9;
  const bPieces = c[8 | KNIGHT] * 3 + c[8 | BISHOP] * 3 + c[8 | ROOK] * 5 + c[8 | QUEEN] * 9;
  if (!c[8 | PAWN] && bPieces === 0 && wPieces >= 5) score += 12 * CENTER_DIST(bk) + 4 * (14 - manhattan(wk, bk)) + 300;
  if (!c[PAWN] && wPieces === 0 && bPieces >= 5) score -= 12 * CENTER_DIST(wk) + 4 * (14 - manhattan(wk, bk)) + 300;
  if (score > 0 && !c[PAWN] && wPieces - bPieces < 4) score >>= 2;
  if (score < 0 && !c[8 | PAWN] && bPieces - wPieces < 4) score = -((-score) >> 2);

  score += pos.side === WHITE ? 10 : -10; // tempo
  return pos.side === WHITE ? score : -score;
}

const manhattan = (a, b) => Math.abs((a >> 4) - (b >> 4)) + Math.abs((a & 7) - (b & 7));

function shelter(b, k, c) {
  const r = k >> 4;
  if (c === WHITE ? r > 1 : r < 6) return 0;
  const fwd = c === WHITE ? 16 : -16, pawn = (c << 3) | PAWN;
  let s = 0;
  for (let df = -1; df <= 1; df++) {
    const f = (k & 7) + df;
    if (f < 0 || f > 7) continue;
    const s1 = k + df + fwd, s2 = s1 + fwd;
    if (b[s1] === pawn) s += 12; else if (b[s2] === pawn) s += 6; else s -= 10;
  }
  return s;
}

// ---------- Search ----------
const TT_BITS = 19, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
const ttKey = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE);
const ttScore = new Int16Array(TT_SIZE), ttDepth = new Int8Array(TT_SIZE), ttFlag = new Uint8Array(TT_SIZE);
const EXACT = 1, LOWER = 2, UPPER = 3;

const moveBuf = new Int32Array(MAX_PLY * 256), scoreBuf = new Int32Array(MAX_PLY * 256);
const killers = new Int32Array(MAX_PLY * 2);
const history = new Int32Array(16 * 128);
const LMR = [];
for (let d = 0; d < 64; d++) { LMR[d] = []; for (let m = 0; m < 64; m++) LMR[d][m] = d && m ? Math.floor(0.75 + Math.log(d) * Math.log(m) / 2.25) : 0; }

let S = null; // current search state

export function clearMemory() {
  ttKey.fill(0); ttMove.fill(0); ttDepth.fill(0); ttFlag.fill(0);
  history.fill(0); killers.fill(0);
}

function timeUp() {
  if (S.stopped) return true;
  if (!S.armed) return false; // depth 1 always completes
  if (S.nodes >= S.maxNodes || Date.now() >= S.deadline) S.stopped = true;
  return S.stopped;
}

function isDraw(pos) {
  if (pos.half >= 100 || pos.insufficient()) return true;
  const n = pos.n, lo = pos.hlo, hi = pos.hhi, stop = Math.max(0, n - pos.half);
  for (let k = n - 2; k >= stop; k -= 2) if (pos.kLo[k] === lo && pos.kHi[k] === hi) return true;
  return false;
}

const VICTIM = [0, 100, 300, 310, 500, 900, 0];

function scoreMoves(pos, off, end, ply, tt) {
  const b = pos.board;
  for (let i = off; i < end; i++) {
    const m = moveBuf[i], to = (m >> 7) & 127, p = b[m & 127];
    let s;
    if (m === tt) s = 2000000;
    else {
      const victim = (m & FLAG_EP) ? PAWN : (b[to] & 7), promo = (m >> 14) & 7;
      if (victim || promo === QUEEN) s = 1000000 + VICTIM[victim] * 10 + (promo === QUEEN ? 8000 : 0) - (p & 7);
      else if (promo) s = -100000; // underpromotions last
      else if (m === killers[ply * 2]) s = 900000;
      else if (m === killers[ply * 2 + 1]) s = 800000;
      else s = history[p * 128 + to];
    }
    scoreBuf[i] = s;
  }
}

function pickNext(i, end) {
  let best = i;
  for (let j = i + 1; j < end; j++) if (scoreBuf[j] > scoreBuf[best]) best = j;
  if (best !== i) {
    const m = moveBuf[i], s = scoreBuf[i];
    moveBuf[i] = moveBuf[best]; scoreBuf[i] = scoreBuf[best];
    moveBuf[best] = m; scoreBuf[best] = s;
  }
  return moveBuf[i];
}

function hasNonPawn(pos, c) {
  const k = c << 3, n = pos.count;
  return n[k | KNIGHT] + n[k | BISHOP] + n[k | ROOK] + n[k | QUEEN] > 0;
}

function qsearch(pos, alpha, beta, ply) {
  S.nodes++;
  if ((S.nodes & 2047) === 0 && timeUp()) return 0;
  if (ply > S.seldepth) S.seldepth = ply;
  const stand = evaluate(pos, S.style, alpha, beta);
  if (ply >= MAX_PLY - 1) return stand;
  if (stand >= beta) return stand;
  if (stand > alpha) alpha = stand;
  const off = ply * 256, end = pos.gen(moveBuf, off, false), b = pos.board, them = pos.side ^ 1;
  scoreMoves(pos, off, end, ply, 0);
  let best = stand;
  for (let i = off; i < end; i++) {
    const m = pickNext(i, end), to = (m >> 7) & 127, promo = (m >> 14) & 7;
    const victim = (m & FLAG_EP) ? PAWN : (b[to] & 7), attacker = b[m & 127] & 7;
    if (!promo) {
      if (stand + VICTIM[victim] + 200 <= alpha) continue; // delta pruning
      if (VICTIM[attacker] > VICTIM[victim] && pos.isAttacked(to, them)) continue; // likely losing capture
    } else if (promo !== QUEEN) continue;
    pos.make(m);
    if (!pos.lastMoveLegal()) { pos.unmake(); continue; }
    const s = -qsearch(pos, -beta, -alpha, ply + 1);
    pos.unmake();
    if (S.stopped) return 0;
    if (s > best) {
      best = s;
      if (s > alpha) { alpha = s; if (s >= beta) break; }
    }
  }
  return best;
}

function negamax(pos, alpha, beta, depth, ply, allowNull) {
  if (depth <= 0) return qsearch(pos, alpha, beta, ply);
  S.nodes++;
  if ((S.nodes & 2047) === 0 && timeUp()) return 0;
  const pvNode = beta - alpha > 1;
  if (isDraw(pos)) return 0;
  if (ply >= MAX_PLY - 1) return evaluate(pos, S.style);
  // Mate distance pruning
  alpha = Math.max(alpha, -MATE + ply); beta = Math.min(beta, MATE - ply - 1);
  if (alpha >= beta) return alpha;

  const inCheck = pos.inCheck();
  if (inCheck) depth++;

  const idx = pos.hlo & TT_MASK;
  let tt = 0;
  if (ttKey[idx] === pos.hhi && ttFlag[idx]) {
    tt = ttMove[idx];
    if (!pvNode && ttDepth[idx] >= depth) {
      let s = ttScore[idx];
      if (s > MATE_BOUND) s -= ply; else if (s < -MATE_BOUND) s += ply;
      const f = ttFlag[idx];
      if (f === EXACT || (f === LOWER && s >= beta) || (f === UPPER && s <= alpha)) return s;
    }
  }

  const stat = inCheck ? -INF : evaluate(pos, S.style);
  if (!pvNode && !inCheck) {
    if (depth <= 6 && stat - 85 * depth >= beta && Math.abs(beta) < MATE_BOUND) return stat;
    if (allowNull && depth >= 3 && stat >= beta && hasNonPawn(pos, pos.side)) {
      const R = 3 + (depth >= 8 ? 1 : 0);
      pos.makeNull();
      const s = -negamax(pos, -beta, -beta + 1, depth - 1 - R, ply + 1, false);
      pos.unmakeNull();
      if (S.stopped) return 0;
      if (s >= beta) return s >= MATE_BOUND ? beta : s;
    }
  }

  const off = ply * 256, end = pos.gen(moveBuf, off, true), b = pos.board;
  scoreMoves(pos, off, end, ply, tt);
  let best = -INF, bestMove = 0, legal = 0, flag = UPPER;
  const futile = !pvNode && !inCheck && depth <= 3 && stat + 110 + 120 * depth <= alpha;
  for (let i = off; i < end; i++) {
    const m = pickNext(i, end), to = (m >> 7) & 127;
    const quiet = !b[to] && !(m & (FLAG_EP | (7 << 14)));
    if (quiet && legal > 0 && !inCheck && !pvNode && Math.abs(alpha) < MATE_BOUND) {
      if (futile) continue;
      if (depth <= 3 && legal > 3 + depth * depth * 2) continue; // late move pruning
    }
    const piece = b[m & 127];
    pos.make(m);
    if (!pos.lastMoveLegal()) { pos.unmake(); continue; }
    legal++;
    const givesCheck = pos.inCheck();
    let s;
    if (legal === 1) s = -negamax(pos, -beta, -alpha, depth - 1, ply + 1, true);
    else {
      let r = 0;
      if (depth >= 3 && quiet && !inCheck && !givesCheck && legal > 3) {
        r = LMR[Math.min(depth, 63)][Math.min(legal, 63)];
        if (pvNode) r--;
        if (m === killers[ply * 2] || m === killers[ply * 2 + 1]) r--;
        r = Math.max(0, Math.min(r, depth - 2));
      }
      s = -negamax(pos, -alpha - 1, -alpha, depth - 1 - r, ply + 1, true);
      if (s > alpha && r > 0) s = -negamax(pos, -alpha - 1, -alpha, depth - 1, ply + 1, true);
      if (s > alpha && s < beta) s = -negamax(pos, -beta, -alpha, depth - 1, ply + 1, true);
    }
    pos.unmake();
    if (S.stopped) return 0;
    if (s > best) {
      best = s; bestMove = m;
      if (s > alpha) {
        alpha = s; flag = EXACT;
        if (s >= beta) {
          flag = LOWER;
          if (quiet) {
            if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m; }
            const h = (history[piece * 128 + to] += depth * depth);
            if (h > 600000) for (let k = 0; k < history.length; k++) history[k] >>= 1;
          }
          break;
        }
      }
    }
  }
  if (!legal) return inCheck ? -MATE + ply : 0;
  let store = best;
  if (store > MATE_BOUND) store += ply; else if (store < -MATE_BOUND) store -= ply;
  ttKey[idx] = pos.hhi; ttMove[idx] = bestMove; ttScore[idx] = store; ttDepth[idx] = depth; ttFlag[idx] = flag;
  return best;
}

// ---------- Levels ----------
// depth/nodes cap the search; temp is the softmax temperature (cp) for choosing among root moves;
// blunder is the per-move chance of "tunnel vision" (choosing from a 1-ply view with no recaptures).
// Calibration notes and measurements: DECISIONS.md §12.
export const LEVELS = [
  { depth: 1, nodes: 3000, temp: 300, top: 99, blunder: 0.4 },
  { depth: 1, nodes: 5000, temp: 230, top: 8, blunder: 0.3 },
  { depth: 2, nodes: 10000, temp: 160, top: 7, blunder: 0.18 },
  { depth: 2, nodes: 15000, temp: 80, top: 5, blunder: 0.09 },
  { depth: 3, nodes: 30000, temp: 55, top: 4, blunder: 0.045 },
  { depth: 6, nodes: 90000, temp: 30, top: 3, blunder: 0.015 },
  { depth: 64, nodes: 200000, temp: 20, top: 3, blunder: 0.01 },
  { depth: 64, nodes: 1200000, temp: 0, top: 1, blunder: 0, maxMs: 6000 },
];
// Story-only rungs (DECISIONS §24): the same knobs, set between levels 6 and 7 (the captain) and 7 and 8 (the champion),
// where the steps are ~550 points. Never used in normal play, so the eight levels above are untouched.
export const STORY_LEVELS = {
  captain: { depth: 7, nodes: 130000, temp: 25, top: 3, blunder: 0.012 },
  champion: { depth: 64, nodes: 300000, temp: 15, top: 3, blunder: 0.006, maxMs: 5000 },
};
export const levelOf = (level) => (typeof level === 'string' ? STORY_LEVELS[level] : LEVELS[level - 1]);
export const HINT = { depth: 64, nodes: 600000, temp: 0, blunder: 0, maxMs: 2000 };
// Post-game review scores every position at this budget (DECISIONS §18-19). exact: no opening variety, and a forced
// move is searched rather than played at once, so every score is a real one. margin: other moves within this many
// centipawns of the best are scored exactly, so `second` tells whether the best move was the only good one.
export const ANALYSE = { depth: 64, nodes: 50000, temp: 0, blunder: 0, maxMs: 400, exact: true, margin: 120 };
// Puzzles (DECISIONS §22): a move the puzzle's line doesn't have is scored against the line's move, each by a search of
// the position after it. Playing levels, hints and the review don't use this.
export const PUZZLE = { depth: 64, nodes: 100000, temp: 0, blunder: 0, maxMs: 500, exact: true };
// Scores for each UCI move from `pos`, from the mover's side (a checkmate is MATE - 1).
export function judge(pos, moves, opts = PUZZLE) {
  return moves.map((u) => {
    const m = pos.moveFromUci(u);
    if (!m) throw new Error('bad move ' + u);
    pos.make(m);
    const s = !pos.hasLegalMove() ? (pos.inCheck() ? MATE - 1 : 0) : -think(pos, opts).score;
    pos.unmake();
    return s;
  });
}

// Opening-book positions, built on first use. The lines are sorted, so each one only replays from where it
// leaves the previous one.
let book = null;
export function inBook(pos) {
  if (!book) {
    book = new Set();
    const p = new Position();
    let prev = [];
    for (const line of BOOK.split('\n')) {
      const l = line.split(' ');
      let c = 0;
      while (c < prev.length && prev[c] === l[c]) c++;
      for (let i = prev.length; i > c; i--) p.unmake();
      for (let i = c; i < l.length; i++) { p.make(p.moveFromUci(l[i])); book.add(p.hlo + ',' + p.hhi); }
      prev = l;
    }
  }
  return book.has(pos.hlo + ',' + pos.hhi);
}

let rng = Math.random;
export function seedRandom(seed) {
  let s = seed >>> 0 || 1;
  rng = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// Search the position and pick a move according to `opts` (a LEVELS entry or similar).
// Returns { move, score, depth, nodes, ms } — move is 0 only if there are no legal moves.
export function think(pos, opts) {
  const t0 = Date.now();
  const maxMs = opts.maxMs ?? 8000;
  pos.computeHash(); // refresh incremental PST scores in case the position predates the tables
  S = { nodes: 0, maxNodes: opts.nodes ?? 1e9, deadline: t0 + maxMs, stopped: false, armed: false, seldepth: 0, style: opts.style || null };
  const roots = pos.legalMoves();
  if (!roots.length) return { move: 0, score: 0, depth: 0, nodes: 0, ms: 0 };
  if (roots.length === 1 && !opts.exact) return { move: roots[0], score: 0, depth: 0, nodes: 0, ms: Date.now() - t0 };

  // Opening variety for the strongest levels: a little temperature for the first moves.
  let temp = opts.temp;
  if (temp < 12 && pos.full <= 5 && !opts.exact) temp = 12;

  if (opts.blunder && rng() < opts.blunder) {
    // Tunnel vision: static 1-ply view (sees what it captures, not what it loses).
    const scored = roots.map((m) => { pos.make(m); const s = -evaluate(pos, S.style); pos.unmake(); return { m, s }; });
    const pick = softmaxPick(scored, Math.max(temp, 60));
    return { move: pick.m, score: pick.s, depth: 0, nodes: roots.length, ms: Date.now() - t0, blunder: true };
  }

  // Weak levels score every root move exactly; strong ones only those within `margin` of the best.
  const margin = opts.margin ?? (temp >= 25 ? 2 * INF : temp * 4);
  let ranked = roots.map((m) => ({ m, s: 0 }));
  // Order root moves once by a quick static guess so depth 1 starts sensibly.
  ranked.forEach((r) => { pos.make(r.m); r.s = -qsearchRoot(pos); pos.unmake(); });
  ranked.sort((a, b) => b.s - a.s);
  let completed = null, depthDone = 0;
  const maxDepth = Math.min(opts.depth ?? 64, MAX_PLY - 10);
  for (let depth = 1; depth <= maxDepth; depth++) {
    let best = -INF;
    const scores = [];
    for (let i = 0; i < ranked.length; i++) {
      const m = ranked[i].m;
      pos.make(m);
      let s;
      // Mate/stalemate right after a root move is exact at any depth (depth-1 levels would otherwise
      // drop into quiescence, which can't see checkmate, and never finish a won game).
      if (!pos.hasLegalMove()) s = pos.inCheck() ? MATE - 1 : 0;
      else if (i === 0) s = -negamax(pos, -INF, INF, depth - 1, 1, true);
      else {
        const low = Math.max(-INF + 1, best - margin);
        s = -negamax(pos, -low - 1, -low, depth - 1, 1, true);
        if (s > low && !S.stopped) s = -negamax(pos, -INF, -low, depth - 1, 1, true);
      }
      pos.unmake();
      if (S.stopped && depth > 1) break;
      scores.push({ m, s });
      if (s > best) best = s;
    }
    if (S.stopped && depth > 1) {
      // A later move that beat the fully searched first move is a real improvement at this depth.
      if (scores.length > 1) {
        const top = scores.reduce((a, x) => (x.s > a.s ? x : a));
        if (top.m !== scores[0].m) completed = mergeScores(completed, scores);
      }
      break;
    }
    scores.sort((a, b) => b.s - a.s);
    ranked = scores; completed = scores; depthDone = depth;
    S.armed = true;
    if (Math.abs(best) > MATE_BOUND && depth >= 4) break;
    if (timeUp()) break;
  }
  const pool = completed.slice(0, opts.top || 99).filter((x) => x.s > completed[0].s - margin);
  const pick = temp > 0 ? softmaxPick(pool, temp) : completed[0];
  // second: the next move's score, exact if within `margin` of the best, else an upper bound (null: one legal move).
  return { move: pick.m, score: pick.s, best: completed[0].m, second: completed.length > 1 ? completed[1].s : null, depth: depthDone, seldepth: S.seldepth, nodes: S.nodes, ms: Date.now() - t0 };
}

function mergeScores(done, partial) {
  const map = new Map(done.map((x) => [x.m, x.s]));
  for (const x of partial) map.set(x.m, x.s);
  return [...map].map(([m, s]) => ({ m, s })).sort((a, b) => b.s - a.s);
}

function qsearchRoot(pos) {
  return qsearch(pos, -INF, INF, 1);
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

export { MATE, MATE_BOUND };
