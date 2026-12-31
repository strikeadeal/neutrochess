// Why a move was good or bad, in words (DECISIONS.md#coach-reasons). The coach says only what this file can show: every
// claim is checked on the board or by playing the engine's line out, and a move with no such reason is called "not
// clear-cut". No DOM, no engine, no search: the lines come with the scores the review already asks for.
// The coach plays the other side, so "my" is the coach's and "your" is the player's.
import { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE, FLAG_EP, FLAG_CASTLE, N_OFF, K_OFF, B_DIR, R_DIR, VALUE, moveFrom, moveTo, movePromo, sqName, gain } from './chess.js';
import { MATE_BOUND, MATE_IN, mateIn } from './review.js';

const NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const REACH = 9; // plies of a line that are trusted: Stockfish's lines grow doubtful towards their end
const TELL = 4; // when the only reason is a run of moves, it's told in this many after the first, or not at all
const ROYAL = 99; // a king, when ranking what is attacked

// ---- the board -----------------------------------------------------------------------------------------------------
const on = (sq) => !(sq & 0x88);
const type = (pos, sq) => pos.board[sq] & 7;
const owns = (pos, sq, side) => !!pos.board[sq] && pos.board[sq] >> 3 === side;
const worth = (pos, sq) => (type(pos, sq) === KING ? ROYAL : VALUE[type(pos, sq)]);
const squares = (pos, side) => [...Array(120).keys()].filter((sq) => on(sq) && owns(pos, sq, side));
// The same board with `side` to move, as if the other side passed. Null if that side is in check: it can't pass.
function asIf(pos, side, fn) {
  if (pos.side === side) return fn();
  if (pos.inCheck()) return null;
  const { ep } = pos;
  pos.side = side; pos.ep = -1;
  try { return fn(); } finally { pos.side = side ^ 1; pos.ep = ep; }
}
function after(pos, m, fn) { pos.make(m); try { return fn(); } finally { pos.unmake(); } }

const dirsOf = (t) => (t === BISHOP ? B_DIR : t === ROOK ? R_DIR : t === QUEEN ? [...B_DIR, ...R_DIR] : []);
// The squares the piece on `sq` attacks, up to and including the first piece in its way.
function attacks(pos, sq) {
  const p = pos.board[sq], t = p & 7, out = [];
  if (t === PAWN) { const up = p >> 3 === WHITE ? 16 : -16; return [sq + up - 1, sq + up + 1].filter(on); }
  if (t === KNIGHT || t === KING) return (t === KNIGHT ? N_OFF : K_OFF).map((d) => sq + d).filter(on);
  for (const d of dirsOf(t)) for (let q = sq + d; on(q); q += d) { out.push(q); if (pos.board[q]) break; }
  return out;
}
const step = (a, b) => { // the direction from a to b along a rank, file or diagonal, or 0
  const dx = (b & 7) - (a & 7), dy = (b >> 4) - (a >> 4);
  return !dx || !dy || Math.abs(dx) === Math.abs(dy) ? Math.sign(dy) * 16 + Math.sign(dx) : 0;
};
const between = (x, a, b) => { const d = step(a, b); return !!d && step(a, x) === d && step(x, b) === d; };
// The first two pieces from `sq` in direction d.
function ray(pos, sq, d) {
  const out = [];
  if (d) for (let q = sq + d; on(q) && out.length < 2; q += d) if (pos.board[q]) out.push(q);
  return out;
}
// Is the piece on sq held in front of its own king by an enemy slider?
function pinned(pos, sq) {
  const side = pos.board[sq] >> 3, k = pos.kings[side], d = step(k, sq), [x, s] = ray(pos, k, d);
  return x === sq && s !== undefined && !owns(pos, s, side) && dirsOf(type(pos, s)).includes(d);
}

const wins = (pos, m) => gain(pos, m) + (m & FLAG_EP ? 1 : 0); // what a capture is worth on its square, by legal exchange
const captures = (pos) => pos.legalMoves().filter((m) => (pos.board[moveTo(m)] || m & FLAG_EP || movePromo(m)) && (!movePromo(m) || movePromo(m) === QUEEN));
// The best capture on a square for the side to move, { m, g }, or null.
const bestOn = (pos, sq) => captures(pos).filter((m) => moveTo(m) === sq && pos.board[sq]).map((m) => ({ m, g: gain(pos, m) })).reduce((a, b) => (a && a.g >= b.g ? a : b), null);
const canWin = (pos, sq) => bestOn(pos, sq)?.g >= 1;
// The enemy pieces the side to move can win material on at once, dearest first.
const loose = (pos) => [...new Set(captures(pos).filter((m) => pos.board[moveTo(m)] && !movePromo(m) && gain(pos, m) >= 1).map(moveTo))].sort((a, b) => worth(pos, b) - worth(pos, a));

// ---- a line --------------------------------------------------------------------------------------------------------
// Play a line out. Each step: the move, who made it, what it took, the balance of material for the side that starts, and
// whether the board is calm: nobody in check, and no capture or promotion that wins material. Captures under way at the
// end of what's trusted are played out. .mate: the line ends in checkmate.
function follow(pos, line) {
  const out = [], me = pos.side;
  let bal = 0;
  for (const u of line) {
    if (out.length >= REACH && (out.at(-1).calm || out.length >= REACH + 6)) break;
    const m = u && pos.moveFromUci(u);
    if (!m) break;
    const s = { m, from: moveFrom(m), to: moveTo(m), side: pos.side, san: pos.san(m), piece: type(pos, moveFrom(m)), cap: type(pos, moveTo(m)) || (m & FLAG_EP ? PAWN : 0), promo: movePromo(m) };
    s.bal = bal += (VALUE[s.cap] + (s.promo ? VALUE[s.promo] - 1 : 0)) * (s.side === me ? 1 : -1);
    pos.make(m);
    s.check = pos.inCheck();
    s.calm = !s.check && captures(pos).every((c) => wins(pos, c) <= 0);
    out.push(s);
  }
  out.mate = !!out.at(-1)?.check && !pos.hasLegalMove();
  for (let i = 0; i < out.length; i++) pos.unmake();
  return out;
}
// What the side that starts a line comes out with (below zero: loses), and from which step: the least it keeps at every
// calm moment from there to the end. Level at the end, or never calm: 0.
function net(steps) {
  const calm = steps.map((s, i) => ({ b: s.bal, i, calm: s.calm })).filter((s) => s.calm), sign = Math.sign(calm.at(-1)?.b ?? 0);
  if (!sign) return { won: 0, at: -1 };
  const kept = calm.slice(calm.findLastIndex((s) => s.b * sign < 1) + 1), least = Math.min(...kept.map((s) => s.b * sign));
  return { won: least * sign, at: kept.find((s) => s.b * sign === least).i };
}

