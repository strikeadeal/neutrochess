import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { inBook, ANALYSE, MATE as EMATE, MATE_BOUND as EBOUND } from '../src/engine.js';
import { nodeEngine } from '../tools/sf-node.mjs';
import { classify, moveInfo, accuracy, moveAccuracy, winChance, mateIn, MATE, MATE_BOUND } from '../src/review.js';

test('review constants match the engine', () => { assert.equal(MATE, EMATE); assert.equal(MATE_BOUND, EBOUND); });

// One move from a position scored `before` to one scored `after` (each for the side to move), not the engine's choice
// unless `best`. evals before the opponent's last move can be given as `prev`.
const one = (before, after, { best, second = null, book, info = {}, prev } = {}) => {
  const evals = prev === undefined ? [before, after] : [prev, before, after], k = evals.length - 1;
  const g = { evals, best: [], second: [], book: [], moves: [], info: [] };
  g.best[k - 1] = 'e2e4'; g.moves[k - 1] = best ? 'e2e4' : 'd2d4'; g.second[k - 1] = second; g.book[k] = !!book; g.info[k - 1] = info;
  return classify(g, k);
};
const kind = (...a) => one(...a)?.kind;

test('categories', () => {
  assert.equal(winChance(0), 0);
  assert.equal(winChance(MATE - 3), 1);
  assert.equal(winChance(-(MATE - 2)), -1);
  assert.equal(mateIn(MATE - 1), 1); assert.equal(mateIn(MATE - 3), 2); assert.equal(mateIn(400), 0);
  assert.equal(classify({ evals: [0], best: [], second: [], book: [], moves: [], info: [] }, 1), null, 'not scored yet');
  assert.equal(kind(0, 0, { best: true }), 'best');
  assert.equal(kind(0, 10), 'excellent', '10cp: under 0.04');
  assert.equal(kind(0, 40), 'good', '40cp: 0.04-0.1');
  assert.equal(kind(0, 80), 'inaccuracy', '80cp: 0.1-0.2');
  assert.equal(kind(0, 160), 'mistake', '160cp: 0.2-0.3');
  assert.equal(kind(0, 175), 'blunder', '175cp: over 0.3');
  assert.equal(kind(300, 0), 'blunder', 'won to level');
  assert.equal(kind(-900, 1400), 'good', 'already lost: losing more costs little win chance');
  assert.equal(kind(0, 10, { book: true }), 'book');
  assert.equal(kind(0, 80, { book: true }), 'inaccuracy', 'a book move that loses ground is judged on its merits');
  // Great: the engine's choice when every other move was a mistake, unless it was obvious.
  assert.equal(kind(0, 0, { best: true, second: -200 }), 'great');
  assert.equal(kind(0, 0, { best: true, second: -60 }), 'best', 'others were only inaccuracies');
  assert.equal(kind(0, 0, { best: true, second: -200, info: { obvious: true } }), 'best', 'a recapture or check evasion');
  assert.equal(kind(MATE - 1, -MATE, { best: true, second: 0 }), 'best', 'mate in one');
  assert.equal(kind(MATE - 1, -MATE), 'best', 'any checkmate is a best move, not only the engine\'s');
  // Brilliant: a sacrifice that's best or near it, when not already winning, that leaves you no worse than level.
  const sac = { info: { sac: true } };
  assert.equal(kind(100, -100, { ...sac, best: true }), 'brilliant');
  assert.equal(kind(100, -95, sac), 'brilliant', 'within excellent of the best');
  assert.equal(kind(100, -70, sac), 'good', 'lost more than excellent');
  assert.equal(kind(1500, -1500, { ...sac, best: true }), 'best', 'already winning');
  assert.equal(kind(-400, 400, { ...sac, best: true }), 'best', 'still worse afterwards');
  // Miss: the opponent's mistake not punished (no worse than before it), or a short mate let go.
  assert.equal(kind(300, 0, { prev: 0 }), 'miss');
  assert.equal(kind(300, 100, { prev: 0 }), 'blunder', 'worse than before the opponent\'s mistake');
  assert.deepEqual(one(MATE - 3, -700), { kind: 'miss', detail: 'mate in 2' });
  assert.deepEqual(one(MATE - 1, 0), { kind: 'blunder', detail: 'missed mate in 1' });
  assert.equal(kind(MATE - 9, -700), 'inaccuracy', 'mate in 5 is beyond MATE_IN');
  assert.equal(kind(MATE - 3, -(MATE - 6)), 'excellent', 'still mating, just slower');
  // Walking into a short mate.
  assert.deepEqual(one(-1000, MATE - 3), { kind: 'mistake', detail: 'allows mate in 2' });
  assert.deepEqual(one(0, MATE - 1), { kind: 'blunder', detail: 'allows mate in 1' });
  assert.equal(kind(-1000, MATE - 9), 'good', 'mate in 5 is beyond MATE_IN');
  assert.equal(kind(-2000, MATE - 3), 'excellent', 'hopeless anyway');
  assert.equal(kind(-(MATE - 7), MATE - 3), 'excellent', 'already being mated');
});

