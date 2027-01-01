// How each ending is won or held, as a move and the job it does (DECISIONS.md#endings). The tip, Hint, the example and the
// marks on the board all come from here, so none of them can contradict another. No DOM and no engine.
//
// Two rooks, queen, rook, and king and pawn: `jobs` lists the moves the lesson teaches, each with the job it does.
// tools/make-method.mjs plays the ending out with only those moves, against every defence, and writes how many moves the
// goal is away into method-data.js. Hint then takes a job that brings the goal nearer, so it can't wander or loop.
import { PAWN, ROOK, QUEEN, KING, BLACK, moveFrom, moveTo } from './chess.js';
import { AWAY } from './method-data.js';

// Squares here are 0 (a1) to 63 (h8), seen from your side of the board, so your pawn always goes up.
export const X = (s) => s & 7, Y = (s) => s >> 3, at = (x, y) => y * 8 + x;
export const gap = (a, b) => Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b)));
const walk = (a, b) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b));
const ALL = Array.from({ length: 64 }, (_, s) => s), NEAR = ALL.map((s) => ALL.filter((t) => gap(s, t) === 1));
// Whether a rook, or a queen, on a reaches b with nothing of `block` between them.
function sees(a, b, queen, ...block) {
  const dx = X(b) - X(a), dy = Y(b) - Y(a);
  if (a === b || !(dx === 0 || dy === 0 || (queen && Math.abs(dx) === Math.abs(dy)))) return false;
  const step = Math.sign(dx) + 8 * Math.sign(dy);
  for (let s = a + step; s !== b; s += step) if (block.includes(s)) return false;
  return true;
}
// The board turned so that each of its four edges is the top in turn; a fence is then always a rank below their king.
const TURN = [(s) => s, (s) => s ^ 56, (s) => at(Y(s), X(s)), (s) => at(Y(s), 7 - X(s))];
const SIDES = [0, 1, 2, 3], knight = (a, b) => Math.abs(X(a) - X(b)) * Math.abs(Y(a) - Y(b)) === 2;
// The lines left to their king beyond a rook on r, or 9 if it isn't shut in that way. K: your king, who mustn't be in there.
const strip = (o, r, k, K = r) => { const y = Y(TURN[o](r)); return Y(TURN[o](k)) > y && Y(TURN[o](K)) < y + (K === r) ? 7 - y : 9; };
// The fences a rook on r makes: { o (the side it faces), n (the lines left behind it) }, the tightest first.
export const fences = (r, k, K) => SIDES.map((o) => ({ o, n: strip(o, r, k, K) })).filter((f) => f.n < 9).sort((a, b) => a.n - b.n);
// The edge a queen on q shuts their king on to, or -1.
export const edgeOf = (q, k) => SIDES.findIndex((o) => Y(TURN[o](k)) === 7 && Y(TURN[o](q)) === 6);
const face = (a, b) => gap(a, b) === 2 && walk(a, b) === 2 && !(X(a) !== X(b) && Y(a) !== Y(b)); // two apart, straight
// The box a queen shuts their king in with her rank and file: its corners.
export function boxOf(q, k) {
  const side = (a, b) => (b < a ? [0, a - 1] : b > a ? [a + 1, 7] : [0, 7]), [x1, x2] = side(X(q), X(k)), [y1, y2] = side(Y(q), Y(k));
  return [at(x1, y1), at(x2, y2)];
}
const rim = (s) => X(s) % 7 === 0 || Y(s) % 7 === 0;
const room = (q, k) => { const [a, b] = boxOf(q, k); return (X(b) - X(a) + 1) * (Y(b) - Y(a) + 1); };
const guarded = (K, r, k) => gap(r, k) > 1 || gap(r, K) === 1;

// Your moves with a king and one piece: [king, piece] pairs that don't lose the piece.
const withKing = (queen, K, R, k) => [
  ...NEAR[K].filter((t) => t !== R && gap(t, k) > 1).map((t) => [t, R]),
  ...ALL.filter((t) => t !== K && t !== k && sees(R, t, queen, K, k)).map((t) => [K, t]),
].filter(([a, b]) => guarded(a, b, k));
const flee = (queen) => (K, R, k) => NEAR[k].filter((t) => gap(t, K) > 1 && (t === R || !sees(R, t, queen, K)));
const closer = (a, K, k) => gap(a, k) < gap(K, k) || walk(a, k) < walk(K, k);