// ---- how a line wins material --------------------------------------------------------------------------------------
// The side to move in pos wins `won` in material by `steps`: how? Each pattern must be there on the board, and the line
// must take what the pattern is about ('double' and 'line' only say what the board and the line show). A piece that could
// be taken at once while the line does something else first isn't named: taking it may be a mistake. owed: what the other
// side has just taken, which taking back on the spot only evens out. at: the step from which `won` is kept.
function pattern(pos, steps, won, at, owed = 0) {
  const A = pos.side, B = A ^ 1, [r1, r2] = steps, base = { from: r1.from, to: r1.to, san: r1.san, piece: r1.piece };
  const simple = r1.cap && wins(pos, r1.m) - owed >= 1 ? takeOf(pos, r1) : null;
  if (simple && simple.g >= won - 1) return simple;
  // The first thing the line takes after that which has stood there from the start.
  const r3 = steps.find((s, i) => i > 1 && i < 7 && s.side === A && s.cap && type(pos, s.to) === s.cap && owns(pos, s.to, B) && !steps.slice(0, i).some((e) => e.to === s.to || e.from === s.to));
  const v = r3 ? r3.to : -1, target = [r3?.cap, v], back = steps[2];
  const before = v >= 0 && canWin(pos, v), had = pos.inCheck() ? null : new Set(loose(pos));
  const found = after(pos, r1.m, () => {
    const p = type(pos, r1.to), replies = pos.legalMoves(), takers = replies.filter((m) => moveTo(m) === r1.to);
    const safe = takers.every((m) => gain(pos, m) < 0), even = takers.every((m) => gain(pos, m) <= 0), see = (sq) => [type(pos, sq), sq];
    const now = v >= 0 && asIfChecked(pos, A, () => canWin(pos, v));
    // A slider, with two pieces on its line.
    for (const d of dirsOf(p)) {
      const [x, y] = ray(pos, r1.to, d);
      if (!r2 || !back || y === undefined || !owns(pos, x, B) || !owns(pos, y, B)) continue;
      const pair = { front: see(x), back: see(y) };
      if (even && back.cap && back.to === y && back.from === r1.to && r2.from === x && worth(pos, x) >= worth(pos, y) && after(pos, r2.m, () => gain(pos, back.m) >= 1)) return { how: 'skewer', ...pair };
      if (type(pos, x) === KING || VALUE[type(pos, x)] < 3 || worth(pos, y) <= worth(pos, x)) continue;
      if (safe && v === x && now) return { how: 'pin', ...pair };
      if (type(pos, y) === KING && VALUE[type(pos, x)] > VALUE[p] && r2.from === x && r2.to === r1.to && back.to === r1.to) return { how: 'pin', sold: true, ...pair };
    }
    if (v < 0 || v === r1.to) return null;
    // One piece attacks two things, taking it costs more than it gains, and the line takes one of them with it.
    const targets = attacks(pos, r1.to).filter((q) => owns(pos, q, B) && (worth(pos, q) > VALUE[p] || asIfChecked(pos, A, () => captures(pos).some((m) => moveFrom(m) === r1.to && moveTo(m) === q && gain(pos, m) >= 1))));
    if (safe && r3.from === r1.to && targets.includes(v) && targets.length > 1) {
      const other = targets.filter((q) => q !== v).sort((a, b) => worth(pos, b) - worth(pos, a))[0];
      return { how: 'fork', two: [v, other].sort((a, b) => worth(pos, b) - worth(pos, a)).map(see), free: !takers.length };
    }
    if (!now || type(pos, r3.from) !== r3.piece || !attacks(pos, r3.from).includes(v)) return null; // the piece that takes it bears on it already
    // It steps out of another piece's way.
    if (r3.from !== r1.to && between(r1.from, r3.from, v) && dirsOf(r3.piece).length) return { how: 'discovered', slider: see(r3.from), target };
    if (before) return null;
    // It takes the guard of what falls next.
    if (r1.cap) { pos.unmake(); const guarded = attacks(pos, r1.to).includes(v); pos.make(r1.m); if (guarded) return { how: 'guard', guard: r1.cap, target }; }
    // The piece it attacks is held to its king, or loses material on every square it can go to.
    if (r3.cap < KNIGHT || r2.from === v || pos.inCheck()) return null;
    const exits = replies.filter((m) => moveFrom(m) === v);
    if (!exits.length && pinned(pos, v) && attacks(pos, r1.to).includes(v)) return { how: 'held', target };
    return exits.every((m) => { const got = VALUE[type(pos, moveTo(m))]; return after(pos, m, () => got - Math.max(0, bestOn(pos, moveTo(m))?.g ?? 0) < 0); }) ? { how: 'trapped', target } : null;
  });
  if (found) return { ...base, ...found };
  if (simple) return simple;
  // Two things that couldn't be taken before the move, and both can now; the line takes one.
  const two = had && r2?.to !== r1.to && after(pos, r1.m, () => asIf(pos, A, () => loose(pos).filter((q) => !had.has(q)).slice(0, 2).map((q) => [type(pos, q), q])));
  if (two?.length === 2 && two.some(([, q]) => q === v)) return { ...base, how: 'double', two };
  const queen = steps.slice(0, at + 1).findIndex((s) => s.side === A && s.promo);
  if (queen >= 0) return { ...base, how: 'promotes', square: steps[queen].to, at: queen };
  // It takes something that looks guarded, but whatever takes back lets something else go.
  const cost = r1.cap && !(r1.m & FLAG_EP) && r2 && r2.to !== r1.to ? ransom(pos, r1) : null; // en passant, the piece isn't on the square to be taken back on
  if (cost) return { ...base, how: 'grab', target: [r1.cap, r1.to], then: cost };
  const ignored = r1.cap && r2 && r2.to !== r1.to && after(pos, r1.m, () => pos.legalMoves().some((m) => moveTo(m) === r1.to)); // why not take back? Not shown
  // Only a line. Worth telling if it's short and its first move does something: takes, checks, or attacks a piece.
  const eye = had && after(pos, r1.m, () => asIf(pos, A, () => loose(pos).find((q) => !had.has(q) && VALUE[type(pos, q)] >= 3 && attacks(pos, r1.to).includes(q)))), seen = eye !== null && eye !== undefined;
  if (seen && eye === v) return { ...base, how: 'attacked', target };
  return { ...base, how: 'line', at, eye: seen ? [type(pos, eye), eye] : null, long: at < 1 || at > TELL || ignored || !(r1.cap || r1.check || seen), haul: haul(steps, at, A), moves: steps.slice(1, at + 1).map((s) => s.san) };
}
// If every way of taking back on r1's square loses material to one and the same capture: what goes, [type, square].
function ransom(pos, r1) {
  const lost = after(pos, r1.m, () => pos.legalMoves().filter((m) => moveTo(m) === r1.to).map((m) => after(pos, m, () => loose(pos).filter((q) => q !== r1.to).map((q) => ({ q, t: type(pos, q), g: bestOn(pos, q).g })).sort((a, b) => b.g - a.g)[0])));
  return lost.length && lost.every((l) => l && l.q === lost[0].q && l.g > VALUE[r1.piece] - VALUE[r1.cap]) ? [lost[0].t, lost[0].q] : null;
}
// The other side's pieces as they stand, even while the side to move is in check (what a checking piece also attacks).
function asIfChecked(pos, side, fn) {
  const { side: s, ep } = pos;
  pos.side = side; pos.ep = -1;
  try { return fn(); } finally { pos.side = s; pos.ep = ep; }
}
// A capture that wins material on its own square. held: a piece that looks like a guard, but is pinned to its king.
function takeOf(pos, r1) {
  const sq = r1.m & FLAG_EP ? r1.to + (pos.side === WHITE ? -16 : 16) : r1.to;
  const guards = squares(pos, pos.side ^ 1).filter((q) => q !== r1.to && attacks(pos, q).includes(r1.to));
  return after(pos, r1.m, () => {
    const free = !pos.legalMoves().some((m) => moveTo(m) === r1.to), q = free && !pos.inCheck() ? guards.find((g) => pinned(pos, g)) : undefined;
    return { how: 'take', from: r1.from, to: r1.to, san: r1.san, piece: r1.piece, target: [r1.cap, sq], ep: sq !== r1.to, free, g: wins2(pos, r1), held: q === undefined ? null : [type(pos, q), q] };
  });
}
const wins2 = (pos, r1) => { pos.unmake(); const g = wins(pos, r1.m); pos.make(r1.m); return g; };