test('sacrifices and obvious moves', () => {
  const info = (fen, uci) => { const p = new Position(fen); return moveInfo(p, p.moveFromUci(uci)); };
  // Légal: 5.Nxe5 gives up the queen and the knight (taken by the pawn) for a pawn.
  assert.deepEqual(info('rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', 'f3e5'), { sac: true, obvious: true });
  assert.deepEqual(info(START_FEN, 'g1f3'), { sac: false, obvious: false });
  // 3.Nxe5 Nxe5 loses a knight for a pawn, but a defended knight attacked only by a knight is no sacrifice.
  assert.equal(info('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'f3e5').sac, true);
  assert.equal(info('rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 3', 'c3d5').sac, false);
  assert.equal(info('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'e1e2').obvious, true, 'check evasion');
});

test('accuracy', () => {
  const close = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) < d, `${a} vs ${b}`);
  assert.equal(moveAccuracy(50, 50), 100);
  assert.equal(moveAccuracy(50, 60), 100);
  close(moveAccuracy(80, 50), 25.77);
  assert.equal(moveAccuracy(100, 0), 0);
  assert.deepEqual(accuracy([0, 0, 0, 0, 0], true), [100, 100]);
  assert.deepEqual(accuracy([0], true), [null, null]);
  assert.deepEqual(accuracy([0, 0], false), [null, 100], 'Black moved first');
  // White blunders a mate-sized swing on move one; Black plays perfectly.
  const [w, b] = accuracy([0, 1000, -1000, 1000, -1000], true);
  assert.ok(w < 20, `white ${w}`); assert.equal(b, 100);
  // A mate counts as 1000.
  assert.deepEqual(accuracy([MATE - 1, -MATE], true), accuracy([1000, -1000], true));
});

test('opening book', async () => {
  const p = new Position(START_FEN);
  for (const u of ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']) { p.make(p.moveFromUci(u)); assert.ok(await inBook(p), u); }
  p.make(p.moveFromUci('h7h5'));
  assert.ok(!await inBook(p), '3...h5 is off book');
  // Transpositions count: 1.Nf3 Nc6 2.e4 e5 reaches the Ruy Lopez's move-two position.
  const q = new Position(START_FEN);
  for (const u of ['g1f3', 'b8c6', 'e2e4', 'e7e5']) q.make(q.moveFromUci(u));
  assert.ok(await inBook(q));
});

// The games from REVIEW.md, scored the way app.js does: every position at ANALYSE, the last one exact. Without ANALYSE's
// time cap, so the result is the same on any machine (the phone finishes 200,000 nodes inside it: DECISIONS.md#review-budget).
ANALYSE.maxMs = 1e9;
const engine = nodeEngine();
let games = 0;
async function review(pgn, end) {
  const id = `game${++games}`, p = new Position(START_FEN), sans = pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/), g = { evals: [], best: [], second: [], book: [], moves: [], info: [] };
  for (const s of sans) { const m = p.moveFromSan(s); assert.ok(m, s); g.info.push(moveInfo(p, m)); g.moves.push(p.uci(m)); p.make(m); }
  const q = new Position(START_FEN);
  for (let i = 0; i <= g.moves.length; i++) {
    g.book.push(await inBook(q));
    if (i === g.moves.length && end) { g.evals.push(end === 'mate' ? -MATE : 0); break; }
    const r = await engine.request({ game: id, fen: START_FEN, moves: g.moves.slice(0, i), opts: { analyse: true } });
    g.evals.push(r.score); g.best.push(r.move); g.second.push(r.second);
    if (i < g.moves.length) q.make(q.moveFromUci(g.moves[i]));
  }
  const marks = {};
  for (let k = 1; k <= g.moves.length; k++) marks[`${(k + 1) >> 1}${k & 1 ? '.' : '...'}${sans[k - 1]}`] = { ...classify(g, k), best: g.best[k - 1] };
  return { marks, accuracy: accuracy(g.evals, true) };
}
const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'];

test('G1a: 3...Bb7 allows Scholar\'s mate', async () => {
  const { marks: m, accuracy: [w, b] } = await review('1. e4 c5 2. Qh5 b6 3. Bc4 Bb7 4. Qxf7#', 'mate');
  assert.equal(m['1.e4'].kind, 'book');
  assert.equal(m['1...c5'].kind, 'book');
  assert.deepEqual([m['3...Bb7'].kind, m['3...Bb7'].detail], ['blunder', 'allows mate in 1']);
  assert.equal(m['4.Qxf7#'].kind, 'best');
  assert.ok(w > b, `white ${w}, black ${b}`);
});

test('Légal\'s mate: 5.Nxe5 is brilliant', async () => {
  const { marks: m } = await review('1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#', 'mate');
  assert.equal(m['5.Nxe5'].kind, 'brilliant');
  assert.deepEqual([m['5...Bxd1'].kind, m['5...Bxd1'].detail], ['blunder', 'allows mate in 2']);
});

// G2 and G3 as Stockfish sees them (DECISIONS §33). REVIEW.md's 19...dxe4 "missed chance" and 20.c4 "blunder" were the
// house engine's; Stockfish at 2,000,000 nodes calls them both Inaccuracies, and 24...Nf3+ still mates. At 200,000 nodes
// (DECISIONS.md#review-budget) 19.Nxe4 is a Mistake, not a Blunder (the referee: an Inaccuracy), and 20.c4 an Inaccuracy.
test('G2: Tomasz\'s 19.Nxe4 and 20.c4', async () => {
  const { marks: m } = await review(`1. Nc3 d5 2. e3 Nf6 3. Be2 e5 4. Nf3 Nc6 5. Bb5 Bd6 6. d4 e4 7. Bxc6+ bxc6
8. Ne5 Bxe5 9. dxe5 Ng4 10. Qd4 Qh4 11. g3 Qh3 12. Qc5 Bd7 13. Qa5 Qg2 14. Rf1 Nxe5
15. Qxc7 Nf3+ 16. Ke2 Ng1+ 17. Ke1 Qxh2 18. Qe5+ Be6 19. Nxe4 dxe4 20. c4 Nf3+
21. Ke2 Nxe5 22. Rb1 Bg4+ 23. Ke1 O-O-O 24. Bd2 Nf3+ 25. Kd1 Nxd2+ 26. Ke1 Nf3+
27. Ke2 Nd4+ 28. Ke1 Nc2#`, 'mate');
  assert.equal(m['19.Nxe4'].kind, 'mistake');
  assert.equal(m['19...dxe4'].kind, 'inaccuracy', 'took the knight: 19...Nf3+ was better');
  assert.equal(m['20.c4'].kind, 'inaccuracy');
  assert.equal(m['24...Nf3+'].kind, 'excellent', '24...Nd3# was there, but 24...Nf3+ still mates: just slower (§19)');
});

// REVIEW.md judged G3 by hand. The engine (here and at 40x the budget) disagrees on two points: 25.Rxe6 is its own
// first choice, and White was already lost before 38.Kf2. 37.fxe4 made it worse (37.Rxe4 was better): a Mistake.
test('G3: 37.fxe4 a mistake, 38.Kf2 walked into mate (Re1 was better), 25.Rxe6 was fine', async () => {
  const { marks: m } = await review(`1. e4 Nc6 2. Nf3 e6 3. d4 Nf6 4. Nc3 Bb4 5. Bd3 d5 6. e5 Bxc3+ 7. bxc3 Ne4
8. Bxe4 dxe4 9. Ng5 Qd5 10. Qh5 g6 11. Qh4 Qd8 12. Qxe4 Qd5 13. Qf3 Qxf3 14. Nxf3 a5
15. Ba3 b6 16. O-O h5 17. Nd2 a4 18. Ne4 Ba6 19. Nf6+ Kd8 20. Rfd1 Kc8 21. d5 Nxe5
22. dxe6 fxe6 23. Re1 Nc4 24. Bb4 c5 25. Rxe6 cxb4 26. cxb4 Rd8 27. Ne4 Bb7 28. Nc3 g5
29. Rh6 h4 30. Rh5 Rg8 31. Rd1 Kc7 32. Rd4 Na3 33. Rd2 Rad8 34. Re2 Rd7 35. f3 Rgg7
36. Ne4 Bxe4 37. fxe4 Rd1+ 38. Kf2 Rf7+ 39. Ke3 Nc4#`, 'mate');
  assert.ok(!BAD.includes(m['25.Rxe6'].kind), m['25.Rxe6'].kind);
  assert.equal(m['37.fxe4'].kind, 'mistake');
  assert.deepEqual([m['38.Kf2'].kind, m['38.Kf2'].detail, m['38.Kf2'].best], ['mistake', 'allows mate in 2', 'e2e1']);
  assert.equal(m['39...Nc4#'].kind, 'best');
});
