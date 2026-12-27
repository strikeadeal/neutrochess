// Design review rank 7: result lines are true for every result of their kind (DECISIONS, "What opponents say at the end").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPPONENTS, STORY_CAST, opponentById, thinkMs, givesUp, COACH, coachAs } from '../src/opponents.js';
import { START_FEN } from '../src/chess.js';

// Phase- or event-specific claims the line can't know: a quick resignation or a mate in the opening made them false.
const SPECIFIC = /endgame|technique|pawn|sacrific|loose piece|book|pushed|slow/i;

test('no result line claims what happened in the game', () => {
  for (const o of [...OPPONENTS, ...STORY_CAST]) {
    for (const k of ['win', 'lose', 'draw']) {
      if (o.lines?.[k]) assert.doesNotMatch(o.lines[k], SPECIFIC, `${o.id}.${k}: ${o.lines[k]}`);
    }
  }
});

test('Dr. Ofori takes the point without naming the phase', () => {
  assert.equal(opponentById('ofori').lines.win, 'I’ll take the point. Another game?');
});

test('reply times: quick when the move is obvious, spread like a person\'s, never long (21 December review, rank 4)', () => {
  let s = 4;
  const rand = () => (s = (s * 48271) % 2147483647) / 2147483647, all = [];
  const mean = (a) => a.reduce((x, y) => x + y) / a.length;
  const of = (kind) => { const a = Array.from({ length: 20000 }, () => thinkMs(kind, rand)); all.push(...a); return mean(a); };
  const quick = of({ quick: true, close: true }), close = of({ close: true }), other = of({});
  assert.ok(quick < 0.6 * other && other < close, `${quick} ${other} ${close}`);
  // A game's mix, as measured on 24 December 2026: quick, then close, in a hundred replies.
  for (const [who, q, c] of [['Tomasz', 25, 25], ['Joon', 17, 41]]) {
    const mix = Array.from({ length: 50000 }, (_, i) => thinkMs({ quick: i % 100 < q, close: i % 100 < q + c }, rand)), m = mean(mix);
    const spread = Math.sqrt(mean(mix.map((x) => (x - m) ** 2))) / m;
    all.push(...mix);
    assert.ok(m > 500 && m < 600, `${who}: average ${m}`);
    assert.ok(spread > 0.8 && spread < 1.26, `${who}: spread ${spread}`); // people: 0.84-1.26; before: 0.17-0.22
  }
  assert.ok(all.every((x) => x >= 180 && x <= 2500));
});

// ---------- Giving up a lost game (21 December review, rank 5; DECISIONS.md#resigns) ----------
// A game Tomasz lost to himself: a rook, then his queen. He's Black, to move after White's 16th.
const LOST = 'e2e4 c7c6 g1f3 d7d5 b1c3 c8g4 h2h3 g4f3 d1f3 e7e6 f1e2 h7h6 g2g4 d8f6 f3e3 f6h4 e4d5 c6d5 c3d5 b8c6 d5c7 e8d8 c7a8 g8f6 e3g3 g7g6 g3h4 g6g5 h4g3 f6d5 c2c4 d5f4 b2b3 f8c5 c1b2 h8f8'.split(' ');
const asked = (id, extra = {}, r = {}, k = 31) => givesUp(opponentById(id), { id: 'r7', fen: START_FEN, moves: LOST.slice(0, k), undos: 0, ...extra }, { score: -900, move: LOST[k], ...r });
test('a lost game: Tomasz gives up after three turns down, and never while he still hopes, in a game from a set position, or as Bea (rank 5)', () => {
  assert.equal(asked('tomasz'), true);
  assert.equal(asked('tomasz', {}, {}, 29), false, 'two turns down is too soon');
  assert.equal(asked('tomasz', { undos: 1 }), false, 'a takeback buys three more turns');
  assert.equal(asked('tomasz', {}, { score: -400 }), false, 'his own search still sees a game');
  assert.equal(asked('tomasz', { from: { by: 'play', ply: 2 } }), false, 'practice');
  assert.equal(givesUp(coachAs('tomasz'), { id: 'r7', fen: START_FEN, moves: LOST.slice(0, 31), undos: 0 }, { score: -900, move: LOST[31] }), false, 'Bea teaches to the end');
});
test('who gives up, and in how many games (rank 5)', () => {
  for (const id of ['pip', 'rosa', 'marco', 'neutro']) assert.ok(!opponentById(id).resigns, id);
  assert.ok(!COACH.resigns);
  for (const o of [...OPPONENTS, ...STORY_CAST].filter((x) => x.resigns)) {
    let n = 0;
    for (let i = 0; i < 400; i++) n += givesUp(o, { id: `g${i}`, fen: START_FEN, moves: LOST.slice(0, 31), undos: -1 }, { score: -900, move: LOST[31] }); // undos -1: any hold
    assert.ok(Math.abs(n / 400 - o.resigns) < 0.08, `${o.id} ${n / 400}`);
    assert.ok(o.resigns < 1, `${o.id}: you still get to mate in some games`);
  }
});
test('nobody gives up with your mate in one or two in sight (rank 5)', () => {
  // King and queen against a king: beside it, then far from it.
  const mate = (fen, move) => givesUp({ resigns: 1 }, { id: 'r7', fen, moves: [], undos: -1 }, { score: -900, move });
  assert.equal(mate('6k1/8/6K1/8/8/8/8/Q7 b - - 0 1', 'g8f8'), false, 'Qa8 or Qf6 mates within two');
  assert.equal(mate('4k3/8/8/8/8/8/8/Q3K3 b - - 0 1', 'e8e7'), true, 'a lone king in the middle: lost, but no mate in sight');
});
