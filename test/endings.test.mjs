// The Endings course (DECISIONS.md#endings) and what Bea says in a won ending, with the review's engine and, for king and
// pawn, the truth by brute force (fixtures/kpk.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Position, moveFrom, moveTo } from '../src/chess.js';
import { endings, kept, finished, attack, advise, why, toGo, stepsOf, method, standing, mirrored } from '../src/endings.js';
import { table } from '../tools/make-method.mjs';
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

// ---- What the words beside a move say, checked against the board by the rules alone: nothing here comes from src/method.js.
const dist = (a, b) => [Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4))].sort();
const one = (p, c) => p.board.findIndex((v, s) => !(s & 0x88) && v === c);
const edge = (s) => [0, 7].includes(s & 7) || [0, 7].includes(s >> 4);
function board(p, me) { // the kings, and what each side's move would do
  const K = one(p, me << 3 | 6), k = one(p, (me ^ 1) << 3 | 6), d = dist(K, k).join();
  return { K, k, facing: d === '0,2', knight: d === '1,2', check: p.inCheck(), mate: p.status()?.reason === 'checkmate' };
}
const replies = (p) => p.legalMoves().map((m) => moveTo(m));
const line = (a, b) => (a & 7) === (b & 7) || a >> 4 === b >> 4;
// A rook on r keeps the king on k to one side of it, for the one move they have.
const fenced = (p, r, k) => [(s) => s & 7, (s) => s >> 4].some((f) => f(r) !== f(k) && replies(p).every((t) => Math.sign(f(t) - f(r)) === Math.sign(f(k) - f(r))));
// [what the words say, what has to be so: w (before), n (after), m (the move), p (after it)]
const CLAIMS = [
  [/that’s mate/, ({ n }) => n.mate],
  [/Check (from|along|with|where|it a file)/, ({ n }) => n.check],
  [/kings are face to face/, ({ w }) => w.facing],
  [/opposite theirs, face to face|opposite their king, face to face/, ({ n }) => n.facing],
  [/kings are a knight’s move apart/, ({ w }) => w.knight],
  [/knight’s move from their king/, ({ n, to }) => dist(to, n.k).join() === '1,2'],
  [/leave the (rook|queen)\b|[Bb]ring your king|Step your king|Walk your king|King first|Your king needs|[Ss]tep opposite|Step straight back/, ({ type }) => type === 6],
  [/[Ss]lide (the|a) rook|Put (your|a) rook|Put your rook|your rook on a line|Move the fence/, ({ type }) => type === 4],
  [/along (the|its) fence|along its line|along the same line/, ({ from, to }) => line(from, to)],
  [/fence (is|stays) up|can’t cross|still can’t cross/, ({ p, n, rooks }) => n.check || rooks.some((r) => fenced(p, r, n.k))],
  [/king is beside your rook/, ({ w, from }) => dist(from, w.k)[1] === 1],
  [/king is on the edge/, ({ w }) => edge(w.k)],
  [/can’t leave/, ({ p }) => replies(p).every(edge)],
  [/leave theirs a square|still has a square/, ({ p }) => replies(p).length > 0],
  [/go back( a line)?\.$/, ({ p, n, from, to }) => { const f = from >> 4 === to >> 4 ? (s) => s & 7 : (s) => s >> 4, at = replies(p).map(f); return at.every((v) => v !== f(n.k)) && new Set(at).size === 1; }],
  [/It can’t take her/, ({ p, to }) => !replies(p).includes(to)],
  [/Spend a pawn move|pawn can queen|Push it|bring the pawn up|Queen the pawn/, ({ type }) => type === 1],
  [/Take it\./, ({ was }) => was !== 0],
  [/Their rook can be taken/, ({ was }) => (was & 7) === 4],
  [/Block the check/, ({ w0, n }) => w0 && !n.check],
  [/fourth rank, counting/, ({ to, me }) => to >> 4 === (me ? 4 : 3)],
];
const SAYS = CLAIMS[1][0];
function claims(words, before, uci, name) {
  const p = new Position(before), me = p.side, m = p.moveFromUci(uci), from = moveFrom(m), to = moveTo(m), type = p.board[from] & 7, was = p.board[to], w0 = p.inCheck(), w = board(p, me);
  p.make(m);
  const n = board(p, me), rooks = [...p.board.keys()].filter((s) => !(s & 0x88) && p.board[s] === (me << 3 | 4)), x = { p, me, w, w0, n, from, to, type, was, rooks };
  assert.ok(words.length > 20, name);
  for (const [say, so] of CLAIMS) if (say.test(words)) assert.ok(so(x), `${name}: ${before} ${uci} "${words}" fails ${say}`);
  // And the other way: a check, or a mate, is never left unsaid in the mates.
  if (type !== 1 && n.check && !p.count[1] && !p.count[9]) assert.match(words, SAYS, `${name}: ${before} ${uci} is a check`);
}

