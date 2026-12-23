// What keeps coming up (src/habits.js, DECISIONS.md#habits), on made-up histories: none, a few games, one clear weakness, one
// since eased. Every claim must lead back to its games.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { read, habits, opening, groupOf, GROUPS, WINDOW } from '../src/habits.js';
import { HABITS } from '../src/explain.js';
const look = (id, e) => { const r = read(id, e); let x; do x = r.next(); while (!x.done); return x.value; }; // straight through

const note = (ply, habit, extra = {}) => ({ ply, san: `m${ply}`, kind: 'blunder', sort: 'reason', how: 'take', habit, before: 0, now: 400, why: `why ${ply}`, fen: 'x', ...extra });
const quiet = (ply) => ({ ply, san: 'ok', kind: 'good', before: 0, now: 0 });
// A coached game, day n, with these slips among twelve quiet moves.
const coached = (n, slips = [], focus = null) => look(`c${n}`, { at: n, g: { mode: 'coach', opp: 'bea', color: 'w', fen: START_FEN, moves: [], result: { result: '0-1' }, slips: [], focus: focus && { group: focus },
  said: Object.fromEntries([...Array.from({ length: 12 }, (_, i) => quiet(2 * i + 1)), ...slips].map((x) => [x.ply, x])) } });
const newest = (list) => list.sort((a, b) => b.at - a.at);

test('no games: nothing to claim, and her usual greeting stands', () => {
  const h = habits([]);
  assert.deepEqual([h.games, h.active, h.eased, h.focus], [0, [], null, null]);
  assert.equal(opening(h), null);
});

test('a few games: twice isn’t a habit, and she says she has seen too few', () => {
  const h = habits(newest([coached(1, [note(5, 'loose')]), coached(2, [note(7, 'loose'), note(9, 'loose')]), coached(3)]));
  assert.equal(h.focus, null); // three slips, but in two games
  assert.match(opening(h), /^I’ve seen 3 games of yours, too few to know your habits/);
});

test('ten clean games: nothing keeps coming up', () => {
  assert.match(opening(habits(newest(Array.from({ length: 10 }, (_, i) => coached(i))))), /^Nothing keeps coming up in your last 10 games/);
});

test('one clear weakness: counted by game, with the games it came from, and the habit that would help', () => {
  const list = newest(Array.from({ length: 12 }, (_, i) => coached(i, i % 3 === 0 ? [note(5, 'loose'), note(11, 'guard'), note(13, 'guard')] : i === 4 ? [note(5, 'trade')] : [])));
  const h = habits(list), f = h.focus;
  assert.equal(f.group, 'loose');
  assert.deepEqual(f.in.map((e) => e.game.id), ['c9', 'c6', 'c3']); // c0 is older than the last ten
  assert.equal(f.of, WINDOW);
  assert.equal(f.habit, 'guard'); // the commonest of its kind
  for (const { game, case: c } of f.in) assert.ok(game.cases.includes(c) && GROUPS.loose.of.includes(c.habit));
  assert.equal(opening(h), `In 3 of your last 10 games, you left something that could be won. ${HABITS.guard}`);
  assert.equal(h.active.length, 1); // one trade isn't a habit
});

test('the one that costs most comes first, and she keeps to it while it lasts', () => {
  const both = (i, focus) => coached(i, [note(5, 'trade', { now: 120 }), note(9, 'mated', { now: 30990 })], focus);
  assert.equal(habits(newest([both(1), both(2), both(3)])).focus.group, 'mated');
  assert.equal(habits(newest([both(1), both(2), both(3, 'trade')])).focus.group, 'trade');
});

test('a weakness since eased: said in counts, only for what she coached, and no longer the focus', () => {
  const before = Array.from({ length: 6 }, (_, i) => coached(i, i < 4 ? [note(5, 'loose')] : [])), after = Array.from({ length: 5 }, (_, i) => coached(10 + i, [], i ? null : 'loose'));
  const h = habits(newest([...before, ...after]));
  assert.equal(h.eased.group, 'loose');
  assert.deepEqual([h.eased.in.length, h.eased.of], [4, 6]);
  assert.equal(h.focus, null);
  assert.equal(opening(h), 'In 4 of 6 earlier games with me, you left something that could be won. In the last 5, not once.');
  // not claimed: once more since, fewer before, or never her subject
  assert.equal(habits(newest([...before, ...after.slice(1), coached(20, [note(5, 'guard')], 'loose')])).eased, null);
  assert.equal(habits(newest([...before.slice(1), ...after])).eased, null);
  assert.equal(habits(newest([...before, ...after.map((g) => ({ ...g, focus: null }))])).eased, null);
});