// Each: replies(a, b, k), their king's moves; check(a, b, k), which can't be the case on your move; jobs(a, b, k): [{ a, b, job }].
export const METHODS = {
  rook: {
    replies: flee(false), check: (K, R, k) => sees(R, k, false, K),
    jobs(K, R, k) {
      const fences = SIDES.filter((o) => strip(o, R, k, K) < 9), least = Math.min(9, ...fences.map((o) => strip(o, R, k, K))), out = [];
      for (const [a, b] of withKing(false, K, R, k)) {
        const check = this.check(a, b, k), stuck = !this.replies(a, b, k).length;
        let job = '';
        if (stuck) job = check ? 'mate' : '';
        else if (a !== K) job = fences.some((o) => strip(o, b, k, a) < 9) && (closer(a, K, k) || gap(a, k) === gap(K, k)) ? 'king' : '';
        else if (check) job = face(K, k) && fences.some((o) => { const t = TURN[o]; return X(t(K)) === X(t(k)) && X(t(R)) === X(t(b)) && Y(t(k)) - Y(t(R)) === 1; }) ? 'check' : '';
        else if (Math.min(...SIDES.map((o) => strip(o, b, k, K))) < least) job = fences.length ? 'closer' : 'fence';
        else if (!fences.length) job = 'clear';
        else if (gap(R, k) === 1 && fences.some((o) => strip(o, b, k, K) === strip(o, R, k, K))) job = 'far';
        else if (knight(K, k) && fences.some((o) => strip(o, b, k, K) === strip(o, R, k, K))) job = 'wait';
        if (job) out.push({ a, b, job });
      }
      return out;
    },
  },
  queen: {
    replies: flee(true), check: (K, Q, k) => sees(Q, k, true, K),
    jobs(K, Q, k) {
      const shut = (q) => SIDES.some((o) => Y(TURN[o](k)) === 7 && Y(TURN[o](q)) === 6), edge = SIDES.some((o) => Y(TURN[o](k)) === 7), out = [];
      for (const [a, b] of withKing(true, K, Q, k)) {
        const check = this.check(a, b, k), stuck = !this.replies(a, b, k).length;
        let job = '';
        if (stuck) job = check ? 'mate' : '';
        else if (check) job = '';
        else if (a !== K) job = closer(a, K, k) ? shut(b) ? 'king' : knight(b, k) ? 'walk' : '' : '';
        else if (edge && shut(b) && this.replies(a, b, k).every(rim)) job = shut(Q) ? 'wait' : 'shut';
        else if (room(b, k) < room(Q, k)) job = knight(b, k) ? 'knight' : 'box';
        else if (knight(b, k) && !knight(Q, k)) job = 'knight';
        if (job) out.push({ a, b, job });
      }
      return out;
    },
  },
  // a and b are the rooks. Your king isn't needed, so it isn't counted: it can only take squares from theirs.
  rooks: {
    replies: (a, b, k) => NEAR[k].filter((t) => (t === a || !sees(a, t, false, b)) && (t === b || !sees(b, t, false, a))),
    check: (a, b, k) => sees(a, k, false, b) || sees(b, k, false, a),
    jobs(A, B, k) {
      const least = SIDES.map((o) => Math.min(strip(o, A, k), strip(o, B, k))), best = Math.min(...least), out = [];
      for (const second of [false, true]) {
        const from = second ? B : A, other = second ? A : B;
        for (const t of ALL) {
          if (t === k || !sees(from, t, false, other, k)) continue;
          const [a, b] = second ? [A, t] : [t, B];
          if ([[t, other], [other, t]].some(([r, by]) => gap(r, k) < 2 && !sees(by, r, false, k))) continue; // one could be taken
          const check = this.check(a, b, k), stuck = !this.replies(a, b, k).length, same = (o) => Y(TURN[o](from)) === Y(TURN[o](t)), off = (o, r) => Math.abs(X(TURN[o](r)) - X(TURN[o](k)));
          let job = '';
          if (stuck) job = check ? 'mate' : '';
          else if (check) job = SIDES.some((o) => Y(TURN[o](k)) - Y(TURN[o](other)) === 1 && Y(TURN[o](t)) === Y(TURN[o](k))) ? 'check' : '';
          else if (SIDES.some((o) => strip(o, t, k) < least[o] && strip(o, t, k) <= best)) job = 'guard';
          else if (SIDES.some((o) => least[o] < 9 && same(o) && off(o, t) > off(o, from))) job = 'far';
          if (job) out.push({ a, b, job });
        }
      }
      return out;
    },
  },
  // a is your king, b your pawn, on the e-file (a d-pawn is mirrored onto it). A pawn on the eighth is a new queen.
  pawn: {
    replies: (K, P, k) => (Y(P) === 7 ? flee(true)(K, P, k) : NEAR[k].filter((t) => gap(t, K) > 1 && !(Y(t) === Y(P) + 1 && Math.abs(X(t) - X(P)) === 1))),
    check: (K, P, k) => Y(k) === Y(P) + 1 && Math.abs(X(k) - X(P)) === 1,
    jobs(K, P, k) {
      const out = [], to = P + 8, clear = (s) => s !== K && s !== k;
      if (clear(to)) for (const b of Y(P) === 1 && clear(to + 8) ? [to, to + 8] : [to]) {
        if (Y(b) === 7) { if (guarded(K, b, k) && (sees(b, k, true, K) || this.replies(K, b, k).length)) out.push({ a: K, b, job: 'queen' }); }
        else out.push({ a: K, b, job: this.runs(K, b, k) ? 'run' : face(K, k) && X(K) === X(k) && Y(k) > Y(K) ? 'spare' : 'push' });
      }
      for (const a of NEAR[K]) if (a !== P && gap(a, k) > 1) out.push({ a, b: P, job: face(a, k) && X(a) === X(k) && Y(k) > Y(a) ? 'face' : Y(a) > Y(K) ? 'lead' : 'king' });
      return out;
    },
    // Them to move: the pawn queens by itself, whatever their king does.
    runs(K, P, k) {
      if (X(K) === X(P) && Y(K) > Y(P)) return false;
      for (let s = new Set([k]); ; P += 8) {
        s = new Set([...s].flatMap((t) => this.replies(K, P, t)));
        if (!s.size || s.has(P) || s.has(P + 8)) return false;
        if (Y(P) === 6) return [...s].every((t) => gap(t, P + 8) > 1 || gap(K, P + 8) === 1);
      }
    },
  },
};