// ---- words ---------------------------------------------------------------------------------------------------------
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const an = (t) => `a ${NAME[t]}`;
const at = ([t, sq]) => (t === KING ? 'king' : `${NAME[t]} on ${sqName(sq)}`);
const start = (s) => s[0].toUpperCase() + s.slice(1);
// What side A has to show for steps[0..last]: "a knight", "a rook for a bishop", or null when that's a mouthful.
function haul(steps, last, A) {
  const got = [], gave = [];
  for (const s of steps.slice(0, last + 1)) { if (s.promo) return null; if (s.cap) (s.side === A ? got : gave).push(s.cap); }
  for (const t of [...got]) { // like for like cancels out, a knight and a bishop included
    const i = gave.findIndex((g) => VALUE[g] === VALUE[t]);
    if (i >= 0) { gave.splice(i, 1); got.splice(got.indexOf(t), 1); }
  }
  const list = (ts) => [QUEEN, ROOK, BISHOP, KNIGHT, PAWN].map((t) => [t, ts.filter((x) => x === t).length]).filter(([, n]) => n).map(([t, n]) => (n > 1 ? `${COUNT[n]} ${NAME[t]}s` : an(t))).join(' and ');
  if (!got.length || got.length > 2 || gave.length > 2) return null;
  return list(got) + (gave.length ? ` for ${list(gave)}` : '');
}
// What a capture costs the side that makes it: nothing, a cheaper piece, or a run of captures it comes out of ahead.
const price = (c, mine) => (c.ep ? ' en passant' : '') + (c.free ? ' for nothing' : c.g === VALUE[c.target[0]] - VALUE[c.piece] ? (mine ? `, and all you get back is ${an(c.piece)}` : `, for ${an(c.piece)}`) : `, and ${mine ? 'I come' : 'you come'} out ahead when the captures are done`);
const heldNote = (c, whose) => (c.held ? ` ${start(whose)} ${at(c.held)} looks like a guard, but it’s pinned to ${whose} king.` : '');