// The app's own loop: your move is Hint's, as endingHelp() in src/app.js picks it; the reply the engine's, or the attacker's in a lesson you hold.
async function playOut({ l, fen, name }) {
  const p = new Position(fen), me = p.side, seen = [], other = [];
  let most = 0;
  for (let n = 1; n <= 50; n++) {
    seen.push(p.fen().split(' ')[0]);
    const now = advise(l, p, me, seen), left = toGo(l, p, me);
    if (most) assert.ok(left < most, `${name}: each of Hint's moves brings the goal closer, ${most} then ${left} at ${p.fen()}`);
    most = left;
    let pick = l.kind === 'bridge' ? null : now[0];
    if (!pick) for (const c of now) {
      p.make(p.moveFromUci(c.uci));
      const e = finished(l.goal, p, me), ok = e || (e === null && kept(l.goal, (await ask(p)).score));
      p.unmake();
      if (ok) { pick = c; break; }
    }
    if (!pick) { other.push(n); pick = { uci: (await ask(p)).pv[0] }; }
    claims(why(l, p, me, pick.job && pick), p.fen(), pick.uci, name);
    const m = p.moveFromUci(pick.uci), san = p.san(m);
    p.make(m); seen.push(p.fen().split(' ')[0]);
    let end = finished(l.goal, p, me);
    if (end !== null) return { end, n, other };
    const r = await ask(p);
    if (pawnEnding(p)) assert.equal(kept(l.goal, r.score), truth(p) === (l.goal === 'queen'), `${l.id}: ${san} ${r.score}`);
    if (!kept(l.goal, r.score)) return { end: false, n, san };
    p.make(l.goal === 'hold' ? attack(p, seen) : p.moveFromUci(r.pv[0]));
    end = finished(l.goal, p, me);
    if (end !== null) return { end, n, other };
  }
  return { end: null };
}
// The most moves Hint may take against the engine: what it took when this was written. Before the method it was 6 6, 7 7, 27 17, 25 20, 21 13, 6 6, 9 11.
const MOST = { rooks: [6, 6], queen: [8, 10], rook: [19, 17], lead: [12, 12], spare: [9, 9], hold: [5, 5], bridge: [6, 10] };
for (const x of lessons) test(`${x.name}: Hint's moves reach the goal against the engine, and the words beside each are true`, async () => {
  const r = await playOut(x);
  assert.equal(r.end, true, JSON.stringify(r));
  assert.deepEqual(r.other, [], 'every move is the lesson’s own, none the engine’s');
  assert.ok(r.n <= MOST[x.l.id][x.l.fens.indexOf(x.fen)], `${r.n} moves`);
});