// ---- the tables: one character a position, '~' for none. Mate looks the same from all eight sides, so the king and
// pieces are turned until their king is in one eighth of the board.
const EIGHTH = ALL.filter((s) => X(s) < 4 && Y(s) <= X(s));
const turns = ALL.map((s) => [s, s ^ 7, s ^ 56, s ^ 63].flatMap((t) => [t, at(Y(t), X(t))]));
const turned = turns.map((ts) => ts.findIndex((t) => EIGHTH.includes(t))), eighth = ALL.map((s) => EIGHTH.indexOf(turns[s][turned[s]]));
export function slot(kind, a, b, k) {
  if (kind === 'pawn') return X(b) === 4 && Y(b) > 0 && Y(b) < 7 ? (Y(b) - 1) * 4096 + a * 64 + k : -1;
  const i = turned[k];
  return eighth[k] * 4096 + turns[a][i] * 64 + turns[b][i];
}
export const SIZE = { rook: 40960, queen: 40960, rooks: 40960, pawn: 24576 };
// Moves to the goal by the method, at most, with you to move; 0 if the method doesn't win from here.
export const away = (kind, a, b, k) => { const c = AWAY[kind].charCodeAt(slot(kind, a, b, k)); return c >= 35 && c < 126 ? c - 35 : 0; };

