// Post-game review (DECISIONS §18-19): every move gets a category and each side an accuracy. The scores come from
// the engine worker; `moveInfo` looks at one position with the rules core. No DOM, no engine: unit-tested in Node.
import { moveFrom, moveTo, movePromo, FLAG_EP } from './chess.js';

export const MATE = 31000, MATE_BOUND = 30000; // as in engine.js (the main thread never loads the engine)
// Drops in the mover's win chance (-1..1) that separate the categories: Lichess's cut-offs for inaccuracy, mistake
// and blunder; excellent and good split what's below them.
export const EXCELLENT = 0.04, INACCURACY = 0.1, MISTAKE = 0.2, BLUNDER = 0.3;
export const MATE_IN = 3; // a forced mate this short, let go or walked into, is called out even in a decided game
export const HOPELESS = 1500; // centipawns: further behind than this, walking into mate is no longer news
export const CATEGORIES = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
export const KEY = ['brilliant', 'great', 'miss', 'mistake', 'blunder']; // the key moments review jumps between

// Win chance for the side to move, -1..1, from a centipawn score (Lichess's curve). A forced mate is ±1.
export const winChance = (s) => (Math.abs(s) > MATE_BOUND ? Math.sign(s) : 2 / (1 + Math.exp(-0.00368208 * s)) - 1);
export const mateIn = (s) => (s > MATE_BOUND ? (MATE - s + 1) >> 1 : 0); // mate in N for a score, or 0
const short = (s) => mateIn(s) > 0 && mateIn(s) <= MATE_IN;

// Move k (1-based ply) of g = { evals, best, second, book, moves, info }, where for position i: evals[i] is the
// worker's score (side to move), best[i] its move (UCI), second[i] the next move's score or bound, book[i] whether
// it's on a named opening line; moves[k-1] is the move played and info[k-1] its moveInfo. Returns
// { kind, detail? }, or null until both scores are in.
export function classify(g, k) {
  const before = g.evals[k - 1], after = g.evals[k];
  if (before === undefined || after === undefined) return null;
  const drop = winChance(before) + winChance(after), info = g.info[k - 1] || {};
  // A sacrifice the engine approves of, played when the game wasn't already won, that leaves you no worse than level.
  const brilliant = info.sac && drop < EXCELLENT && winChance(before) < 0.9 && winChance(after) <= 0.2;
  if (g.book[k] && drop < INACCURACY) return { kind: 'book' };
  if (g.moves[k - 1] === g.best[k - 1] || after === -MATE) { // the engine's move, or any checkmate (there can be two)
    if (brilliant) return { kind: 'brilliant', detail: 'a sacrifice that works' };
    // Every other move would have been a mistake or worse. Captures, check evasions and mate in one are too obvious
    // to praise.
    const second = g.second[k - 1];
    if (second != null && !info.obvious && mateIn(before) !== 1 && winChance(before) - winChance(second) >= MISTAKE) return { kind: 'great', detail: 'the only good one' };
    return { kind: 'best' };
  }
  const mate = short(before) ? `mate in ${mateIn(before)}` : undefined, missed = mate && `missed ${mate}`;
  // The opponent's last move was a mistake and this one didn't punish it, though it left you no worse than before.
  if (drop >= MISTAKE && k >= 2 && winChance(g.evals[k - 2]) + winChance(before) >= MISTAKE && winChance(after) <= winChance(g.evals[k - 2])) return { kind: 'miss', detail: mate };
  if (mate && drop < BLUNDER && after >= -MATE_BOUND) return { kind: 'miss', detail: mate };
  const allows = short(after) && before > -HOPELESS ? `allows mate in ${mateIn(after)}` : undefined;
  if (drop >= BLUNDER) return { kind: 'blunder', detail: missed || allows };
  if (drop >= MISTAKE || allows) return { kind: 'mistake', detail: allows };
  if (drop >= INACCURACY) return { kind: 'inaccuracy' };
  if (brilliant) return { kind: 'brilliant', detail: 'a sacrifice that works' };
  return { kind: drop < EXCELLENT ? 'excellent' : 'good' };
}

