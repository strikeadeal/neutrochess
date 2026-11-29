import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { think, clearMemory, ANALYSE, MATE as EMATE, MATE_BOUND as EBOUND } from '../src/engine.js';
import { judge, winChance, mateIn, MATE, MATE_BOUND } from '../src/review.js';

test('review constants match the engine', () => { assert.equal(MATE, EMATE); assert.equal(MATE_BOUND, EBOUND); });

test('thresholds', () => {
  assert.equal(winChance(0), 0);
  assert.equal(winChance(MATE - 3), 1);
  assert.equal(winChance(-(MATE - 2)), -1);
  assert.equal(judge(0, 0, 'e2e4', 'd2d4'), null, 'an equal alternative');
  assert.equal(judge(300, 0, 'e2e4', 'd2d4'), 'blunder', 'won to level: about 0.5');
  assert.equal(judge(0, 175, 'e2e4', 'd2d4'), 'blunder', 'level to lost by 175cp: just over 0.3');
  assert.equal(judge(0, 160, 'e2e4', 'd2d4'), 'mistake', '160cp: between 0.2 and 0.3');
  assert.equal(judge(0, 100, 'e2e4', 'd2d4'), null, '100cp: under 0.2');
  assert.equal(judge(0, 175, 'e2e4', 'e2e4'), null, 'the engine\'s own choice is never marked');
  assert.equal(judge(-900, 1400, 'e2e4', 'd2d4'), null, 'already lost: losing more is not a turning point');
  assert.equal(judge(-(MATE - 8), MATE - 3, 'e2e4', 'd2d4'), null, 'being mated sooner');
  assert.equal(judge(MATE - 3, -700, 'e2e4', 'd2d4'), 'missed', 'mate in 2 let go, still winning');
  assert.equal(judge(-1000, MATE - 3, 'e2e4', 'd2d4'), 'mated', 'lost anyway, but walked into mate in 2');
  assert.equal(judge(-1000, MATE - 9, 'e2e4', 'd2d4'), null, 'mate in 5 is beyond MATE_IN');
  assert.equal(judge(-(MATE - 7), MATE - 3, 'e2e4', 'd2d4'), null, 'already being mated');
  assert.equal(judge(-2000, MATE - 3, 'e2e4', 'd2d4'), null, 'hopeless anyway');
  assert.equal(judge(MATE - 3, -(MATE - 6), 'e2e4', 'd2d4'), null, 'still mating, just slower');
  assert.equal(judge(MATE - 9, -700, 'e2e4', 'd2d4'), null, 'mate in 5 is beyond MATE_IN');
  assert.equal(judge(MATE - 1, 0, 'e2e4', 'd2d4'), 'blunder', 'mate in 1 to a draw');
  assert.equal(mateIn(MATE - 1), 1); assert.equal(mateIn(MATE - 3), 2); assert.equal(mateIn(400), 0);
});

// The games from REVIEW.md, scored the way app.js does: every position at ANALYSE, the last one exact.
function review(pgn, end) {
  clearMemory();
  const p = new Position(START_FEN), sans = pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/), moves = [];
  for (const s of sans) { const m = p.moveFromSan(s); assert.ok(m, s); moves.push(p.uci(m)); p.make(m); }
  const q = new Position(START_FEN), evals = [], best = [];
  for (let i = 0; i <= moves.length; i++) {
    if (i === moves.length && end) { evals.push(end === 'mate' ? -MATE : 0); best.push(null); break; }
    const r = think(q, ANALYSE);
    evals.push(r.score); best.push(r.move ? q.uci(r.move) : null);
    if (i < moves.length) q.make(q.moveFromUci(moves[i]));
  }
  const marks = {};
  for (let k = 1; k <= moves.length; k++) {
    const kind = judge(evals[k - 1], evals[k], moves[k - 1], best[k - 1]);
    if (kind) marks[`${(k + 1) >> 1}${k & 1 ? '.' : '...'}${sans[k - 1]}`] = { kind, best: best[k - 1] };
  }
  return marks;
}

test('G1a: 3...Bb7 allows Scholar\'s mate', () => {
  const m = review('1. e4 c5 2. Qh5 b6 3. Bc4 Bb7 4. Qxf7#', 'mate');
  assert.equal(m['3...Bb7']?.kind, 'blunder');
});

test('G2: Tomasz\'s 19.Nxe4 and 20.c4', () => {
  const m = review(`1. Nc3 d5 2. e3 Nf6 3. Be2 e5 4. Nf3 Nc6 5. Bb5 Bd6 6. d4 e4 7. Bxc6+ bxc6
8. Ne5 Bxe5 9. dxe5 Ng4 10. Qd4 Qh4 11. g3 Qh3 12. Qc5 Bd7 13. Qa5 Qg2 14. Rf1 Nxe5
15. Qxc7 Nf3+ 16. Ke2 Ng1+ 17. Ke1 Qxh2 18. Qe5+ Be6 19. Nxe4 dxe4 20. c4 Nf3+
21. Ke2 Nxe5 22. Rb1 Bg4+ 23. Ke1 O-O-O 24. Bd2 Nf3+ 25. Kd1 Nxd2+ 26. Ke1 Nf3+
27. Ke2 Nd4+ 28. Ke1 Nc2#`, 'mate');
  assert.equal(m['19.Nxe4']?.kind, 'blunder');
  assert.equal(m['20.c4']?.kind, 'blunder');
  assert.equal(m['24...Nf3+']?.kind, 'missed', '24...Nd3# was there');
});

// REVIEW.md judged G3 by hand. The engine (here and at 20x the budget) disagrees on two points: 25.Rxe6 is its own
// first choice, and White was already lost before 38.Kf2. The game turned at 37.fxe4 (37.Rxe4 was better).
test('G3: 37.fxe4 lost it, 38.Kf2 walked into mate (Re1 was better), 25.Rxe6 was fine', () => {
  const m = review(`1. e4 Nc6 2. Nf3 e6 3. d4 Nf6 4. Nc3 Bb4 5. Bd3 d5 6. e5 Bxc3+ 7. bxc3 Ne4
8. Bxe4 dxe4 9. Ng5 Qd5 10. Qh5 g6 11. Qh4 Qd8 12. Qxe4 Qd5 13. Qf3 Qxf3 14. Nxf3 a5
15. Ba3 b6 16. O-O h5 17. Nd2 a4 18. Ne4 Ba6 19. Nf6+ Kd8 20. Rfd1 Kc8 21. d5 Nxe5
22. dxe6 fxe6 23. Re1 Nc4 24. Bb4 c5 25. Rxe6 cxb4 26. cxb4 Rd8 27. Ne4 Bb7 28. Nc3 g5
29. Rh6 h4 30. Rh5 Rg8 31. Rd1 Kc7 32. Rd4 Na3 33. Rd2 Rad8 34. Re2 Rd7 35. f3 Rgg7
36. Ne4 Bxe4 37. fxe4 Rd1+ 38. Kf2 Rf7+ 39. Ke3 Nc4#`, 'mate');
  assert.equal(m['25.Rxe6'], undefined);
  assert.equal(m['37.fxe4']?.kind, 'blunder');
  assert.equal(m['38.Kf2']?.kind, 'mated');
  assert.equal(m['38.Kf2'].best, 'e2e1');
});
