// The Endings course (DECISIONS.md#endings) and what Bea says in a won ending, with the review's engine and, for king and
// pawn, the truth by brute force (fixtures/kpk.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, moveTo } from '../src/chess.js';
import { endings, kept, finished, attack, tipOf, method, standing, mirrored } from '../src/endings.js';
import { COURSES } from '../src/course.js';
import { ANALYSE } from '../src/engine.js';
import { nodeEngine } from '../tools/sf-node.mjs';
import { kpk, legalKpk, fenOf } from './fixtures/kpk.js';

ANALYSE.maxMs = 1e9; // nodes, not the machine's speed, end a search
const engine = nodeEngine();
let id = 0;
const fresh = (p) => { const f = p.fen().split(' '); f[4] = '0'; return f.join(' '); };
const ask = (p) => engine.request({ game: `t${id++}`, fen: fresh(p), moves: [], opts: { analyse: true } });
const win = kpk(), s64 = (s) => (s >> 4) * 8 + (s & 7);
// Whether the side with the pawn wins, for any king and pawn position of either colour.
function truth(p) {
  const f = p.fen(), white = /P/.test(f.split(' ')[0]), sq = {};
  for (let s = 0; s < 120; s++) if (!(s & 0x88) && p.board[s]) sq[p.board[s]] = white ? s64(s) : s64(s) ^ 56;
  const [K, k, P] = white ? [6, 14, 1] : [14, 6, 9];
  return win(p.side === (white ? 0 : 1) ? 0 : 1, sq[K], sq[k], sq[P]);
}
const pawnEnding = (p) => p.count[1] + p.count[9] === 1 && [2, 3, 4, 5].every((t) => !p.count[t] && !p.count[8 | t]);
const lessons = endings.lines.flatMap((l) => l.fens.map((fen, i) => ({ l, fen, name: `${l.id} ${i ? 'drill' : 'learn'}` })));

test('Endings is a course of five to eight endings, taught with both colours', () => {
  assert.ok(COURSES.includes(endings));
  assert.ok(endings.lines.length >= 5 && endings.lines.length <= 8);
  assert.deepEqual(new Set(lessons.map((x) => x.fen.split(' ')[1])), new Set(['w', 'b']));
  for (const { l, fen, name } of lessons) {
    const p = new Position(fen);
    assert.equal(p.status(), null, name);
    p.side ^= 1; assert.ok(!p.inCheck(), `${name}: the side not to move isn't in check`); p.side ^= 1;
    assert.equal(finished(l.goal, p, p.side), null, name);
    assert.ok(new Position(mirrored(fen)).legalMoves().length === p.legalMoves().length, name);
    if (pawnEnding(p)) assert.equal(truth(p), l.goal === 'queen', `${name}: ${l.goal} is the right result`);
  }
});

test('the engine tells a kept result from a lost one: every king and pawn position tried agrees with brute force', async () => {
  let s = 7, n = 0;
  const rnd = (m) => (s = (s * 48271) % 2147483647) % m;
  while (n < 150) {
    const a = rnd(64), b = rnd(64), pw = 8 + rnd(48);
    if (!legalKpk(1, a, b, pw)) continue;
    const p = new Position(fenOf(1, a, b, pw));
    if (p.status()) continue;
    const { score } = await ask(p);
    assert.equal(kept('queen', score), win(1, a, b, pw), `${p.fen()} ${score}`);
    n++;
  }
});

test('Hint keeps the win from any won king and pawn position tried, not only the lessons’', async () => {
  let s = 11, n = 0;
  const rnd = (m) => (s = (s * 48271) % 2147483647) % m;
  while (n < 100) {
    const a = rnd(64), b = rnd(64), pw = 8 + rnd(48);
    if (!legalKpk(0, a, b, pw) || !win(0, a, b, pw)) continue;
    const p = new Position(fenOf(0, a, b, pw)), { pv } = await ask(p);
    p.make(p.moveFromUci(pv[0]));
    if (pawnEnding(p)) assert.ok(truth(p), `${p.fen()} after ${pv[0]}`);
    n++;
  }
});

// The app's own loop: your move is Hint's (searched with the game so far, so it doesn't repeat its way to a draw), the reply the engine's, or the attacker's in a lesson you hold.
async function playOut({ l, fen }) {
  const p = new Position(fen), me = p.side, seen = [], moves = [];
  for (let n = 1; n <= 50; n++) {
    seen.push(p.fen().split(' ')[0]);
    assert.ok(tipOf(l, p, me).length > 20);
    const { pv } = await engine.request({ game: `t${id++}`, fen, moves: [...moves], opts: { analyse: true } }), m = p.moveFromUci(pv[0]), san = p.san(m);
    moves.push(pv[0]);
    p.make(m); seen.push(p.fen().split(' ')[0]);
    let end = finished(l.goal, p, me);
    if (end !== null) return { end, n };
    const r = await ask(p);
    if (pawnEnding(p)) assert.equal(kept(l.goal, r.score), truth(p) === (l.goal === 'queen'), `${l.id}: ${san} ${r.score}`);
    if (!kept(l.goal, r.score)) return { end: false, n, san };
    const reply = l.goal === 'hold' ? attack(p, seen) : p.moveFromUci(r.pv[0]);
    moves.push(p.uci(reply));
    p.make(reply);
    end = finished(l.goal, p, me);
    if (end !== null) return { end, n };
  }
  return { end: null };
}
for (const x of lessons) test(`${x.name}: Hint's moves reach the goal against the engine`, async () => {
  const r = await playOut(x);
  assert.equal(r.end, true, JSON.stringify(r));
});