// A pattern in words, to follow the move that starts it. mine: the coach is the one winning material.
function body(c, mine) {
  const a = mine ? 'my' : 'your', b = mine ? 'your' : 'my', I = mine ? 'I' : 'you', you = mine ? 'you' : 'I';
  switch (c.how) {
    case 'take': return `it takes ${b} ${at(c.target)}${price(c, mine)}`;
    case 'fork': return `${a} ${NAME[c.piece]} attacks ${b} ${at(c.two[0])} and ${b} ${at(c.two[1])} at once, and ${c.free ? 'nothing can take it' : `${you} can’t take it without losing more`}`;
    case 'double': return `it leaves both ${b} ${at(c.two[0])} and ${b} ${at(c.two[1])} open to capture`;
    case 'skewer': return c.front[0] === KING ? `it checks ${b} king, and when the king moves, ${b} ${at(c.back)} falls` : `it attacks ${b} ${at(c.front)}, and when that moves, ${b} ${at(c.back)} falls`;
    case 'pin': return `it pins ${b} ${at(c.front)} to ${b} ${at(c.back)}, ${c.sold ? `and the best ${you} can do is take ${a} ${NAME[c.piece]} for it` : `and ${I} can take it next`}`;
    case 'held': return `it attacks ${b} ${at(c.target)}, which is pinned to ${b} king and can’t move`;
    case 'trapped': return `${b} ${at(c.target)} is attacked and has no safe square to go to`;
    case 'discovered': return `it opens the way for ${a} ${at(c.slider)} to take ${b} ${at(c.target)}`;
    case 'guard': return `it takes the ${NAME[c.guard]} that guarded ${b} ${at(c.target)}, and that falls next`;
    case 'promotes': return c.at ? `${a} pawn gets through and promotes on ${sqName(c.square)}` : `${a} pawn promotes`;
    case 'grab': return `it takes ${b} ${at(c.target)}. That looks guarded, but if ${you} take back, ${I} take ${b} ${at(c.then)}`;
    case 'attacked': return `it attacks ${b} ${at(c.target)}, and the engine finds no good way for ${mine ? 'you' : 'me'} to save it`;
    default: return `${c.eye ? `it attacks ${b} ${at(c.eye)}, and ` : ''}after ${c.moves.join(', ')}, ${I}’ve won ${c.haul || 'material'}`;
  }
}

// Her words for a review, where nobody is "I" or "you" (DECISIONS.md#review-why): the side that moved is named where it acts
// and has "the" pieces, and the other side is always named. side: whose move it was.
export function neutral(text, side) {
  const [you, I] = side === WHITE ? ['White', 'Black'] : ['Black', 'White'], VERB = { take: 'takes', have: 'has', come: 'comes', get: 'gets', give: 'gives', win: 'wins', '’m': 'is', '’ve': 'has', '’d': 'had' };
  return text.replace(/\b(I|[Yy]ou)(?: (take|have|come|get|give|win)\b|(’(?:m|ve|d))\b)/g, (_, who, verb, short) => `${who === 'I' ? I : you} ${VERB[verb || short]}`)
    .replace(/\b(?:I|me)\b/g, I).replace(/\b[Yy]ou\b/g, you).replace(/\b[Mm]y\b/g, `${I}’s`).replace(/\bYour\b/g, 'The').replace(/\byour\b/g, 'the');
}

// The habit to practise for each kind of reason. Advice, not a claim about the position.
export const HABITS = {
  loose: 'Before you let go of a piece, ask what could take it on its new square.',
  guard: 'Before moving a piece, check what it’s guarding.',
  opened: 'Before moving a piece, look at what stands behind it.',
  threat: 'After each of my moves, ask what it attacks before you pick yours.',
  fork: 'Before you move, look for a square where one of my pieces could hit two of yours.',
  lined: 'Watch for pieces lined up with your king or queen. That’s where pins and skewers come from.',
  uncovered: 'When one of my pieces stands in front of another, picture the front one moving away.',
  trapped: 'Before sending a piece forward, check it has a way back.',
  overworked: 'Count guards. If I trade one off, is everything still guarded?',
  trade: 'Before a trade, add it up: what you give against what you get.',
  passed: 'When a pawn has nothing in its way, count its steps to the end before anything else.',
  sequence: 'Follow captures and checks to the end before you decide. Stop only when nothing more can be taken.',
  mated: 'Before you move, look at every check I would have.',
  draw: 'When you’re ahead, look at my checks first: a draw is all I need.',
  stalemate: 'With my king nearly alone, check I still have a legal move before you let go.',
  mate: 'Look at every check first, even the ones that seem silly.',
  chance: 'Start each turn by looking for anything of mine you can take.',
  tactic: 'Each turn, look at checks, then captures, then moves that attack two things.',
  develop: 'In the opening, bring out a new piece with each move where you can.',
  castle: 'Get your king castled early, before the centre opens.',
  shield: 'Leave the pawns in front of your king alone unless you must move them.',
  king: 'With few pieces left, walk your king towards the middle.',
  push: 'With a passed pawn, ask each turn whether it can go one further.',
  compare: 'Pick two moves you like and compare them before you choose.',
};
const HABIT_OF = { fork: 'fork', double: 'fork', skewer: 'lined', pin: 'lined', held: 'lined', discovered: 'uncovered', trapped: 'trapped', guard: 'overworked', promotes: 'passed', grab: 'sequence', attacked: 'loose', line: 'sequence' };
// What to look for, without giving the answer: the coach's chance, then the player's.
const HINT = {
  fork: ['I have a move that attacks two of your pieces at once.', 'You had a move that attacks two of my pieces at once.'],
  double: ['One move of mine leaves two of your pieces open to capture.', 'One move would have left two of my pieces open to capture.'],
  skewer: ['Two of your pieces are lined up.', 'Two of my pieces are lined up.'],
  pin: ['Two of your pieces are lined up.', 'Two of my pieces are lined up.'],
  held: ['One of your pieces is pinned.', 'One of my pieces is pinned.'],
  trapped: ['One of your pieces is running out of squares.', 'One of my pieces is short of squares.'],
  discovered: ['One of my pieces is standing in front of another.', 'One of your pieces is standing in front of another.'],
  guard: ['One of your guards can be taken.', 'One of my guards can be taken.'],
  promotes: ['Look at my pawns.', 'Look at your pawns.'],
  grab: ['Something of yours isn’t as well guarded as it looks.', 'Something of mine isn’t as well guarded as it looks.'],
  attacked: ['Look at what I can attack now.', 'You could have attacked something of mine.'],
  line: ['Look at my captures and checks, and follow them to the end.', 'You had a way to win material.'],
};

