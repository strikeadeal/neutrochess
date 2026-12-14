// Design review rank 7: result lines are true for every result of their kind (DECISIONS, "What opponents say at the end").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPPONENTS, STORY_CAST, opponentById } from '../src/opponents.js';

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