test('games she didn’t coach never count as easing off', () => {
  const before = Array.from({ length: 6 }, (_, i) => coached(i, [note(5, 'loose')], 'loose')), others = Array.from({ length: 5 }, (_, i) => ({ id: `o${i}`, at: 20 + i, opp: 'marco', coached: false, focus: null, cases: [] }));
  assert.equal(habits(newest([...before, ...others])).eased, null);
  assert.equal(habits(newest([...before, ...others])).focus.group, 'loose'); // five of the last ten
});

test('only what was proven counts', () => {
  assert.equal(groupOf(note(1, 'loose')), 'loose');
  assert.equal(groupOf(note(1, 'loose', { sort: 'fact' })), null);
  assert.equal(groupOf(note(1, 'develop', { sort: 'fact', how: 'develop' })), 'opening');
  assert.equal(groupOf(note(1, 'castle', { sort: 'fact', how: 'castle-lost' })), null);
  assert.equal(groupOf(note(1, 'loose', { kind: 'best' })), null);
  assert.equal(groupOf(note(1, 'compare', { sort: 'none' })), null);
  for (const g of Object.values(GROUPS)) for (const h of g.of) assert.ok(HABITS[h], h);
});

// 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 h6 5.Nxf7, then quiet moves.
const FRIED = 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 h7h6 g5f7 a7a6 f7h8 a6a5 a2a3 b7b6 b2b3 g7g6 c2c3 f8g7 d2d3 d7d6 h2h3'.split(' ');
const played = (over = {}, evals = {}, best = {}) => ({ at: 1, g: { opp: 'marco', color: 'b', fen: START_FEN, moves: FRIED, result: { result: '1-0' }, ...over },
  s: { evals: Array.from({ length: FRIED.length + 1 }, (_, i) => evals[i] ?? (i > 8 ? (i % 2 ? -500 : 500) : 0)), best: Array.from({ length: FRIED.length + 1 }, (_, i) => best[i] ?? null), second: [], book: [], checked: {} } });

test('a game against another opponent: only what one stored move proves, without words that aren’t hers', () => {
  // 1.e4 e5 2.Nf3 Qh4, and Nxh4 takes the queen: that alone proves it.
  const g = look('m', played({ moves: 'e2e4 e7e5 g1f3 d8h4 f3h4 a7a6 a2a3 b7b6 b2b3 c7c6 c2c3 d7d6 d2d3 g7g6 g2g3 h7h6 h2h3 a6a5 a3a4 b6b5 a4b5'.split(' ') }, { 3: -30, 4: 900 }, { 3: 'b8c6', 4: 'f3h4' }));
  assert.equal(g.coached, false);
  assert.deepEqual(g.cases.map((c) => [c.ply, c.san, c.kind, c.group, c.why]), [[4, 'Qh4', 'blunder', 'loose', '']]);
  // 4...h6: Nxf7 forks, but the one stored move only shows a pawn going. Not counted.
  assert.equal(look('m', played({}, { 7: 0, 8: 500 }, { 7: 'd7d5', 8: 'g5f7' })).cases.find((x) => x.ply === 8), undefined);
  assert.equal([...read('m', played())].length, played().g.moves.length); // a pause after each move, for taps
  assert.equal(look('m', { ...played(), s: undefined }), null); // never checked
  assert.equal(look('m', played({ mode: 'duo' })), null); // whose moves?
  assert.equal(look('m', { ...played({ moves: FRIED.slice(0, 12) }) }), null); // six of your moves
});

test('a move taken back counts while its position is still in the game', () => {
  const p = new Position(START_FEN), fens = [p.fen()];
  for (const u of FRIED) { p.make(p.moveFromUci(u)); fens.push(p.fen()); }
  const said = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [2 * i + 2, quiet(2 * i + 2)]));
  const g = (fen) => look('t', { at: 1, g: { mode: 'coach', opp: 'bea', color: 'b', fen: START_FEN, moves: FRIED, result: { result: '1-0' }, said, slips: [note(8, 'loose', { fen })] } });
  assert.deepEqual(g(fens[7]).cases.map((c) => [c.ply, c.back]), [[8, true]]);
  assert.deepEqual(g(fens[5]).cases, []);
});