// ---- a move, explained ---------------------------------------------------------------------------------------------
// pos: the position the move was played in, with the game behind it. move: as UCI. kind: its label from classify().
// before, now: the scores on either side of the move, each for the side to move. best, reply: the engine's lines (UCI)
// from pos and from the position after the move. alt: its second choice from pos, { score, pv }.
// Returns { sort, how, why, hint, better, habit, line, arrows }, or null when a good move needs no comment:
//   sort: 'reason' (proven, and in proportion to what the move cost), 'fact' (true and relevant, but not shown to be the
//   cause) or 'none' (no clear reason, and it says so)
//   why: what the move did. hint: where to look, without the answer. better: the engine's move and its point
//   line: { after, moves }, the moves that show it, from after the move played or else in its place. arrows: [[from, to]]
export function explain(pos, { move, kind, before, now, best = [], reply = [], alt = null }) {
  const m = pos.moveFromUci(move);
  if (!m) return null;
  const x = { pos, m, from: moveFrom(m), to: moveTo(m), me: pos.side, foe: pos.side ^ 1, piece: type(pos, moveFrom(m)), kind, before, now, reply, best, alt };
  x.took = type(pos, x.to) || (m & FLAG_EP ? PAWN : 0);
  x.played = follow(pos, [move, ...reply]);
  x.wanted = follow(pos, best);
  x.p = net(x.played);
  x.w = net(x.wanted);
  return ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(kind) ? fault(x) : praise(x);
}
const cap = (s) => Math.max(-1500, Math.min(1500, s));
const inPlace = (x, n) => ({ after: false, moves: x.best.slice(0, n) });
const onward = (x, n) => ({ after: true, moves: x.reply.slice(0, n) });
const span = (c) => (c.how === 'take' ? 1 + !c.free : Math.min(7, (c.at ?? 2) + 1)); // how much of a line shows the pattern

function fault(x) {
  const { before, now, p, w, played, wanted } = x, cost = cap(before) + cap(now), diff = w.won - p.won;
  // Mate, allowed or missed: only when the line plays out to checkmate on the board.
  if (now > MATE_BOUND && before > -MATE_BOUND && played.mate && played.length >> 1 === mateIn(now)) {
    const n = mateIn(now), r = played[1];
    return { sort: 'reason', how: 'mated', why: n === 1 ? `That allows ${r.san}, checkmate.`.replace('#', '') : `That lets me force mate in ${n}, starting with ${r.san}.`,
      hint: n === 1 ? 'I have checkmate next move.' : `I can force mate in ${n}.`, better: betterText(x), habit: 'mated', line: onward(x, 2 * n - 1), arrows: [[r.from, r.to]] };
  }
  if (before > MATE_BOUND && now > -MATE_BOUND && wanted.mate && (wanted.length + 1) >> 1 === mateIn(before)) {
    const n = mateIn(before), r = wanted[0];
    return { sort: 'reason', how: 'missed-mate', why: n === 1 ? `You had checkmate with ${r.san}.`.replace('#', '') : `You had a forced mate in ${n}, starting with ${r.san}.`,
      hint: n === 1 ? 'You had checkmate in one move.' : `You had a forced mate in ${n}.`, better: '', habit: 'mate', line: inPlace(x, 2 * n - 1), arrows: [[r.from, r.to]] };
  }
  // One the line doesn't play out, on the engine's word: a mate score is exact. A short one is counted, as its label is, and
  // the line shows how the mate starts.
  const far = (n) => (n <= MATE_IN ? ` in ${n}` : ', though a long one');
  if (now > MATE_BOUND && before > -MATE_BOUND) {
    const n = far(mateIn(now)), r = played[1];
    return { sort: 'reason', how: 'mated-long', why: `That gives me a forced mate${n}${r ? `, starting with ${r.san}` : ''}.`, hint: `I have a forced mate${n}.`, better: betterText(x), habit: 'mated', line: onward(x, 3), arrows: r ? [[r.from, r.to]] : [] };
  }
  if (before > MATE_BOUND && now > -MATE_BOUND) {
    const n = far(mateIn(before)), r = wanted[0];
    return { sort: 'reason', how: 'missed-mate-long', why: `You had a forced mate${n}, starting with ${r.san}.`, hint: `You had a forced mate${n}.`, better: '', habit: 'mate', line: inPlace(x, 3), arrows: [[r.from, r.to]] };
  }
  // A won game let go as a draw.
  if (now === 0 && before >= 150) { const d = drawOf(x); if (d) return { ...d, better: betterText(x) }; }
  // Material: both lines played out until nothing more can be taken. The bigger swing is the reason, unless it takes a long
  // run of moves to see, or what it comes to is out of proportion to what the engine says the move cost.
  const same = x.took && wanted.some((s) => s.side === x.me && s.cap && s.to === x.to); // it took what the engine's line takes
  if (diff >= 1 && cost >= 40 * Math.min(diff, 9)) {
    const loss = p.won < 0 ? lossOf(x) : null, miss = w.won > 0 && !same && p.won <= w.won / 2 ? missOf(x) : null;
    const told = (-p.won >= w.won ? [loss, miss] : [miss, loss]).filter((c) => c && !c.long).sort((a, b) => (a.how.endsWith('line') ? 1 : 0) - (b.how.endsWith('line') ? 1 : 0))[0];
    if (told) {
      const { long, ...out } = told, more = told === loss && cost > 150 * diff + 200;
      return { ...out, sort: more ? 'fact' : 'reason', why: out.why + (more ? ' The engine sees more trouble after that.' : ''), better: told === loss ? betterText(x) : '' };
    }
  }
  return factOf(x, cost);
}

