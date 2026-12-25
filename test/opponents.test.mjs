// Design review rank 7: result lines are true for every result of their kind (DECISIONS, "What opponents say at the end").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPPONENTS, STORY_CAST, opponentById, thinkMs } from '../src/opponents.js';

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
