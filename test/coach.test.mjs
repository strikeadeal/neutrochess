// The coach's rules (DECISIONS.md#coach): her strength, when she stops the game, and what a game comes down to.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STEPS, startStep, stepOf, playsLike, settle, greeting, stops, takeaway, THEME } from '../src/coach.js';
import { HABITS } from '../src/explain.js';
import { OPPONENTS, COACH, coachAs, opponentById } from '../src/opponents.js';

const won = (opp, extra = {}) => ({ g: { opp, color: 'w', result: { result: '1-0' }, hints: 0, undos: 0, ...extra } });

test('she plays at the ten opponents’ settings, weakest to strongest, and is not one of the opponents', () => {
  assert.deepEqual(STEPS, ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'femi', 'margit', 'joon', 'aiko', 'ofori']);
  assert.ok(STEPS.every((id, i) => !i || opponentById(id).rating > opponentById(STEPS[i - 1]).rating));
  assert.ok(!OPPONENTS.includes(COACH));
  assert.equal(opponentById('bea'), COACH);
  const c = coachAs('priya');
  assert.deepEqual([c.name, c.level, c.rating, c.plays], ['Bea', opponentById('priya').level, opponentById('priya').rating, 'Priya']);
  assert.equal(c.style, undefined); // the setting, without the character's way of playing
});

test('she starts at the strongest opponent beaten without help, or at Marco', () => {
  const at = (h, r) => STEPS[startStep(h, r)];
  assert.equal(at({}, {}), 'marco');
  assert.equal(at({ a: won('rosa'), b: won('tomasz') }), 'tomasz');
  assert.equal(at({ a: won('pip') }), 'pip');
  for (const help of [{ hints: 1 }, { undos: 1 }, { from: 'x' }, { mode: 'duo' }, { color: 'b' }, { result: { result: '1/2-1/2' } }]) assert.equal(at({ a: won('aiko', help) }), 'marco', JSON.stringify(help));
  assert.equal(at({}, { a: { opp: 'joon', res: 'win', story: true }, b: { opp: 'ofori', res: 'win' }, c: { opp: 'ofori', res: 'loss', story: true } }), 'joon'); // Story allows no help; other records don't say
  assert.equal(at({ a: won('neutro') }), 'ofori');
});

test('a win moves her up one and a loss down one, once per game; draws and short games don’t count', () => {
  const g = (o) => ({ id: 'g1', plays: 'marco', res: 'win', moves: 30, ...o }), step = STEPS.indexOf('marco');
  const to = (o, s = step) => settle({}, s, g(o)).at;
  assert.equal(to({}), 'priya');
  assert.equal(to({ res: 'loss' }), 'rosa');
  assert.equal(to({ res: 'draw' }), 'marco');
  assert.equal(to({ moves: 9 }), 'marco');
  assert.equal(to({ res: 'loss', plays: 'pip' }, 0), 'pip');
  assert.equal(to({ plays: 'ofori' }, STEPS.length - 1), 'ofori');
  // Easier and Harder: a win against an easier Bea, or a loss against a harder one, changes nothing
  assert.equal(to({ plays: 'rosa' }), 'marco');
  assert.equal(to({ res: 'loss', plays: 'priya' }), 'marco');
  assert.equal(to({ plays: 'priya' }), 'tomasz');
  const d = settle({}, step, g({}));
  assert.equal(settle(d, stepOf(d), g({})).at, 'priya'); // the same game settled twice
  assert.equal(playsLike(0, -1), 'pip');
  assert.equal(playsLike(stepOf(d), 1), 'tomasz');
});

test('she says who she plays like, and why that changed', () => {
  assert.match(greeting(null, 'marco'), /^Hi, I’m Bea\. I’ll play like Marco today, about 1050\./);
  assert.match(greeting({ at: 'priya', last: { res: 'win', plays: 'marco' } }, 'priya'), /You won last time, so I’m playing a little stronger: like Priya, about 1250/);
  assert.match(greeting({ at: 'rosa', last: { res: 'loss', plays: 'marco' } }, 'rosa'), /easing off a little: like Rosa/);
  assert.doesNotMatch(greeting({ at: 'marco', last: { res: 'win', plays: 'rosa' } }, 'rosa'), /stronger/); // Easier, after a win at Easier
});

test('she stops the game for a blunder or a missed chance she can explain, once at a position', () => {
  assert.equal(stops({ kind: 'blunder', sort: 'reason' }), true);
  assert.equal(stops({ kind: 'miss', sort: 'fact' }), true);
  assert.equal(stops({ kind: 'blunder', sort: 'none' }), false);
  assert.equal(stops({ kind: 'mistake', sort: 'reason' }), false);
  assert.equal(stops({ kind: 'best', why: 'x' }), false);
  assert.equal(stops({ kind: 'blunder', sort: 'reason' }, true), false);
});

test('the takeaway names the habit that cost the most, with its moves, and one thing done well', () => {
  const n = (ply, kind, habit, before, now, extra) => ({ ply, kind, sort: 'reason', habit, why: `why ${ply}`, before, now, ...extra });
  const t = takeaway([n(5, 'mistake', 'fork', 0, 200), n(9, 'blunder', 'loose', 0, 500, { back: true }), n(11, 'inaccuracy', 'loose', 0, 80), n(13, 'great', undefined, 0, 0), n(15, 'best', undefined, 0, 0), n(17, 'blunder', 'fork', 0, 900, { sort: 'none' })]);
  assert.equal(t.slips, 4);
  assert.equal(t.work.habit, 'loose');
  assert.deepEqual(t.work.notes.map((x) => x.ply), [9, 11]);
  assert.equal(t.well.ply, 13);
  assert.deepEqual(takeaway([n(1, 'book'), { ply: 3, kind: 'best' }]), { slips: 0, work: null, well: { ply: 1, kind: 'book', sort: 'reason', habit: undefined, why: 'why 1', before: undefined, now: undefined } });
  assert.deepEqual(takeaway([]), { slips: 0, work: null, well: null });
  assert.equal(takeaway([n(5, 'blunder', 'loose', 0, 500, { sort: 'none' })]).work, null); // no reason, so nothing to build on
});

test('every puzzle theme she sends you to exists, for a habit she teaches', () => {
  const themes = new Set(readFileSync(new URL('../src/puzzle.js', import.meta.url), 'utf8').match(/PRACTICE = \{[\s\S]*?\n\};/)[0].match(/^\s+(\w+):/gm).map((s) => s.trim().slice(0, -1)));
  for (const [h, t] of Object.entries(THEME)) { assert.ok(HABITS[h], h); assert.ok(themes.has(t), t); }
});