// The move ends the game as a draw, or lets the coach check for ever: every check in the line, back to a position it has been in.
const DRAWN = { stalemate: 'That’s stalemate: I’m not in check and I have no legal move, so it’s a draw.', threefold: 'That’s the same position for the third time, so it’s a draw.', fifty: 'That’s fifty moves each without a capture or a pawn move, so it’s a draw.' };
function drawOf(x) {
  const { pos, m, played } = x, out = { sort: 'reason', line: onward(x, 0), arrows: [] };
  const end = after(pos, m, () => pos.status()?.reason);
  if (end) return DRAWN[end] ? { ...out, how: end, why: DRAWN[end], hint: DRAWN[end], habit: end === 'stalemate' ? end : 'draw' } : null;
  const seen = [], key = () => pos.fen().split(' ').slice(0, 4).join(' '), [, r] = played;
  let n = 0, loop = false;
  for (const s of played) {
    if (s.side === x.foe && !s.check) break;
    pos.make(s.m); n++;
    if (s.side === x.foe) { if (seen.includes(key())) { loop = true; break; } seen.push(key()); }
  }
  if (!loop && n === played.length && pos.side === x.foe) loop = pos.legalMoves().some((c) => after(pos, c, () => pos.inCheck() && seen.includes(key())));
  for (let i = 0; i < n; i++) pos.unmake();
  return loop ? { ...out, how: 'perpetual', why: `That lets me keep checking, starting with ${r.san}, and the best you can get is a draw.`, hint: 'Look at the checks I have now.', habit: 'draw', line: onward(x, Math.min(n - 1, 5)), arrows: [[r.from, r.to]] } : null;
}

// The move lets the coach win material: how, and what the move had to do with it.
function lossOf(x) {
  const { pos, m, me, foe, p, reply, took, to, from } = x, moved = NAME[x.piece];
  const c = after(pos, m, () => pattern(pos, follow(pos, reply), VALUE[took] - p.won, p.at - 1, VALUE[took] && reply[0]?.slice(2, 4) === sqName(to) ? VALUE[took] : 0));
  if (c.how === 'line') c.haul = haul(x.played, p.at, foe); // less what this move took
  const out = { how: c.how, long: c.long, line: onward(x, span(c)), arrows: [[c.from, c.to]] };
  if (c.how === 'take') {
    const v = c.target[1], taker = `my ${NAME[c.piece]}`, it = `your ${NAME[c.target[0]]}`, spot = ` on ${sqName(v)}`, tail = `${price(c, true)}.${heldNote(c, 'your')}`;
    if (v === to) return took ? { ...out, why: `You take ${an(took)}, but then ${taker} takes your ${NAME[c.target[0]]}.${heldNote(c, 'your')}`, hint: `Look at what can take back${spot}.`, habit: 'trade' }
      : { ...out, why: `${start(taker)} can take ${it}${spot}${tail}`, hint: `Look at what can take your ${NAME[c.target[0]]}${spot}.`, habit: 'loose' };
    // Could it be taken already, before this move? And before the coach's last one?
    if (asIf(pos, foe, () => canWin(pos, v))) {
      const last = pos.n ? pos.uMove[pos.n - 1] : 0;
      let old = true;
      if (last) { pos.unmake(); old = canWin(pos, v); pos.make(last); }
      return { ...out, why: `${old ? `${start(it)}${spot} was already open to capture` : `After my last move, ${it}${spot} was open to capture`}, and it still is: ${taker} can take it${tail}`, hint: old ? 'One of your pieces was already open to capture.' : 'Look at what my last move attacked.', habit: 'threat' };
    }
    if (attacks(pos, from).includes(v) && !after(pos, m, () => attacks(pos, to).includes(v))) return { ...out, why: `Your ${moved} was guarding your ${NAME[c.target[0]]}${spot}. Now ${taker} can take it${tail}`, hint: `Look at what your ${moved} was guarding.`, habit: 'guard' };
    if (between(from, c.from, v)) return { ...out, why: `Your ${moved} was in the way of ${taker}. Now it can take ${it}${spot}${tail}`, hint: `Look at what your ${moved} was blocking.`, habit: 'opened' };
    return { ...out, why: `That leaves ${it}${spot} open: ${taker} can take it${tail}`, hint: 'Look at what I can take now.', habit: 'loose' };
  }
  // Had the coach the same thing before this move? Its line, played with the move left out.
  const early = !['line', 'promotes', 'grab', 'attacked'].includes(c.how) && asIf(pos, foe, () => { const s = follow(pos, reply), n = net(s); return n.won >= 1 && s.length > 2 ? pattern(pos, s, n.won, n.at) : null; });
  const there = early && early.how === c.how && early.to === c.to;
  return { ...out, why: `${there ? 'That doesn’t stop' : 'That allows'} ${c.san}: ${body(c, true)}.`, hint: HINT[c.how][0], habit: there ? 'threat' : HABIT_OF[c.how] };
}

// The player had a way to win material and played something else.
function missOf(x) {
  const { pos, w, wanted } = x, c = pattern(pos, wanted, w.won, w.at), last = pos.n && pos.uCap[pos.n - 1] ? moveTo(pos.uMove[pos.n - 1]) : -1;
  const out = { how: 'missed-' + c.how, long: c.long, line: inPlace(x, span(c)), arrows: [[c.from, c.to]] };
  if (c.how !== 'take') return { ...out, why: `You had ${c.san}: ${body(c, false)}.`, hint: HINT[c.how][1], habit: c.how === 'promotes' ? 'push' : 'tactic' };
  if (last === c.to) return { ...out, why: `I’d just taken on ${sqName(c.to)}, and you could have taken back with ${c.san}.`, hint: `Look again at ${sqName(c.to)}, where I just took.`, habit: 'chance' };
  return { ...out, why: `You could have taken my ${at(c.target)} with ${c.san}${price(c, false)}.${heldNote(c, 'my')}`, hint: 'Something of mine could be taken.', habit: 'chance' };
}