test('the three mates from positions all over the board: Hint’s words are true, the count falls every move, and it ends in mate', () => {
  for (const [id, pieces, games] of [['rook', 'KRk', 250], ['queen', 'KQk', 250], ['rooks', 'KRRk', 60]]) {
    const l = endings.lines.find((x) => x.id === id);
    let s = 5, n = 0;
    const rnd = (m) => (s = (s * 48271) % 2147483647) % m;
    while (n < games) {
      const on = [...pieces].map(() => rnd(64)), b = Array(64).fill('1'), flip = n % 2;
      on.forEach((q, i) => { b[q] = flip ? (pieces[i] === 'k' ? 'K' : pieces[i].toLowerCase()) : pieces[i]; });
      const fen = `${[0, 1, 2, 3, 4, 5, 6, 7].map((r) => b.slice(r * 8, r * 8 + 8).join('')).join('/').replace(/1+/g, (x) => x.length)} ${flip ? 'b' : 'w'} - - 0 1`;
      if (new Set(on).size < on.length || dist(...[0, on.length - 1].map((i) => (on[i] >> 3) * 16 + (on[i] & 7)))[1] < 2) continue;
      const p = new Position(fen), me = p.side;
      p.side ^= 1; const bad = p.inCheck(); p.side ^= 1;
      if (bad || !toGo(l, p, me)) continue; // not a position, or a piece goes at once
      n++;
      for (let left = toGo(l, p, me), seen = []; ; ) {
        seen.push(p.fen().split(' ')[0]);
        const m = advise(l, p, me, seen)[0];
        assert.ok(m, `${id}: a move at ${p.fen()}`);
        claims(why(l, p, me, m), p.fen(), m.uci, id);
        p.make(p.moveFromUci(m.uci)); seen.push(p.fen().split(' ')[0]);
        const end = finished('mate', p, me);
        if (end) break;
        assert.equal(end, null, p.fen());
        const next = p.legalMoves().map((r) => { p.make(r); const g = finished('mate', p, me) === null ? toGo(l, p, me) : 99; p.unmake(); return [g || 99, r]; }).sort((a, b) => b[0] - a[0]);
        assert.ok(next[0][0] < left, `${id}: ${next[0][0]} after ${left} at ${p.fen()}`); // the longest defence, and so every other
        p.make(next[n % 4 ? 0 : rnd(next.length)][1]);
        left = toGo(l, p, me);
      }
    }
  }
});

const mates = (p) => p.legalMoves().some((m) => { p.make(m); const e = p.status()?.reason === 'checkmate'; p.unmake(); return e; });
for (const l of endings.lines) test(`${l.id}: the example is legal, every one of your moves keeps the result, their replies are fair, and it ends at the goal`, async () => {
  const p = new Position(l.demo.fen), me = p.side, seen = [];
  assert.equal(p.fen().split(' ')[1], l.fens[0].split(' ')[1], 'the colour Learn has');
  for (const [uci, reply] of l.demo.steps) {
    assert.ok(p.legalMoves().some((m) => p.uci(m) === uci), uci);
    const now = advise(l, p, me, seen);
    if (l.kind === 'bridge') assert.ok(now.some((m) => m.uci === uci), `${uci} is the method's`); else assert.equal(now[0].uci, uci, 'Hint would play it too');
    seen.push(p.fen().split(' ')[0]);
    p.make(p.moveFromUci(uci)); seen.push(p.fen().split(' ')[0]);
    const end = finished(l.goal, p, me);
    if (!reply) { // the goal: at once, or after any reply that isn't the end of her
      if (l.goal === 'queen') for (const m of p.legalMoves()) { p.make(m); assert.equal(finished(l.goal, p, me), true); p.unmake(); } else assert.equal(end, true);
      continue;
    }
    assert.equal(end, null);
    assert.ok(kept(l.goal, (await ask(p)).score), `${uci} keeps it`);
    if (pawnEnding(p)) assert.equal(truth(p), l.goal === 'queen', uci);
    const legal = p.legalMoves(), quick = (m) => { p.make(m); const e = mates(p); p.unmake(); return e; }, r = p.moveFromUci(reply);
    assert.ok(legal.some((m) => p.uci(m) === reply), reply);
    if (l.goal === 'mate' && quick(r)) assert.ok(legal.every(quick), `${reply} walks into mate at ${p.fen()}`);
    p.make(r);
  }
  const steps = stepsOf(l);
  assert.equal(steps.at(-1).fen, p.fen());
  if (l.goal === 'mate') assert.equal(p.status().reason, 'checkmate');
  for (const s of steps) assert.ok(s.t && s.text, 'every step has a name and words');
  for (const s of steps) for (const m of s.marks) assert.ok(m.say, 'every mark has words for VoiceOver');
});

