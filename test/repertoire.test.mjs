import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { openingMove } from '../src/repertoire.js';
import { REPLIES } from '../src/repertoire-data.js';
import { nodeEngine } from '../tools/sf-node.mjs';
import { seedRandom } from '../src/engine.js';

test('every repertoire branch is reachable and legal from the initial position', () => {
  const pos = new Position();
  let visited = 0;
  function visit(key) {
    const replies = REPLIES[key];
    if (!replies) return;
    visited++;
    for (const uci of typeof replies === 'string' ? [replies] : Object.keys(replies)) {
      const move = pos.moveFromUci(uci);
      assert.ok(move, key + ' ' + uci);
      pos.make(move);
      visit(key + uci);
      pos.unmake();
    }
  }
  visit('');
  assert.equal(visited, Object.keys(REPLIES).length);
});

test('each opponent has a varied repertoire and a bounded French frequency', () => {
  const rates = [5, 5, 5, 6, 19, 8, 10, 12, 21, 17];
  for (const [i, level] of [1, 2, 3, 4, 5, 6, 7, 8, 'captain', 'champion'].entries()) {
    const replies = [];
    for (let n = 0; n < 1000; n++) {
      replies.push(openingMove(n, ['e2e4'], level, () => (n + 0.5) / 1000));
    }
    assert.equal(new Set(replies).size, 7);
    assert.equal(replies.filter(m => m === 'e7e6').length, rates[i] * 10);
  }
});

test('preparation expires per game, including on a long main line', () => {
  const key = Object.keys(REPLIES).sort((a, b) => b.length - a.length)[0];
  const line = [...key.match(/..../g), REPLIES[key]];
  for (const [level, min, max] of [[1, 1, 2], [6, 7, 9], ['champion', 10, 14], [8, 12, 16]]) {
    for (let game = 0; game < 20; game++) {
      for (let ply = 0; ply < 2 * min; ply++) assert.ok(openingMove(game, line.slice(0, ply), level, Math.random));
      assert.equal(openingMove(game, line.slice(0, 2 * max), level, Math.random), null);
    }
  }
});

test('computer play follows the French main line and hands deviations and set positions to Stockfish', async () => {
  const engine = nodeEngine();
  seedRandom(123456789); // Exercise the search path, avoiding Aiko's occasional static blunder.
  const ask = (moves, fen = START_FEN) => engine.request({ game: 'french', fen, moves, opts: { level: 6 } });
  const reply = await ask(['e2e4', 'e7e6', 'd2d4']);
  assert.equal(reply.book, true);
  assert.equal(reply.move, 'd7d5');
  assert.ok((await ask(['e2e4', 'e7e6', 'a2a3'])).nodes > 0);
  assert.ok((await ask([], START_FEN.replace('0 1', '0 12'))).nodes > 0);
});
