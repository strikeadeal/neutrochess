import test from 'node:test';
import assert from 'node:assert/strict';
import { START_FEN } from '../src/chess.js';
import { gameRating, decisions, comparisonGroup } from '../src/rating.js';

const game = { fen: START_FEN, moves: Array(32).fill('a2a3') };
const scores = () => ({
  evals: Array(33).fill(0), best: Array(33).fill('b2b3'),
  second: Array(33).fill(0), book: Array(33).fill(false),
});

test('loss uses the mover’s perspective, best moves, forced replies and the category book rule', () => {
  const g = { ...game, ...scores() };
  g.moves = g.moves.slice(0, 10);
  g.evals = [100, -70, 40, -30, 0, 300, 0, 31000, 0, 0, 0];
  g.book[1] = g.book[3] = g.book[5] = true;
  g.second[8] = null;
  assert.deepEqual(decisions(g, 0), [300, 31000]);
  assert.deepEqual(decisions(g, 1), [0, 0, 300, 0]);
  g.best[4] = g.moves[4];
  assert.deepEqual(decisions(g, 0), [0, 31000]);
});

test('12 eligible moves per side, independent of label, colour choice or puzzle rating', () => {
  const s = scores();
  s.book.fill(true, 1, 9);
  const { ranges } = gameRating(game, s);
  assert.deepEqual(ranges[0], ranges[1]);
  assert.deepEqual(gameRating({ ...game, opp: 'neutro', color: 'b', rating: 800 }, s).ranges, ranges);
  s.book[9] = true;
  assert.deepEqual(gameRating(game, s).ranges, [null, ranges[1]]);
  s.evals[9] = -500;
  assert.equal(gameRating(game, s).ranges, undefined);
  assert.equal(gameRating(game, { ...scores(), evals: Array(33).fill(450) }).ranges, undefined);
});

test('short, partial, set position and assisted games have no estimate', () => {
  for (const extra of [{ hints: 1 }, { undos: 1 }, { feedback: true }, { evalBar: true }, { from: 'lesson' }, { fen: START_FEN.replace(' w ', ' b ') }]) {
    assert.ok(gameRating({ ...game, ...extra }, scores()).reason);
  }
  assert.ok(gameRating(game, { ...scores(), evals: Array(32).fill(0) }).reason);
  assert.ok(gameRating({ ...game, moves: game.moves.slice(0, 30) }, { ...scores(), evals: Array(31).fill(0) }).reason);
});

test('a worse move lowers only the mover’s range, without a point estimate', () => {
  const s = scores();
  const clean = gameRating(game, s).ranges;
  for (let k = 1; k < 32; k += 2) {
    s.evals[k] = 120;
    s.best[k] = game.moves[k];
  }
  const [white, black] = gameRating(game, s).ranges;
  assert.deepEqual(black, clean[1]);
  assert.ok(white[0] < white[1] && white[1] < black[1]);
});

test('comparison groups include the lower boundary and cap length and mate losses', () => {
  const group = (n, cp) => comparisonGroup(Array(n).fill(cp));
  assert.equal(group(15, 26), 0);
  assert.equal(group(15, 25), 1);
  assert.equal(group(15, 11), 1);
  assert.equal(group(15, 10), 2);
  assert.equal(group(80, 26), 1);
  assert.equal(comparisonGroup([31000, ...Array(14).fill(0)]), 2);
});