// The engine's move, and its point as far as the board shows it: what it wins, what it does about the coach's reply, or
// what it's for.
function betterText(x) {
  const { pos, me, to, wanted, w, reply, played } = x, b = wanted[0], r = played[1];
  if (!b) return '';
  if (w.won >= 1) { const c = pattern(pos, wanted, w.won, w.at); if (!c.long) return `${b.san} was better: ${body(c, false)}.`; }
  const hit = r && r.cap && r.to !== to ? r.to : -1; // what the reply took, if this move didn't put it there
  const cure = r && after(pos, b.m, () => {
    const best = hit >= 0 && owns(pos, hit, me) ? bestOn(pos, hit) : undefined;
    if (b.to === r.from) return 'takes the piece that does the damage';
    if (hit === b.from) return canWin(pos, b.to) ? '' : `gets your ${NAME[b.piece]} out of danger`;
    if (best === null) return `keeps your ${at([type(pos, hit), hit])} out of reach`;
    if (best && best.g < 1) return `keeps your ${at([type(pos, hit), hit])} guarded`;
    return '';
  });
  const why = cure || purpose(x)?.[1];
  return `${b.san} was better${why ? `: it ${why}` : ''}.`;
}

const home = (pos, side) => squares(pos, side).filter((q) => q >> 4 === (side ? 7 : 0) && ((type(pos, q) === KNIGHT && [1, 6].includes(q & 7)) || (type(pos, q) === BISHOP && [2, 5].includes(q & 7))));
const early = (pos) => pos.full <= 12 && pos.count[QUEEN] && pos.count[8 | QUEEN];
function passed(pos, q, side) {
  const u = side ? -16 : 16;
  for (let r = q + u; on(r); r += u) for (const d of [-1, 0, 1]) if (on(r + d) && pos.board[r + d] === ((side ^ 1) << 3 | PAWN)) return false;
  return true;
}
// What the engine's move is for, when that can be read off the board: [name, words, hint, habit], or null.
function purpose(x) {
  const { pos, me, from, wanted } = x, b = wanted[0];
  if (!b) return null;
  const middle = (q) => Math.max(Math.abs((q & 7) - 3.5), Math.abs((q >> 4) - 3.5)), minors = home(pos, me);
  const heavy = squares(pos, 0).concat(squares(pos, 1)).filter((q) => ![PAWN, KING].includes(type(pos, q))).length;
  if (b.m & FLAG_CASTLE) return ['castle', 'gets your king castled', 'Think about your king.', 'castle'];
  const target = pos.inCheck() ? null : (() => {
    const had = new Set(loose(pos));
    return after(pos, b.m, () => {
      if (canWin(pos, b.to)) return null;
      const q = asIf(pos, me, () => loose(pos).find((v) => !had.has(v) && VALUE[type(pos, v)] >= 3 && attacks(pos, b.to).includes(v)));
      return q === null || q === undefined ? null : at([type(pos, q), q]);
    });
  })();
  if (target) return ['attack', `attacks my ${target}`, 'You could have attacked something of mine.', 'tactic'];
  if (early(pos) && minors.includes(b.from) && !minors.includes(from)) return ['develop', `brings out a new piece${minors.length > 1 ? `. You have ${COUNT[minors.length]} knights and bishops still at home` : ''}`, 'Which of your pieces hasn’t moved yet?', 'develop'];
  if (b.piece === PAWN && !b.cap && passed(pos, b.from, me)) return ['push', 'pushes your passed pawn', 'You have a passed pawn.', 'push'];
  if (b.piece === KING && !b.cap && !pos.inCheck() && !pos.count[QUEEN] && !pos.count[8 | QUEEN] && heavy <= 4 && middle(b.to) < middle(b.from)) return ['king', 'brings your king towards the middle, where it can help', 'Your king can join in now.', 'king'];
  if (early(pos) && b.piece === PAWN && !b.cap && [0x33, 0x34, 0x43, 0x44].includes(b.to)) return ['centre', 'puts a pawn in the middle', 'Look at the middle of the board.', 'develop'];
  if (b.piece === ROOK && !b.cap && (b.to & 7) !== (b.from & 7) && ![...Array(8).keys()].some((r) => { const q = r * 16 + (b.to & 7); return type(pos, q) === PAWN || pos.board[q] === (me << 3 | ROOK); })) return ['file', `puts a rook on the open ${'abcdefgh'[b.to & 7]}-file`, 'Look for an open file.', 'compare'];
  return null;
}

