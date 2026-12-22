// Rules core shared by the UI, engine.js (legal moves, and tunnel vision's 1-ply look) and the tests.
// 0x88 board, incremental make/unmake, Zobrist hashing. Pure data, no DOM.

export const WHITE = 0, BLACK = 1;
export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// Move = from | to << 7 | promo << 14 | flags
export const FLAG_EP = 1 << 17, FLAG_CASTLE = 1 << 18, FLAG_DOUBLE = 1 << 19;
export const moveFrom = (m) => m & 127;
export const moveTo = (m) => (m >> 7) & 127;
export const movePromo = (m) => (m >> 14) & 7;

export const N_OFF = [-33, -31, -18, -14, 14, 18, 31, 33];
export const K_OFF = [-17, -16, -15, -1, 1, 15, 16, 17];
export const B_DIR = [-17, -15, 15, 17];
export const R_DIR = [-16, -1, 1, 16];

export const sqName = (sq) => 'abcdefgh'[sq & 7] + (1 + (sq >> 4));
export const sqFromName = (s) => (s.charCodeAt(0) - 97) + 16 * (s.charCodeAt(1) - 49);
const PIECE_CHARS = ' PNBRQK  pnbrqk';

// Zobrist keys as two 32-bit halves (lo indexes the TT, hi verifies).
let seed = 0x2545f491;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const fill = (a) => { for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
export const ZP_LO = fill(new Int32Array(16 * 128)), ZP_HI = fill(new Int32Array(16 * 128));
const ZC_LO = fill(new Int32Array(16)), ZC_HI = fill(new Int32Array(16));
const ZE_LO = fill(new Int32Array(8)), ZE_HI = fill(new Int32Array(8));
const ZS_LO = rnd(), ZS_HI = rnd();

// Castling rights: 1 = white O-O, 2 = white O-O-O, 4 = black O-O, 8 = black O-O-O
const CASTLE_MASK = new Int8Array(128).fill(15);
CASTLE_MASK[0x04] = 12; CASTLE_MASK[0x00] = 13; CASTLE_MASK[0x07] = 14;
CASTLE_MASK[0x74] = 3; CASTLE_MASK[0x70] = 7; CASTLE_MASK[0x77] = 11;

// Optional incremental piece-square scores (the engine installs its tables; the UI doesn't need them).
let PSQ_MG = new Int16Array(16 * 128), PSQ_EG = new Int16Array(16 * 128);
export function setPieceSquareTables(mg, eg) { PSQ_MG = mg; PSQ_EG = eg; }

// Longest possible game with the automatic fifty-move rule is under 12,000 plies.
const MAX_HIST = 12288 + 256;

export class Position {
  constructor(fen = START_FEN) {
    this.board = new Int8Array(128);
    this.count = new Int8Array(16);
    this.kings = new Int32Array(2);
    this.uMove = new Int32Array(MAX_HIST);
    this.uCap = new Int8Array(MAX_HIST);
    this.uCastle = new Int8Array(MAX_HIST);
    this.uEp = new Int16Array(MAX_HIST);
    this.uHalf = new Int16Array(MAX_HIST);
    this.uMg = new Int32Array(MAX_HIST);
    this.uEg = new Int32Array(MAX_HIST);
    this.kLo = new Int32Array(MAX_HIST + 1);
    this.kHi = new Int32Array(MAX_HIST + 1);
    this.load(fen);
  }

  load(fen) {
    const parts = fen.trim().split(/\s+/);
    if (parts.length < 4) throw new Error('Bad FEN');
    const b = this.board;
    b.fill(0); this.count.fill(0);
    let r = 7, f = 0;
    for (const c of parts[0]) {
      if (c === '/') { r--; f = 0; continue; }
      if (c >= '1' && c <= '8') { f += +c; continue; }
      const p = PIECE_CHARS.indexOf(c);
      if (p < 1 || f > 7 || r < 0) throw new Error('Bad FEN');
      const sq = r * 16 + f++;
      b[sq] = p; this.count[p]++;
      if ((p & 7) === KING) this.kings[p >> 3] = sq;
    }
    if (this.count[KING] !== 1 || this.count[8 | KING] !== 1) throw new Error('Bad FEN: kings');
    this.side = parts[1] === 'b' ? BLACK : WHITE;
    let c = 0;
    // Only keep rights the placement supports.
    if (parts[2].includes('K') && b[0x04] === KING && b[0x07] === ROOK) c |= 1;
    if (parts[2].includes('Q') && b[0x04] === KING && b[0x00] === ROOK) c |= 2;
    if (parts[2].includes('k') && b[0x74] === (8 | KING) && b[0x77] === (8 | ROOK)) c |= 4;
    if (parts[2].includes('q') && b[0x74] === (8 | KING) && b[0x70] === (8 | ROOK)) c |= 8;
    this.castle = c;
    this.ep = -1;
    if (parts[3] !== '-') {
      const ep = sqFromName(parts[3]);
      const pushed = ep + (this.side === WHITE ? -16 : 16);
      if (this.epCapturable(ep, pushed, this.side)) this.ep = ep;
    }
    this.half = parts[4] ? parseInt(parts[4], 10) || 0 : 0;
    this.full = parts[5] ? Math.max(1, parseInt(parts[5], 10) || 1) : 1;
    this.n = 0;
    this.computeHash();
    this.kLo[0] = this.hlo; this.kHi[0] = this.hhi;
    return this;
  }

  computeHash() {
    let lo = 0, hi = 0, mg = 0, eg = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = this.board[sq];
      if (p) { lo ^= ZP_LO[p * 128 + sq]; hi ^= ZP_HI[p * 128 + sq]; mg += PSQ_MG[p * 128 + sq]; eg += PSQ_EG[p * 128 + sq]; }
    }
    this.mg = mg; this.eg = eg;
    lo ^= ZC_LO[this.castle]; hi ^= ZC_HI[this.castle];
    if (this.ep >= 0) { lo ^= ZE_LO[this.ep & 7]; hi ^= ZE_HI[this.ep & 7]; }
    if (this.side) { lo ^= ZS_LO; hi ^= ZS_HI; }
    this.hlo = lo; this.hhi = hi;
  }

  fen() {
    const b = this.board;
    let s = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const p = b[r * 16 + f];
        if (!p) { e++; continue; }
        if (e) { s += e; e = 0; }
        s += PIECE_CHARS[p];
      }
      if (e) s += e;
      if (r) s += '/';
    }
    let c = '';
    if (this.castle & 1) c += 'K';
    if (this.castle & 2) c += 'Q';
    if (this.castle & 4) c += 'k';
    if (this.castle & 8) c += 'q';
    return `${s} ${this.side ? 'b' : 'w'} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }

  isAttacked(sq, by) {
    const b = this.board;
    // Pawns
    if (by === WHITE) {
      if (!((sq - 15) & 0x88) && b[sq - 15] === PAWN) return true;
      if (!((sq - 17) & 0x88) && b[sq - 17] === PAWN) return true;
    } else {
      if (!((sq + 15) & 0x88) && b[sq + 15] === (8 | PAWN)) return true;
      if (!((sq + 17) & 0x88) && b[sq + 17] === (8 | PAWN)) return true;
    }
    const c = by << 3;
    for (let i = 0; i < 8; i++) {
      let t = sq + N_OFF[i];
      if (!(t & 0x88) && b[t] === (c | KNIGHT)) return true;
      t = sq + K_OFF[i];
      if (!(t & 0x88) && b[t] === (c | KING)) return true;
    }
    for (let i = 0; i < 4; i++) {
      let d = B_DIR[i], t = sq + d;
      while (!(t & 0x88)) {
        const p = b[t];
        if (p) { if (p === (c | BISHOP) || p === (c | QUEEN)) return true; break; }
        t += d;
      }
      d = R_DIR[i]; t = sq + d;
      while (!(t & 0x88)) {
        const p = b[t];
        if (p) { if (p === (c | ROOK) || p === (c | QUEEN)) return true; break; }
        t += d;
      }
    }
    return false;
  }

  inCheck() { return this.isAttacked(this.kings[this.side], this.side ^ 1); }

  // After a double push to `pushed`, can side `by` legally capture en passant on `ep`?
  // Only then is the ep square part of the position (FIDE repetition rule, and FEN convention).
  epCapturable(ep, pushed, by) {
    const b = this.board, pawn = (by << 3) | PAWN, victim = b[pushed];
    if ((victim & 7) !== PAWN || (victim >> 3) === by || b[ep]) return false;
    for (const s of [pushed - 1, pushed + 1]) {
      if ((s & 0x88) || b[s] !== pawn) continue;
      b[s] = 0; b[pushed] = 0; b[ep] = pawn;
      const legal = !this.isAttacked(this.kings[by], by ^ 1);
      b[s] = pawn; b[pushed] = victim; b[ep] = 0;
      if (legal) return true;
    }
    return false;
  }

  make(m) {
    const b = this.board, n = this.n;
    const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7;
    const us = this.side, them = us ^ 1, p = b[from];
    let lo = this.hlo, hi = this.hhi, cap;
    this.uMove[n] = m; this.uCastle[n] = this.castle; this.uEp[n] = this.ep; this.uHalf[n] = this.half;
    this.uMg[n] = this.mg; this.uEg[n] = this.eg;
    if (this.ep >= 0) { lo ^= ZE_LO[this.ep & 7]; hi ^= ZE_HI[this.ep & 7]; }
    lo ^= ZC_LO[this.castle]; hi ^= ZC_HI[this.castle];
    this.half++;
    if (m & FLAG_EP) {
      const cs = to + (us === WHITE ? -16 : 16);
      cap = b[cs]; b[cs] = 0;
      lo ^= ZP_LO[cap * 128 + cs]; hi ^= ZP_HI[cap * 128 + cs];
      this.mg -= PSQ_MG[cap * 128 + cs]; this.eg -= PSQ_EG[cap * 128 + cs];
    } else {
      cap = b[to];
      if (cap) {
        lo ^= ZP_LO[cap * 128 + to]; hi ^= ZP_HI[cap * 128 + to];
        this.mg -= PSQ_MG[cap * 128 + to]; this.eg -= PSQ_EG[cap * 128 + to];
      }
    }
    if (cap) { this.count[cap]--; this.half = 0; }
    this.uCap[n] = cap;
    lo ^= ZP_LO[p * 128 + from]; hi ^= ZP_HI[p * 128 + from];
    b[from] = 0;
    let np = p;
    if (promo) { np = (us << 3) | promo; this.count[p]--; this.count[np]++; }
    b[to] = np;
    lo ^= ZP_LO[np * 128 + to]; hi ^= ZP_HI[np * 128 + to];
    this.mg += PSQ_MG[np * 128 + to] - PSQ_MG[p * 128 + from]; this.eg += PSQ_EG[np * 128 + to] - PSQ_EG[p * 128 + from];
    const type = p & 7;
    if (type === PAWN) this.half = 0;
    else if (type === KING) {
      this.kings[us] = to;
      if (m & FLAG_CASTLE) {
        const rf = to > from ? to + 1 : to - 2, rt = to > from ? to - 1 : to + 1, r = b[rf];
        b[rf] = 0; b[rt] = r;
        lo ^= ZP_LO[r * 128 + rf] ^ ZP_LO[r * 128 + rt]; hi ^= ZP_HI[r * 128 + rf] ^ ZP_HI[r * 128 + rt];
        this.mg += PSQ_MG[r * 128 + rt] - PSQ_MG[r * 128 + rf]; this.eg += PSQ_EG[r * 128 + rt] - PSQ_EG[r * 128 + rf];
      }
    }
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    this.ep = -1;
    if (m & FLAG_DOUBLE) {
      const ep = (from + to) >> 1;
      if (this.epCapturable(ep, to, them)) { this.ep = ep; lo ^= ZE_LO[ep & 7]; hi ^= ZE_HI[ep & 7]; }
    }
    lo ^= ZC_LO[this.castle] ^ ZS_LO; hi ^= ZC_HI[this.castle] ^ ZS_HI;
    this.side = them;
    if (us === BLACK) this.full++;
    this.n = n + 1;
    this.hlo = this.kLo[n + 1] = lo; this.hhi = this.kHi[n + 1] = hi;
  }

  unmake() {
    const b = this.board, n = --this.n, m = this.uMove[n];
    const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7;
    const us = (this.side ^= 1);
    if (us === BLACK) this.full--;
    let p = b[to];
    if (promo) { this.count[p]--; p = (us << 3) | PAWN; this.count[p]++; }
    b[from] = p;
    const cap = this.uCap[n];
    if (m & FLAG_EP) { b[to] = 0; b[to + (us === WHITE ? -16 : 16)] = cap; } else b[to] = cap;
    if (cap) this.count[cap]++;
    if ((p & 7) === KING) {
      this.kings[us] = from;
      if (m & FLAG_CASTLE) {
        const rf = to > from ? to + 1 : to - 2, rt = to > from ? to - 1 : to + 1;
        b[rf] = b[rt]; b[rt] = 0;
      }
    }
    this.castle = this.uCastle[n]; this.ep = this.uEp[n]; this.half = this.uHalf[n];
    this.mg = this.uMg[n]; this.eg = this.uEg[n];
    this.hlo = this.kLo[n]; this.hhi = this.kHi[n];
  }

  // Pseudo-legal moves into `list` from index i; returns the new end index.
  // quiet=false generates only captures and promotions.
  gen(list, i, quiet = true) {
    const b = this.board, us = this.side, them = us ^ 1;
    const fwd = us === WHITE ? 16 : -16, startRank = us === WHITE ? 1 : 6, lastRank = us === WHITE ? 6 : 1;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p || (p >> 3) !== us) continue;
      const type = p & 7;
      if (type === PAWN) {
        const r = sq >> 4, t = sq + fwd;
        if (r === lastRank) {
          if (!b[t]) for (let pr = QUEEN; pr >= KNIGHT; pr--) list[i++] = sq | t << 7 | pr << 14;
          for (let t2 = t - 1; t2 <= t + 1; t2 += 2) {
            if (!(t2 & 0x88) && b[t2] && (b[t2] >> 3) === them) for (let pr = QUEEN; pr >= KNIGHT; pr--) list[i++] = sq | t2 << 7 | pr << 14;
          }
        } else {
          if (quiet && !b[t]) {
            list[i++] = sq | t << 7;
            if (r === startRank && !b[t + fwd]) list[i++] = sq | (t + fwd) << 7 | FLAG_DOUBLE;
          }
          for (let t2 = t - 1; t2 <= t + 1; t2 += 2) {
            if (t2 & 0x88) continue;
            if (b[t2] && (b[t2] >> 3) === them) list[i++] = sq | t2 << 7;
            else if (t2 === this.ep) list[i++] = sq | t2 << 7 | FLAG_EP;
          }
        }
      } else if (type === KNIGHT || type === KING) {
        const offs = type === KNIGHT ? N_OFF : K_OFF;
        for (let k = 0; k < 8; k++) {
          const t = sq + offs[k];
          if (t & 0x88) continue;
          const q = b[t];
          if (q ? (q >> 3) === them : quiet) list[i++] = sq | t << 7;
        }
        if (type === KING && quiet && this.castle) i = this.genCastles(list, i, sq);
      } else {
        if (type !== ROOK) i = this.slide(list, i, sq, B_DIR, them, quiet);
        if (type !== BISHOP) i = this.slide(list, i, sq, R_DIR, them, quiet);
      }
    }
    return i;
  }

  slide(list, i, sq, dirs, them, quiet) {
    const b = this.board;
    for (let k = 0; k < 4; k++) {
      const d = dirs[k];
      for (let t = sq + d; !(t & 0x88); t += d) {
        const q = b[t];
        if (q) { if ((q >> 3) === them) list[i++] = sq | t << 7; break; }
        if (quiet) list[i++] = sq | t << 7;
      }
    }
    return i;
  }

  genCastles(list, i, k) {
    const b = this.board, us = this.side, them = us ^ 1, c = this.castle >> (us * 2);
    if (k !== (us ? 0x74 : 0x04) || this.isAttacked(k, them)) return i;
    if ((c & 1) && !b[k + 1] && !b[k + 2] && !this.isAttacked(k + 1, them) && !this.isAttacked(k + 2, them))
      list[i++] = k | (k + 2) << 7 | FLAG_CASTLE;
    if ((c & 2) && !b[k - 1] && !b[k - 2] && !b[k - 3] && !this.isAttacked(k - 1, them) && !this.isAttacked(k - 2, them))
      list[i++] = k | (k - 2) << 7 | FLAG_CASTLE;
    return i;
  }

  // Saying why (DECISIONS §29): can the side to move's piece on `from` move to `to` by its own rules, but only into
  // check? True if there's such a move and every one of them (the four promotions) leaves the king attacked.
  wouldBeInCheck(from, to) {
    const list = new Int32Array(256), n = this.gen(list, 0);
    let found = false;
    for (let k = 0; k < n; k++) {
      if (moveFrom(list[k]) !== from || moveTo(list[k]) !== to) continue;
      this.make(list[k]);
      const ok = this.lastMoveLegal();
      this.unmake();
      if (ok) return false;
      found = true;
    }
    return found;
  }

  // Did the last make() leave the mover's king safe?
  lastMoveLegal() { const mover = this.side ^ 1; return !this.isAttacked(this.kings[mover], this.side); }

  legalMoves() {
    const list = new Int32Array(256), n = this.gen(list, 0), out = [];
    for (let k = 0; k < n; k++) {
      this.make(list[k]);
      if (this.lastMoveLegal()) out.push(list[k]);
      this.unmake();
    }
    return out;
  }

  hasLegalMove() {
    const list = new Int32Array(256), n = this.gen(list, 0);
    for (let k = 0; k < n; k++) {
      this.make(list[k]);
      const ok = this.lastMoveLegal();
      this.unmake();
      if (ok) return true;
    }
    return false;
  }

  // Dead-position draws: K v K, K+minor v K, and any number of bishops all on one square colour.
  insufficient() {
    const c = this.count;
    if (c[PAWN] || c[8 | PAWN] || c[ROOK] || c[8 | ROOK] || c[QUEEN] || c[8 | QUEEN]) return false;
    const knights = c[KNIGHT] + c[8 | KNIGHT], bishops = c[BISHOP] + c[8 | BISHOP];
    if (knights + bishops <= 1) return true;
    if (knights) return false;
    let colours = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      if ((this.board[sq] & 7) === BISHOP) colours |= 1 << (((sq >> 4) + sq) & 1);
    }
    return colours !== 3;
  }

  // How many times the current position has occurred (including now) since setup.
  repetitions() {
    let c = 1;
    const n = this.n, lo = this.hlo, hi = this.hhi, stop = Math.max(0, n - this.half);
    for (let k = n - 2; k >= stop; k -= 2) if (this.kLo[k] === lo && this.kHi[k] === hi) c++;
    return c;
  }

  // ----- Notation -----
  uci(m) { return sqName(m & 127) + sqName((m >> 7) & 127) + (movePromo(m) ? ' pnbrqk'[movePromo(m)] : ''); }

  moveFromUci(s) {
    const from = sqFromName(s), to = sqFromName(s.slice(2)), pr = s[4] ? ' pnbrqk'.indexOf(s[4].toLowerCase()) : 0;
    return this.legalMoves().find((m) => moveFrom(m) === from && moveTo(m) === to && movePromo(m) === pr) || 0;
  }

  san(m) {
    const b = this.board, from = m & 127, to = (m >> 7) & 127, p = b[from], type = p & 7, promo = movePromo(m);
    let s;
    if (m & FLAG_CASTLE) s = to > from ? 'O-O' : 'O-O-O';
    else {
      const cap = b[to] || (m & FLAG_EP);
      if (type === PAWN) {
        s = (cap ? 'abcdefgh'[from & 7] + 'x' : '') + sqName(to) + (promo ? '=' + ' PNBRQK'[promo] : '');
      } else {
        s = ' PNBRQK'[type];
        const rivals = this.legalMoves().filter((o) => o !== m && moveTo(o) === to && b[moveFrom(o)] === p).map(moveFrom);
        if (rivals.length) {
          if (!rivals.some((r) => (r & 7) === (from & 7))) s += 'abcdefgh'[from & 7];
          else if (!rivals.some((r) => (r >> 4) === (from >> 4))) s += 1 + (from >> 4);
          else s += sqName(from);
        }
        s += (cap ? 'x' : '') + sqName(to);
      }
    }
    this.make(m);
    if (this.inCheck()) s += this.hasLegalMove() ? '+' : '#';
    this.unmake();
    return s;
  }

  moveFromSan(san) {
    const clean = (x) => x.replace(/[+#!?]+$/, '').replace(/^0-0(-0)?$/, (z) => z.replace(/0/g, 'O'));
    const want = clean(san.trim());
    return this.legalMoves().find((m) => clean(this.san(m)) === want) || 0;
  }

  // Game result if the game is over, else null. Checkmate/stalemate take precedence.
  status() {
    if (!this.hasLegalMove()) {
      if (this.inCheck()) return { result: this.side === WHITE ? '0-1' : '1-0', reason: 'checkmate' };
      return { result: '1/2-1/2', reason: 'stalemate' };
    }
    if (this.insufficient()) return { result: '1/2-1/2', reason: 'insufficient' };
    if (this.half >= 100) return { result: '1/2-1/2', reason: 'fifty' };
    if (this.repetitions() >= 3) return { result: '1/2-1/2', reason: 'threefold' };
    return null;
  }

  perft(depth) {
    if (!this._pl) this._pl = new Int32Array(256 * 64);
    return this._perft(depth, 0);
  }

  _perft(depth, off) {
    const list = this._pl, end = this.gen(list, off);
    let c = 0;
    for (let k = off; k < end; k++) {
      this.make(list[k]);
      if (this.lastMoveLegal()) c += depth === 1 ? 1 : this._perft(depth - 1, end);
      this.unmake();
    }
    return c;
  }
}

export const pieceAt = (pos, sq) => pos.board[sq];
export const pieceColor = (p) => p >> 3;
export const pieceType = (p) => p & 7;

// What a piece is worth, by type, in pawns.
export const VALUE = [0, 1, 3, 3, 5, 9, 0];

// Material a move wins on the square it lands on, a promotion counted: what it takes, less what's then taken back.
export function gain(pos, m) {
  const got = VALUE[pos.board[moveTo(m)] & 7] + (movePromo(m) ? VALUE[movePromo(m)] - 1 : 0);
  pos.make(m);
  let by = 0, cheap = 99;
  for (const r of pos.legalMoves()) if (moveTo(r) === moveTo(m) && (!movePromo(r) || movePromo(r) === QUEEN)) { const c = VALUE[pos.board[moveFrom(r)] & 7] || 20; if (c < cheap) { cheap = c; by = r; } }
  const lost = by ? Math.max(0, gain(pos, by)) : 0;
  pos.unmake();
  return got - lost;
}
