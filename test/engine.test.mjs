import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { think, LEVELS, HINT, seedRandom, clearMemory, MATE_BOUND } from '../src/engine.js';

const best = (fen, opts = HINT) => { const p = new Position(fen); const r = think(p, opts); return { uci: p.uci(r.move), ...r }; };

test('finds mate in one', () => {
  assert.equal(best('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1').uci, 'a1a8');
  assert.equal(best('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4').uci, 'h5f7');
});

test('finds mate in two and three', () => {
  const m2 = best('2k5/8/1K6/8/8/8/8/3R4 w - - 0 1');
  assert.ok(m2.score > MATE_BOUND, 'sees the forced mate');
  const m3 = best('r1b1kb1r/pppp1ppp/5q2/4n3/3KP3/2N3PN/PPP4P/R1BQ1B1R b kq - 0 1');
  assert.ok(m3.score > MATE_BOUND);
});

test('takes a hanging queen and does not hang its own', () => {
  assert.equal(best('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1').uci, 'd2d5');
  const r = best('4k3/8/8/8/8/2n5/8/Q3K3 w - - 0 1');
  assert.notEqual(r.uci, 'a1b2', 'does not walk into the knight fork square');
});

test('only legal moves, and none when the game is over', () => {
  assert.equal(new Position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').legalMoves().length, 0);
  assert.equal(think(new Position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), LEVELS[0]).move, 0);
});

test('respects the node budget (strength is device-independent)', () => {
  const r = think(new Position(START_FEN), { ...LEVELS[4] });
  assert.ok(r.nodes <= LEVELS[4].nodes + 5000, `${r.nodes} nodes`);
});

// A full game, start to finish, at every level against a random mover. Level 3+ must win.
for (let lvl = 1; lvl <= 8; lvl++) {
  test(`level ${lvl} plays a complete game`, { timeout: 600000 }, () => {
    seedRandom(lvl * 101);
    clearMemory();
    let s = lvl * 7919;
    const rand = (n) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % n; };
    const pos = new Position(START_FEN);
    let st = null;
    for (let ply = 0; ply < 1200 && !(st = pos.status()); ply++) {
      if (ply % 2 === 0) {
        const r = think(pos, { ...LEVELS[lvl - 1], maxMs: 3000 });
        assert.ok(pos.legalMoves().includes(r.move), 'engine move is legal');
        pos.make(r.move);
      } else {
        const legal = pos.legalMoves();
        pos.make(legal[rand(legal.length)]);
      }
    }
    assert.ok(st, 'game reached a result');
    if (lvl >= 3) assert.equal(st.result, '1-0', `level ${lvl} beats a random mover (${st.reason})`);
  });
}