// No mate and no material to point to: something true about the two moves that's worth knowing, said as a fact and not
// as the cause. If there's nothing, just that.
function factOf(x, cost) {
  const { pos, m, me, foe, piece, from, to, took, reply, wanted, played, before, now } = x, b = wanted[0], r = played[1];
  const fact = (how, why, hint, habit, extra) => ({ sort: 'fact', how, why, hint, better: '', habit, line: inPlace(x, 1), arrows: b ? [[b.from, b.to]] : [], ...extra });
  const better = betterText(x), k = pos.kings[me], queens = pos.count[QUEEN] + pos.count[8 | QUEEN], rights = me ? 12 : 3;
  if (b && took && b.to === to && b.from !== from) return fact('other-way', `Taking on ${sqName(to)} was right, but ${b.san} was the better way to do it.`, `You had another way to take on ${sqName(to)}.`, 'compare');
  // Something can simply be taken, though the engine's own line comes out no better in material: true, and not the cause.
  if (x.p.won < 0) {
    const { long, ...l } = lossOf(x);
    if (l.how === 'take' && !wanted.some((s) => s.side === foe && s.to === r.to)) return { ...l, sort: 'fact', better };
  }
  // The coach's answer attacks the piece that just moved, and it has to move again.
  if (r && played[2]?.from === to && !r.cap && !r.check && piece !== KING && after(pos, m, () => after(pos, r.m, () => attacks(pos, r.to).includes(to) && asIf(pos, foe, () => canWin(pos, to)))))
    return fact('tempo', `${r.san} attacks your ${NAME[piece]}, so it has to move again.`, `Look at what can attack your ${NAME[piece]} on ${sqName(to)}.`, 'loose', { better, line: onward(x, 2), arrows: [[r.from, r.to]] });
  if (pos.castle & rights && !(m & FLAG_CASTLE) && queens && !after(pos, m, () => pos.castle & rights)) return fact('castle-lost', 'Your king can’t castle after that.', 'Think about your king’s safety.', 'castle', { better });
  // The coach's next three moves are all checks.
  const run = [1, 3, 5].map((i) => played[i]);
  if (run.every((q) => q?.check)) return fact('checks', `That lets me check you again and again: ${run.map((q) => q.san).join(', ')}.`, 'Look at the checks I have now.', 'mated', { better, line: onward(x, 5), arrows: [[r.from, r.to]] });
  // Material goes, but only after a run of moves.
  const p = purpose(x), small = cost < 150; // what the engine's move was for accounts for a small slip, not a big one
  if (!(small && p) && x.p.won < 0 && x.w.won - x.p.won >= 1 && x.p.at > 0) {
    const got = haul(played, x.p.at, foe);
    if (got) return fact('drift', `${x.p.at > 3 ? 'It takes a few moves to show, but the' : 'The'} engine’s line starts ${r.san} and wins me ${got}.`, `Look at what ${r.san} would do.`, 'sequence', { better, line: onward(x, x.p.at), arrows: [[r.from, r.to]] });
  }
  if (!(small && p) && x.w.won > 0 && x.p.won <= x.w.won / 2 && b) {
    const got = haul(wanted, x.w.at, me);
    if (got) return fact('missed-drift', `${x.w.at > 3 ? 'It takes a few moves to show, but the' : 'The'} engine’s line starts ${b.san} and wins you ${got}.`, 'You had a way to win material.', 'sequence', { line: inPlace(x, x.w.at + 1) });
  }
  if (small && p && ['castle', 'attack', 'develop'].includes(p[0])) return fact(p[0], `${b.san} was better: it ${p[1]}.`, p[2], p[3]);
  if (small && piece === PAWN && queens && k >> 4 === (me ? 7 : 0) && ![3, 4].includes(k & 7) && from >> 4 === (me ? 6 : 1) && Math.abs((from & 7) - (k & 7)) <= 1 && b?.piece !== PAWN) return fact('shield', 'That moves a pawn from in front of your king.', 'Look at the pawns around your king.', 'shield', { better });
  if (small && p) return fact(p[0], `${b.san} was better: it ${p[1]}.`, p[2], p[3]);
  const is = -now, shift = before >= 200 && Math.abs(is) <= 80 ? ' You were ahead, and now it’s about level.' : Math.abs(before) <= 80 && is <= -200 ? ' It was about level, and now I’m ahead.' : '';
  const n = cost / 100, by = Math.abs(before) >= 1000 || Math.abs(is) >= 1000 ? '' : ` by about ${n < 0.75 ? 'half a pawn' : n < 1.25 ? 'a pawn' : n < 1.75 ? 'a pawn and a half' : `${Math.round(n)} pawns`}`;
  return { sort: 'none', how: 'none', why: `${b ? `The engine prefers ${b.san}${by}` : 'The engine doesn’t like it'}, but I can’t point to one clear reason.${shift}`,
    hint: `This one isn’t clear-cut.${shift}`, better: p ? `${b.san} ${p[1]}.` : '', habit: p ? p[3] : 'compare', line: inPlace(x, 3), arrows: b ? [[b.from, b.to]] : [] };
}

// A good move that deserves a word gets its reason. Null: nothing worth interrupting for.
function praise(x) {
  const { pos, m, foe, kind, played, p, took, alt, piece, to, from } = x, r = played[1];
  if (!['brilliant', 'great', 'best', 'excellent'].includes(kind) || !played.length || played[0].san.endsWith('#')) return null;
  if (x.before > 1000 && kind !== 'great') return null; // it's won already
  const good = (how, why, n = 1) => ({ sort: 'reason', how, why, hint: '', better: '', habit: null, line: onward(x, n), arrows: [[from, to]] });
  if (kind === 'great') { // the engine's next choice, and what it runs into
    const s = alt ? follow(pos, alt.pv) : [], n = net(s), lost = n.won < Math.min(0, p.won) && n.at <= TELL + 1 ? haul(s.slice(0, n.at + 1), n.at, foe) : null;
    const next = alt && alt.score < -MATE_BOUND && s.mate ? `After ${s[0].san}, I could force mate.` : lost ? `The next best, ${s[0].san}, loses ${lost}.` : '';
    return good('only', `You found the one that works. ${next || 'Every other move was a mistake or worse.'}`);
  }
  if (kind === 'brilliant') return good('sacrifice', r?.to === to && p.won >= 1 ? `You offered your ${NAME[piece]}, and it works: if I take it, you win back more than you gave.` : `You offered your ${NAME[piece]}, and the engine agrees it works.`, r?.to === to ? Math.min(7, p.at) : 1);
  const back = pos.n && pos.uCap[pos.n - 1] && moveTo(pos.uMove[pos.n - 1]) === to; // taking back speaks for itself
  if (p.won >= 1 && !back) {
    const c = pattern(pos, played, p.won, p.at);
    if (c.how === 'take') { if (c.g >= 2) return good('take', c.free ? `Well spotted: my ${at(c.target)} was there for nothing.${heldNote(c, 'my')}` : c.g === VALUE[took] - VALUE[piece] ? `Good trade: you give ${an(piece)} for ${an(took)}.` : `Good: you come out ahead when the captures on ${sqName(to)} are done.`); }
    else if (c.how !== 'line') return good(c.how, `Good: ${body(c, false)}.`, span(c) - 1);
  }
  // It answers a threat: something the coach could have won at least two pawns' worth on, and now nothing.
  if (!took && !(m & FLAG_CASTLE) && p.won >= 0) {
    const threat = asIf(pos, foe, () => loose(pos).map((v) => ({ v, ...bestOn(pos, v) })).filter((t) => t.g >= 2).sort((a, b) => b.g - a.g)[0]);
    if (threat && after(pos, m, () => !loose(pos).length)) {
      const { v } = threat, by = NAME[type(pos, moveFrom(threat.m))], it = NAME[type(pos, v)];
      return good('safe', v === from ? `Good: my ${by} was attacking your ${it}, and now it’s safe.` : `Good: my ${by} was attacking your ${it} on ${sqName(v)}, and now it’s covered.`);
    }
  }
  return null;
}
