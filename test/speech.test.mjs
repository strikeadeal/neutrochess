import test from 'node:test';
import assert from 'node:assert/strict';
import { sayNote } from '../src/speech.js';

test('a numbered move includes its side and the complete move', () => {
  assert.equal(sayNote('Against 2…Nf6: take on e5.'), 'On move two, Black plays knight to f6: take on e5.');
  assert.equal(sayNote('1.e4'), 'On move one, White plays pawn to e4');
  assert.equal(sayNote('5...dxc3'), 'On move five, Black’s d pawn takes c3');
  assert.equal(sayNote('6.Bxf7+'), 'On move six, White’s bishop takes f7, check');
  assert.equal(sayNote('10…O-O-O'), 'On move ten, Black castles queenside');
  assert.equal(sayNote('7.O-O'), 'On move seven, White castles kingside');
});

test('unnumbered moves expand while locations stay squares', () => {
  assert.equal(sayNote('Bd3 and Nbd2 aim at e4.'), 'bishop to d3 and knight b to d2 aim at e4.');
  assert.equal(sayNote('After …d5, play Qxd5+.'), 'After Black’s pawn to d5, play queen takes d5, check.');
  assert.equal(sayNote('O-O or O-O-O'), 'castles kingside or castles queenside');
  assert.equal(sayNote('exd8=Q#'), 'e pawn takes d8, promotes to queen, checkmate');
});
