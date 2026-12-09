// The engine (DECISIONS §33): Stockfish over UCI, run here in Node from the same WASM build the app ships.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { LEVELS, HINT, ANALYSE, PUZZLE, seedRandom, MATE, MATE_BOUND } from '../src/engine.js';
import { nodeEngine } from '../tools/sf-node.mjs';

// Node limits decide, so a busy test machine gets the same answers; the time caps are for a slow phone.
HINT.maxMs = ANALYSE.maxMs = PUZZLE.maxMs = 1e9;

const e = nodeEngine();
let n = 0;
const ask = (fen, opts, moves = []) => e.request({ game: `t${++n}`, fen, moves, opts });

test('finds mate in one', async () => {
  assert.equal((await ask('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { hint: true })).move, 'a1a8');
  assert.equal((await ask('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', { hint: true })).move, 'h5f7');
});

test('finds mate in two and three, and scores them on the review\'s scale', async () => {
  const m2 = await ask('2k5/8/1K6/8/8/8/8/3R4 w - - 0 1', { analyse: true });
  assert.equal(m2.score, MATE - 3, 'mate in 2 moves is 3 plies');
  const m3 = await ask('r1b1kb1r/pppp1ppp/5q2/4n3/3KP3/2N3PN/PPP4P/R1BQ1B1R b kq - 0 1', { hint: true });
  assert.ok(m3.score > MATE_BOUND);
  const mated = await ask('2k5/8/1K6/8/8/8/8/3R4 w - - 0 1', { analyse: true }, ['d1d7', 'c8b8']);
  assert.equal(mated.score, MATE - 1);
});

test('takes a hanging queen and does not hang its own', async () => {
  assert.equal((await ask('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', { hint: true })).move, 'd2d5');
  assert.notEqual((await ask('4k3/8/8/8/8/2n5/8/Q3K3 w - - 0 1', { hint: true })).move, 'a1b2', 'does not walk into the knight fork square');
});

test('no move when the game is over', async () => {
  for (const opts of [{ level: 1 }, { hint: true }, { analyse: true }]) assert.equal((await ask('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', opts)).move, null);
});

test('the review gets the best move, its score and the second-best score', async () => {
  const r = await ask('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', { analyse: true });
  assert.equal(r.move, 'd2d5');
  assert.ok(r.score > 400 && r.second < r.score - 300, `${r.score} then ${r.second}`);
  assert.equal(r.book, false);
  assert.equal((await ask(START_FEN, { analyse: true }, ['e2e4', 'e7e5'])).book, true);
});

test('judge: each move\'s score for the mover, side by side (a mate is MATE - 1, a stalemate 0)', async () => {
  const [mate, slow] = (await ask('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { judge: ['a1a8', 'a1a7'] })).scores;
  assert.equal(mate, MATE - 1);
  assert.ok(Math.abs(slow) < MATE_BOUND);
  const [stalemate, win] = (await ask('k7/8/1Q6/8/8/8/8/6K1 w - - 0 1', { judge: ['b6c7', 'b6c6'] })).scores;
  assert.equal(stalemate, 0);
  assert.ok(win > 1000);
});

test('stop: the search in progress is dropped, and the next request is answered', async () => {
  const slow = ask(START_FEN, { level: 8 }, ['a2a3']); // outside the repertoire
  setTimeout(() => e.stop(), 50);
  const t0 = Date.now();
  await assert.rejects(slow, (x) => x === 'cancelled');
  assert.ok(Date.now() - t0 < 1000, `stopped in ${Date.now() - t0} ms`);
  assert.equal((await ask('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { hint: true })).move, 'a1a8');
});

test('the same request gives the same move on any machine: searches are limited by nodes and depth, not time', async () => {
  const other = nodeEngine(), moves = ['e2e4', 'c7c5', 'g1f3', 'a7a6'];
  for (const level of [6, 7]) { // limited by depth, and by nodes, with time caps far away
    seedRandom(5); const a = await e.request({ game: 'same', fen: START_FEN, moves, opts: { level } });
    seedRandom(5); const b = await other.request({ game: 'same', fen: START_FEN, moves, opts: { level } });
    assert.deepEqual([a.move, a.score, a.nodes], [b.move, b.score, b.nodes], `level ${level}`);
  }
});

// A full game, start to finish, at every level against a random mover. Level 3+ must win.
for (let lvl = 1; lvl <= 8; lvl++) {
  test(`level ${lvl} plays a complete game`, { timeout: 600000 }, async () => {
    seedRandom(lvl * 101);
    if (lvl === 8) LEVELS[7] = { ...LEVELS[7], nodes: 100000 }; // the full budget is slow and proves nothing more here
    let s = lvl * 7919;
    const rand = (k) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % k; };
    const pos = new Position(START_FEN), moves = [];
    let st = null;
    for (let ply = 0; ply < 1200 && !(st = pos.status()); ply++) {
      let m;
      if (ply % 2 === 0) {
        const r = await e.request({ game: `full${lvl}`, fen: START_FEN, moves, opts: { level: lvl } });
        m = pos.moveFromUci(r.move);
        assert.ok(m, `engine move ${r.move} is legal`);
      } else {
        const legal = pos.legalMoves();
        m = legal[rand(legal.length)];
      }
      moves.push(pos.uci(m)); pos.make(m);
    }
    assert.ok(st, 'game reached a result');
    if (lvl >= 3) assert.equal(st.result, '1-0', `level ${lvl} beats a random mover (${st.reason})`);
  });
}