// ---- what to do on the board as it stands
// Which job comes first when several bring the goal nearer.
const ORDER = {
  rook: ['mate', 'check', 'fence', 'closer', 'king', 'far', 'clear', 'wait'], queen: ['mate', 'shut', 'knight', 'box', 'king', 'walk', 'wait'],
  rooks: ['mate', 'check', 'guard', 'far'], pawn: ['queen', 'run', 'face', 'spare', 'lead', 'push', 'king'],
};
// The moves of a table ending that bring the goal nearer, the lesson's choice first: [{ a, b, job, left }].
export function choices(kind, a, b, k) {
  const G = METHODS[kind], now = away(kind, a, b, k);
  const after = (m) => (m.job === 'mate' || m.job === 'queen' ? 0 : Math.max(...G.replies(m.a, m.b, k).map((t) => (t === m.b || (kind === 'rooks' && t === m.a) ? 0 : away(kind, m.a, m.b, t)) || 99)));
  const lane = (m) => (kind === 'rooks' && SIDES.some((o) => strip(o, m.a, k) < 9 && strip(o, m.b, k) < 9 && Y(TURN[o](m.a)) !== Y(TURN[o](m.b))) ? 0 : 1); // both rooks working the same way
  const far = (m) => Math.min(gap(m.b, k), 4) + (kind === 'rooks' ? Math.min(gap(m.a, k), 4) : 0);
  const rank = (m) => ORDER[kind].indexOf(m.job);
  return G.jobs(a, b, k).map((m) => ({ ...m, left: after(m) })).filter((m) => m.left < now).sort((m, n) => rank(m) - rank(n) || m.left - n.left || lane(m) - lane(n) || far(n) - far(m) || walk(m.b, b) - walk(n.b, b));
}
// A few positions have your own pieces in each other's way and no job to do: the move that gets out of it soonest.
function untangle(kind, a, b, k) {
  const G = METHODS[kind], queen = kind === 'queen';
  const moves = kind === 'rooks' ? [[a, b], [b, a]].flatMap(([r, o], i) => ALL.filter((t) => t !== k && sees(r, t, false, o, k)).map((t) => (i ? [o, t] : [t, o]))) : withKing(queen, a, b, k);
  return moves.map(([x, y]) => { const next = G.replies(x, y, k); return { a: x, b: y, job: 'free', left: next.length && !next.includes(y) && !(kind === 'rooks' && next.includes(x)) ? Math.max(...next.map((t) => away(kind, x, y, t) || 99)) : 99 }; })
    .filter((m) => m.left < 99).sort((m, n) => m.left - n.left);
}
export const best = (kind, a, b, k) => (away(kind, a, b, k) ? choices(kind, a, b, k) : kind === 'pawn' ? [] : untangle(kind, a, b, k));

// Two rooks with your own king (O) on the board: it can stand in a rook's way, so the table alone isn't the whole story.
// The same jobs, played out with the king counted, from the table's number up: { now, list }, as choices() gives.
const held = new Map(), ran = new Map();
const amid = (a, c, b) => (a < b ? a < c && c < b : b < c && c < a);
const hits = (r, t, c, d) => r !== t && (r >> 3 === t >> 3 ? !(c >> 3 === r >> 3 && amid(r, c, t)) && !(d >> 3 === r >> 3 && amid(r, d, t)) // sees(), quicker
  : (r & 7) === (t & 7) && !((c & 7) === (r & 7) && amid(r, c, t)) && !((d & 7) === (r & 7) && amid(r, d, t)));
function rungs(a, b, o, s, n = 99) { // the method's moves here that your king allows, each with their replies
  const G = METHODS.rooks, id = (a << 6 | b) << 6 | s, out = [];
  if (!held.has(id)) held.set(id, G.jobs(a, b, s).filter((m) => m.job === 'mate' || G.replies(m.a, m.b, s).every((t) => away('rooks', m.a, m.b, t))).map((m) => { const all = G.replies(m.a, m.b, s); return { ...m, all, most: m.job === 'mate' ? 0 : Math.max(0, ...all.map((t) => away('rooks', m.a, m.b, t))) }; }).sort((m, n) => m.most - n.most));
  for (const m of held.get(id)) {
    const [from, to] = m.a !== a ? [a, m.a] : [b, m.b];
    if (m.most > n || to === o || !hits(from, to, o, o)) continue;
    add(out, m, o, s, m.all);
  }
  return out;
}
function add(out, m, o, s, all) {
  const sight = (t) => hits(m.a, t, m.b, o) || hits(m.b, t, m.a, o), check = sight(s);
  const next = NEAR[s].filter((t) => gap(t, o) > 1 && (t === m.a ? !hits(m.b, t, o, o) : t === m.b ? !hits(m.a, t, o, o) : !sight(t)));
  // not if a rook is taken, it's stalemate, or your king stands in the way of the line
  if (next.includes(m.a) || next.includes(m.b) || (!next.length && !check) || (['check', 'mate'].includes(m.job) && !check) || !next.every((t) => all.includes(t))) return;
  out.push({ a: m.a, b: m.b, o, job: next.length ? m.job : 'mate', next });
}
function climbs(a, b, o, s, n) { // the goal within n moves
  const d = away('rooks', a, b, s);
  if (n < 1 || !d || d > n) return false;
  const id = ((a << 6 | b) << 6 | o) << 6 | s, lim = ran.get(id) || [0, 99]; // not within, within
  if (n <= lim[0]) return false;
  if (n >= lim[1]) return true;
  const ok = rungs(a, b, o, s, n - 1).some((m) => m.next.every((t) => climbs(m.a, m.b, o, t, n - 1)));
  ran.set(id, ok ? [lim[0], n] : [n, lim[1]]);
  return ok;
}
export function ladder(A, B, O, k) {
  const first = rungs(A, B, O, k), rank = new Map(choices('rooks', A, B, k).map((m, i) => [m.a << 6 | m.b, i]));
  for (const t of NEAR[O]) if (t !== A && t !== B && gap(t, k) > 1) add(first, { a: A, b: B, job: 'free' }, t, k, NEAR[k]);
  const at = (m) => (m.job === 'free' ? 99 : rank.get(m.a << 6 | m.b) ?? 98);
  first.sort((m, n) => at(m) - at(n));
  for (let now = Math.max(1, away('rooks', A, B, k)); now < 16; now++) {
    const list = [];
    for (const m of first) if (m.next.every((t) => climbs(m.a, m.b, m.o, t, now - 1)) && list.push({ ...m, left: m.next.length ? now - 1 : 0 }) === 3) break; // three are enough to avoid a repeat
    if (list.length) return { now, list };
  }
  return { now: 0, list: [] };
}