test('in the pawn lessons there is something to get wrong: some first moves let the result slip, and some keep it', async () => {
  for (const { l, fen, name } of lessons.filter((x) => ['lead', 'spare', 'hold'].includes(x.l.id))) {
    const p = new Position(fen), good = p.legalMoves().filter((m) => { p.make(m); const ok = p.count[1] + p.count[9] ? truth(p) === (l.goal === 'queen') : l.goal === 'hold'; p.unmake(); return ok; });
    assert.ok(good.length && good.length < p.legalMoves().length, `${name}: ${good.length} of ${p.legalMoves().length}`);
  }
});

test('holding the draw: whichever right moves you choose, the attacker keeps its pawn, keeps asking, and the draw comes', () => {
  for (const { l, fen, name } of lessons.filter((x) => x.l.goal === 'hold')) {
    let only = 0, longest = 0;
    const walk = (p, me, seen, n, forced) => {
      assert.ok(n < 30, `${name}: it ends`);
      const ms = p.legalMoves().filter((m) => { p.make(m); const ok = !(p.count[1] + p.count[9]) || !truth(p); p.unmake(); return ok; });
      assert.ok(ms.length, `${name}: a move that holds, ${p.fen()}`);
      if (ms.length === 1 && p.legalMoves().length > 1) forced++;
      for (const m of ms.length > 2 ? [ms[n % ms.length]] : ms) {
        p.make(m);
        const st = finished(l.goal, p, me);
        if (st === null) {
          const a = attack(p, seen), was = p.count[1] + p.count[9];
          p.make(a);
          assert.ok(was && !p.legalMoves().some((x) => p.board[moveTo(x)]), `${name}: the pawn isn't given away, ${p.fen()}`);
          const e = finished(l.goal, p, me);
          if (e === null) walk(p, me, [...seen, p.fen().split(' ')[0]], n + 1, forced);
          else { assert.equal(e, true); only = Math.max(only, forced); longest = Math.max(longest, n); }
          p.unmake();
        } else { assert.equal(st, true); only = Math.max(only, forced); longest = Math.max(longest, n); }
        p.unmake();
      }
    };
    const p = new Position(fen);
    walk(p, p.side, [p.fen().split(' ')[0]], 1, 0);
    assert.ok(only >= 2, `${name}: at least two moves with one answer, ${only}`);
    assert.ok(longest >= 4, `${name}: ${longest} moves`);
  }
});

test('finished: mate and a safe queen count; stalemate, a lost queen and a bare king do not', () => {
  const f = (goal, fen, me) => finished(goal, new Position(fen), me);
  assert.equal(f('mate', 'k7/1Q6/1K6/8/8/8/8/8 b - - 1 9', 0), true);
  assert.equal(f('mate', 'k7/2Q5/1K6/8/8/8/8/8 b - - 1 9', 0), false); // stalemate
  assert.equal(f('hold', 'k7/P7/1K6/8/8/8/8/8 b - - 1 9', 1), true);
  assert.equal(f('queen', '3kQ3/8/8/8/8/8/8/K7 w - - 1 9', 0), true);
  assert.equal(f('queen', '3kQ3/8/8/8/8/8/8/K7 b - - 0 9', 0), null); // they can still take it
  assert.equal(f('queen', '4k3/8/8/8/8/8/8/K7 w - - 0 9', 0), false);
});

test('Bea on a won ending: the method fits the pieces, and nothing is said about pieces she no longer has', () => {
  const m = (fen) => method(new Position(fen), 0);
  assert.match(m('4k3/8/8/8/8/8/8/3QK3 w - - 0 1'), /stalemate/);
  assert.match(m('4k3/8/8/8/8/8/8/3RK3 w - - 0 1'), /fence my king in/);
  assert.match(m('4k3/8/8/8/8/8/8/Q2RK3 w - - 0 1'), /one piece guards a line/);
  assert.match(m('4k3/8/8/8/8/8/3P4/4K3 w - - 0 1'), /walk your king/);
  assert.equal(m('4k3/3p4/8/8/8/8/8/3QK3 w - - 0 1'), ''); // she has a pawn
  assert.equal(m('4k3/8/8/8/8/8/8/3BK3 w - - 0 1'), '');
});

test('Bea on a win that stands still: ten moves with a queen, sixteen with a rook, then 20, 10 and 5 moves left, once each', () => {
  const say = (half, said = 0, pieces = '3QK3', score = 900) => standing(new Position(`4k3/8/8/8/8/8/8/${pieces} b - - ${half} 60`), 0, score, said);
  assert.equal(say(17), null);
  assert.equal(say(19).text, 'You’re winning, but that’s 10 moves with nothing taken and no pawn moved. Follow my king to the edge with your queen, bring your own king up, then mate. Leave me a square until then, or it’s stalemate.');
  assert.equal(say(21, 1), null);
  assert.equal(say(29, 0, '3RK3'), null);
  assert.equal(say(31, 0, '3RK3').level, 1);
  assert.match(say(59, 1).text, /^20 moves left: the game is a draw unless something is taken or a pawn moves\./);
  assert.equal(say(61, 2), null);
  assert.match(say(79, 2).text, /^10 moves left/);
  assert.match(say(89, 3).text, /^5 moves left/);
  assert.equal(say(91, 4), null);
  assert.equal(say(100), null); // it's already a draw
  assert.equal(say(40, 0, '3BK3'), null); // nothing to win with
  // Not a bare king: only while the engine says you're well ahead.
  const mid = (score) => standing(new Position('4k3/3p4/8/8/8/8/3P4/3QK3 b - - 35 60'), 0, score, 0);
  assert.equal(mid(100), null);
  assert.match(mid(900).text, /18 moves with nothing taken and no pawn moved\. Push a pawn or trade a piece\.$/);
});