// What a move risks. sac: the moved piece can then be taken for a net gain of 2+ pawns (en prise, or attacked by
// something cheaper). obvious: a capture or a check evasion.
const VALUE = [0, 1, 3, 3, 5, 9, 0];
export function moveInfo(pos, m) {
  const to = moveTo(m), me = pos.side, took = pos.board[to] ? VALUE[pos.board[to] & 7] : (m & FLAG_EP ? 1 : 0);
  const obvious = !!took || pos.inCheck(), v = VALUE[movePromo(m) || pos.board[moveFrom(m)] & 7];
  pos.make(m);
  const takers = pos.legalMoves().filter((r) => moveTo(r) === to).map((r) => VALUE[pos.board[moveFrom(r)] & 7]);
  const lose = !takers.length ? 0 : pos.isAttacked(to, me) ? v - Math.min(...takers) : v;
  pos.unmake();
  return { sac: lose - took >= 2, obvious };
}

// Accuracy per side, as Lichess computes it (lila AccuracyPercent.scala). Win% comes from centipawns capped at
// ±1000 (a mate counts as 1000). Each move scores 0-100 from the win% it gave up. A side's accuracy is the
// average of the mean weighted by volatility (the spread of win% around the move) and the harmonic mean.
// evals: side-to-move scores for positions 0..n; whiteFirst: White moves from position 0. Returns [white, black],
// each null if that side made no move.
const winPct = (s) => 50 + 50 * winChance(Math.max(-1000, Math.min(1000, s)));
export const moveAccuracy = (before, after) => (after >= before ? 100
  : Math.min(100, Math.max(0, 103.1668100711649 * Math.exp(-0.04354415386753951 * (before - after)) - 3.166924740191411 + 1)));
export function accuracy(evals, whiteFirst) {
  const wp = evals.map((s, i) => winPct((i % 2 === 0) === whiteFirst ? s : -s)), n = wp.length; // White's view
  const size = Math.min(8, Math.max(2, Math.floor((n - 1) / 10)));
  const windows = [...Array(Math.max(0, Math.min(size, n) - 2)).fill(wp.slice(0, size)), ...Array.from({ length: Math.max(0, n - size + 1) }, (_, i) => wp.slice(i, i + size))];
  const weight = windows.map((w) => {
    const mean = w.reduce((a, x) => a + x, 0) / w.length;
    return Math.min(12, Math.max(0.5, Math.sqrt(w.reduce((a, x) => a + (x - mean) ** 2, 0) / w.length)));
  });
  const sides = [[], []];
  for (let i = 0; i + 1 < n; i++) {
    const white = (i % 2 === 0) === whiteFirst;
    sides[white ? 0 : 1].push([white ? moveAccuracy(wp[i], wp[i + 1]) : moveAccuracy(100 - wp[i], 100 - wp[i + 1]), weight[i]]);
  }
  return sides.map((l) => (!l.length ? null
    // ponytail: harmonic terms floored at 1% so one 0% move can't zero the game (Lichess's helper does the same, as far as I know).
    : (l.reduce((a, [x, w]) => a + x * w, 0) / l.reduce((a, [, w]) => a + w, 0) + l.length / l.reduce((a, [x]) => a + 1 / Math.max(1, x), 0)) / 2));
}

// Scores are relative to the side to move. Both displays stay White-relative on flip.
export function evaluation(score, blackToMove) {
  const cp = blackToMove ? -score : score;
  const sign = cp > 0 ? '+' : cp < 0 ? '−' : '';
  const fill = (1 + winChance(cp)) / 2;
  const mate = Math.abs(cp) > MATE_BOUND;
  const distance = mateIn(Math.abs(cp));
  const side = cp > 0 ? 'White' : 'Black';
  return {
    fill, y: 1 - fill,
    label: sign + (mate ? 'M' + (distance || '') : (Math.abs(cp) / 100).toFixed(2)),
    description: mate ? side + (distance ? ' mates in ' + distance : ' wins by checkmate')
      : cp ? side + ' ahead by ' + (Math.abs(cp) / 100).toFixed(2) + ' pawns' : 'Equal',
  };
}