// Holding against king (K) and pawn (P) with your king on k, the pawn's side to move next: your moves that still draw.
export function holds(K, P, k) {
  const front = P + 8;
  return NEAR[k].filter((t) => gap(t, K) > 1 && !(Y(t) === Y(P) + 1 && Math.abs(X(t) - X(P)) === 1)).filter((t) => t === P || !away('pawn', K, P, t))
    .map((t) => ({ to: t, job: t === P ? 'take' : face(K, t) && X(K) === X(t) ? 'face' : t === front ? 'block' : X(t) === X(P) && Y(t) > Y(P) ? 'back' : 'near' }))
    .sort((m, n) => HOLD.indexOf(m.job) - HOLD.indexOf(n.job) || gap(m.to, front) - gap(n.to, front));
}
const HOLD = ['take', 'block', 'face', 'back', 'near'];

// Rook and pawn on the seventh against rook, your king in front of it or just out: the bridge, as moves to try in order.
// This one has no table, so the engine has the last word on each (src/app.js). K, R: yours. k, r: theirs. moves: yours, [from, to].
export function bridge(K, P, R, k, r, moves) {
  const out = [], add = (job, list) => { for (const [from, to] of list) out.push({ from, to, job }); };
  const hit = (r2, s, ...b) => sees(r2, s, false, ...b), mine = (from) => moves.filter((m) => m[0] === from), queen = P + 8;
  const checked = hit(r, K, P, R, k), lost = ([, to]) => (gap(to, k) === 1 && gap(to, K) > 1) || (hit(r, to, K, P, k) && gap(to, K) > 1);
  const held = (a, rk = r) => gap(a, P) === 1 || ((!hit(rk, P, a, R, k) || hit(R, P, a, k)) && gap(k, P) > 1); // the pawn can't be taken
  const safe = (a) => !ALL.some((t) => hit(r, t, a, P, R, k) && t !== R && t !== P && t !== k && hit(t, a, P, R, k) && !(gap(t, a) === 1)); // no check waiting for your king there
  add('queen', mine(P).filter(() => (!hit(r, queen, K, R) || gap(K, queen) === 1) && (gap(k, queen) > 1 || gap(K, queen) === 1)));
  add('rook', moves.filter(([, to]) => to === r));
  if (checked) {
    add('block', mine(R).filter(([, to]) => gap(to, K) === 1 && Y(to) === 3));
    add('down', mine(K).filter(([, to]) => held(to)).sort((a, b) => Math.abs(Y(a[1]) - 4) - Math.abs(Y(b[1]) - 4) || Math.abs(X(a[1]) - X(P)) - Math.abs(X(b[1]) - X(P)) || X(b[1]) - X(a[1])));
  } else if (K === queen) {
    const near = Math.abs(X(k) - X(P)), up = Math.sign(X(k) - X(P));
    add('free', mine(K).filter(([, to]) => X(to) !== X(K) && held(to) && safe(to)));
    if (near < 3) add('away', mine(R).filter((m) => X(m[1]) === X(k) && hit(m[1], k, K, P, r) && !lost(m)).sort((a, b) => gap(b[1], k) - gap(a[1], k)));
    if (Y(R) !== 3) add('fourth', mine(R).filter((m) => Y(m[1]) === 3 && !lost(m)).sort((a, b) => (X(b[1]) === X(R)) - (X(a[1]) === X(R))));
    add('out', mine(K).filter(([, to]) => X(to) === X(K) + up || !up));
  } else add('keep', mine(K).filter(([, to]) => gap(to, P) === 1).sort((a, b) => gap(a[1], queen) - gap(b[1], queen)));
  return out;
}