test('the plans: each move drawn is the one the method plays, and what the boards are said to be is so', async () => {
  for (const l of endings.lines) {
    assert.ok(l.plan.length >= 5 && l.plan.length <= 6, l.id);
    for (const c of l.plan) {
      const p = new Position(c.fen);
      if (c.move) assert.ok(advise(l, p, p.side).slice(0, l.kind === 'bridge' ? 9 : 1).some((m) => m.uci === c.move), `${l.id}: ${c.t}`);
    }
  }
  const card = (id, t) => new Position(endings.lines.find((l) => l.id === id).plan.find((c) => c.t === t).fen);
  for (const id of ['rooks', 'queen', 'rook']) assert.equal(card(id, 'The goal').status().reason, 'checkmate', id);
  assert.equal(card('queen', 'How it goes wrong').status().reason, 'stalemate');
  assert.equal(card('hold', 'The goal').status().reason, 'stalemate');
  for (const [id, t] of [['lead', 'How it goes wrong'], ['spare', 'How it goes wrong'], ['hold', '1. Stand in front'], ['hold', '2. Straight back'], ['hold', '3. Face their king']]) assert.equal(truth(card(id, t)), false, `${id}: ${t} is a draw`);
  assert.equal(truth(card('hold', 'How it goes wrong')), true); // the pawn queens
  // "From there the pawn gets home whoever is to move, unless they can take it at once": a king on a ringed square
  const from = (p, side, s) => { const q = new Position(p.fen()); q.board[one(q, 6)] = 0; q.board[s] = 6; q.side = side; return q; };
  const goal = card('lead', 'The goal');
  for (const s of [0x53, 0x54, 0x55]) for (let k = 0; k < 120; k++) { // d6, e6 and f6, against a king anywhere
    if (k & 0x88 || dist(s, k)[1] < 2 || goal.board[k] === 1) continue;
    const q = from(goal, 0, s); q.board[one(q, 14)] = 0; q.board[k] = 14;
    for (const side of dist(k, 0x34)[1] === 1 ? [0] : [0, 1]) { const f = new Position(`${q.fen().split(' ')[0]} ${side ? 'b' : 'w'} - - 0 1`); f.side ^= 1; const no = f.inCheck(); f.side ^= 1; if (!no) assert.equal(truth(f), true, f.fen()); }
  }
  // Rook and pawn: the king that left the pawn, and the rook that takes it, is a draw
  const lost = card('bridge', 'How it goes wrong');
  lost.make(lost.moveFromUci('d1d7'));
  assert.ok(Math.abs((await ask(lost)).score) < 200);
});

test('the method’s table is what tools/make-method.mjs writes', () => {
  const file = readFileSync(new URL('../src/method-data.js', import.meta.url), 'utf8');
  for (const kind of ['rook', 'queen', 'rooks', 'pawn']) assert.ok(file.includes(`  ${kind}: ${JSON.stringify(table(kind))},\n`), kind);
});

test('what the examples say would have happened instead is so', () => {
  const after = (fen, ...moves) => { const p = new Position(fen); for (const u of moves) { const m = p.moveFromUci(u); assert.ok(m, u); p.make(m); } return p; };
  assert.equal(after('8/8/8/8/8/8/4Q3/k2K4 w - - 0 1', 'd1c1').status().reason, 'stalemate'); // queen: Kc1 instead
  assert.equal(after('3k4/R7/4K3/8/8/8/8/8 w - - 0 1', 'a7h7', 'd8e8', 'h7h8').status().reason, 'checkmate'); // rook: back to e8
  assert.equal(truth(after('8/5k2/8/3K4/4P3/8/8/8 b - - 0 1', 'f7f6', 'd5d6')), true); // lead: f6 instead
  assert.equal(truth(after('8/4k3/8/4K3/4P3/8/8/8 b - - 0 1', 'e7d7', 'e5f6')), true); // spare: d7 instead
  for (const u of ['d7c8', 'd7e8']) assert.equal(truth(after('8/3k4/3P4/3K4/8/8/8/8 b - - 0 1', u)), true, u); // hold: either side loses
  assert.equal(truth(after('3k4/8/3PK3/8/8/8/8/8 b - - 0 1', 'd8c8')), true);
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
