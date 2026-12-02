import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { moveKind } from '../src/sound.js';

// The sound a move plays, from the SAN the rules core writes for it.
const kind = (fen, uci) => { const p = new Position(fen); const m = p.moveFromUci(uci); assert.ok(m, uci); return moveKind(p.san(m)); };
const CASTLES = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';

test('one sound per move: promotion, then check, castling, capture, a move', () => {
  assert.equal(kind(START_FEN, 'e2e4'), 'move');
  assert.equal(kind('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5'), 'capture');
  assert.equal(kind('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6'), 'capture'); // en passant
  assert.equal(kind(CASTLES, 'e1g1'), 'castle');
  assert.equal(kind(CASTLES, 'e1c1'), 'castle');
  assert.equal(kind(CASTLES.replace(' w ', ' b '), 'e8g8'), 'castle');
  assert.equal(kind(CASTLES.replace(' w ', ' b '), 'e8c8'), 'castle');
  assert.equal(kind('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'), 'check');
  assert.equal(kind('3rk3/8/8/8/8/8/8/3RK3 w - - 0 1', 'd1d8'), 'check'); // a capture that gives check
  assert.equal(kind('5k2/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1'), 'check'); // castling with check
  assert.equal(kind('8/P7/8/8/8/8/7k/4K3 w - - 0 1', 'a7a8q'), 'promote');
  assert.equal(kind('8/P7/8/8/8/8/7k/4K3 w - - 0 1', 'a7a8n'), 'promote');
  assert.equal(kind('8/P7/8/8/8/8/8/k3K3 w - - 0 1', 'a7a8q'), 'promote'); // promotion with check
  assert.equal(kind('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7b8q'), 'promote'); // capturing promotion
  assert.equal(kind('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'd8h4'), 'check'); // mate: check, then the end sound
});
