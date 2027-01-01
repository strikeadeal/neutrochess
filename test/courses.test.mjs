// Courses (DECISIONS §32): every line is legal and passes the app's own review; the repertoire never contradicts
// itself; the schedule; and saves, including two tabs and older code.
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../src/chess.js';
import { inBook, ANALYSE } from '../src/engine.js';
import { classify, moveInfo, MATE } from '../src/review.js';
import { nodeEngine } from '../tools/sf-node.mjs';
import {
  COURSES, courseById, legacyPlans, parseLine, readLine, lineSide, lineKey, markLearnt, markMissed, markClean, lineState, courseProgress, drillQueue, nextStep,
  dueText, findCourse, moveText, DAY, DAYS,
} from '../src/course.js';
import { createStore } from '../src/store.js';
import { createStore as createV2Store } from './fixtures/store-v2.js'; // store.js as it shipped before Story

const lineCourses = [...COURSES.filter(c => c.kind === 'opening'), legacyPlans];
const fakeLS = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
};

// ---------------------------------------------------------------- the engine check
// Each position is scored as the post-game review scores it (ANALYSE: Stockfish, 100,000 nodes), without its time cap
// and from an empty hash, so the result doesn't depend on the machine. Then classify() names each move's category.
ANALYSE.maxMs = 1e9;
const engine = nodeEngine(), scored = new Map();
let fresh = 0;
async function score(p) {
  const k = p.fen();
  if (!scored.has(k)) {
    let r = { score: 0, move: null, second: null };
    if (!p.hasLegalMove()) r.score = p.inCheck() ? -MATE : 0;
    else r = await engine.request({ game: `course${++fresh}`, fen: k, moves: [], opts: { analyse: true } }); // a new game: ucinewgame
    scored.set(k, { score: r.score, move: r.move, second: r.second ?? null, book: await inBook(p) });
  }
  return scored.get(k);
}
// The review's category for every move of a line (UCI from fen).
export async function categories(uci, fen = START_FEN) {
  const p = new Position(fen), g = { evals: [], best: [], second: [], book: [], moves: [], info: [] };
  const add = async () => { const r = await score(p); g.evals.push(r.score); g.best.push(r.move); g.second.push(r.second); g.book.push(r.book); };
  await add();
  for (const u of uci) { const m = p.moveFromUci(u); g.info.push(moveInfo(p, m)); g.moves.push(u); p.make(m); await add(); }
  return uci.map((_, i) => classify(g, i + 1).kind);
}
const ERRORS = ['mistake', 'miss', 'blunder'];
// What's wrong with a line, by the rule: no move is a Mistake, Missed chance or Blunder, and the side the line
// teaches never plays even an Inaccuracy. `side`: the line’s colour ('w' or 'b').
async function faults(uci, side, fen = START_FEN) {
  const first = fen.split(' ')[1], kinds = await categories(uci, fen);
  return kinds.map((k, i) => {
    const mine = ((i % 2 === 0) === (first === 'w')) === (side === 'w');
    return ERRORS.includes(k) || (mine && k === 'inaccuracy') ? `move ${i + 1} (${uci[i]}): ${k}` : null;
  }).filter(Boolean);
}

test('every course line is legal, has no game-ending position on the way, and its notes belong to moves', () => {
  let lines = 0, notes = 0;
  for (const c of lineCourses) {
    assert.ok(['w', 'b'].includes(c.side) && ['opening', 'middlegame'].includes(c.kind) && c.lines.length >= 3, c.id);
    for (const l of c.lines) {
      const r = parseLine(l.pgn, l.fen); // throws on an illegal move or a note with no move before it
      lines++;
      assert.ok(r.uci.length >= 10 && r.uci.length <= 24, `${c.id}/${l.id}: ${r.uci.length} plies`);
      const p = new Position(r.fen);
      for (const u of r.uci) { p.make(p.moveFromUci(u)); assert.equal(p.status(), null, `${c.id}/${l.id} ends the game at ${u}`); }
      // Every one of the learner's moves is explained, or the line's summary covers it; notes are short enough for the
      // note box (three lines at 393 px) and in plain text.
      for (const n of r.notes) { if (n) notes++; assert.ok(n.length <= 150, `${c.id}/${l.id}: note too long (${n.length}): ${n}`); assert.doesNotMatch(n, /[<>{}]/); }
      assert.ok(l.end && l.end.length <= 160, `${c.id}/${l.id}: summary`);
      assert.ok(r.notes.some(Boolean), `${c.id}/${l.id} has notes`);
      // A game that reaches the end of the line is linked back to it from the review.
      if (c.kind === 'middlegame') {
        assert.ok(l.fen && l.fen !== START_FEN);
        assert.ok(r.notes.every((note, i) => i % 2 || note), 'explain each White move');
        continue;
      }
      assert.deepEqual(findCourse(r.uci, 99), { course: c.id, line: l.id, ply: r.uci.length }, `${c.id}/${l.id} is found from a game`);
      assert.deepEqual(findCourse(r.uci, 99, lineSide(c, l)), { course: c.id, line: l.id, ply: r.uci.length }, `${c.id}/${l.id} is found from your game`);
    }
    assert.ok(c.about.length <= 320, `${c.id}: introduction`);
  }
  assert.ok(lines >= 12 && notes >= 80, `${lines} lines, ${notes} notes`);
});

// Courses whose first release had both colours: every line counts towards finishing, and each has its own digest.
const WHOLE = {
  sicilian: { key: 'e4 c5', side: 'w', lines: { english: 'w', yugoslav: 'w', keres: 'w', najdorf: 'b', dragon: 'b', sveshnikov: 'b' }, digest: 'fb2911b3f6a6a2c8' },
  scandi: { key: 'e4 d5', side: 'b', lines: { qa5: 'b', 'nf6-d4': 'b', 'nf6-c4': 'b', 'vs-qa5': 'w', 'vs-qd6': 'w', 'vs-nf6': 'w' }, digest: 'c1d3aadea1d65e29' },
  gambit: { key: 'd4 d5 c4', side: 'w', lines: { exchange: 'w', 'slav-w': 'w', 'accepted-w': 'w', 'accepted-b5': 'w', bg5: 'b', cxd5: 'b', nf3: 'b', 'slav-b': 'b', 'accepted-b': 'b' }, digest: '7b7694bf8a730dd5' },
};
test('the six existing lines stay intact and two named lines teach the opposite colour', () => {
  const openings = COURSES.filter(c => c.kind === 'opening' && !WHOLE[c.id]);
  const old = openings.map(c => [c.id, c.side, c.lines.slice(0, 6)]);
  assert.equal(createHash('sha256').update(JSON.stringify(old)).digest('hex'), '284399ee18551e1109c58ec5833c54fe369792934956836a12b6961cc1409262');
  for (const c of openings) {
    assert.equal(c.lines.length, 8);
    assert.equal(new Set(c.lines.map(l => l.name)).size, 8);
    for (const l of c.lines.slice(6)) {
      assert.equal(l.added, true);
      assert.equal(l.side, c.side === 'w' ? 'b' : 'w');
      const r = readLine(c, l);
      assert.ok(r.notes.every((n, i) => 'wb'[i % 2] !== l.side || n), l.id);
    }
  }
});

for (const [id, want] of Object.entries(WHOLE)) test(`${id}: its first release has both colours, and every line counts towards finishing it`, () => {
  const c = courseById(id), d = {};
  assert.equal(c.key, want.key);
  assert.equal(c.side, want.side);
  assert.deepEqual(c.lines.map(l => [l.id, l.side]), Object.entries(want.lines));
  const moves = c.lines.map(l => {
    const r = readLine(c, l);
    assert.deepEqual(r.sans.slice(0, 2), want.key.split(' ').slice(0, 2), l.id);
    assert.ok(r.notes.every((n, i) => 'wb'[i % 2] !== l.side || n), l.id);
    assert.ok(!l.added);
    assert.equal(courseProgress(d, c, T0).earlier, false);
    assert.deepEqual(nextStep(d, c, T0).lines, [l.id]);
    const key = lineKey(c.id, l.id);
    markLearnt(d, key, T0);
    markClean(d, key, T0);
    return `${key}:${r.uci.join(' ')}`;
  }).join('\n');
  assert.ok(courseProgress(d, c, T0).complete);
  assert.equal(createHash('sha256').update(moves).digest('hex').slice(0, 16), want.digest);
});

test('learner replies agree except at the named choices, and no line repeats another', () => {
  for (const c of lineCourses) {
    const mine = new Map(), seen = new Set(), forks = [];
    // Zero-based plies. Black chooses the Sicilian move order at 2 and the Najdorf or Dragon at 5, and how to take back on d5 in the Scandinavian
    // and which of three defences to the Queen's Gambit.
    const choices = { italian: [5], london: [3], scotch: [7], caro: [4], nimzo: [6], kid: [8], sicilian: [9, 3], scandi: [3], gambit: [3, 3] }[c.id] || [];
    for (const l of c.lines) {
      const r = readLine(c, l), p = new Position(r.fen), key = r.uci.join(' ');
      for (const other of seen) assert.ok(!other.startsWith(key) && !key.startsWith(other), `${c.id}/${l.id} is part of another line`);
      seen.add(key);
      r.uci.forEach((u, i) => {
        const k = p.fen().split(' ').slice(0, 4).join(' ');
        if ('wb'[p.side] === lineSide(c, l)) {
          if (mine.has(k) && mine.get(k) !== u) {
            assert.ok(l.side && choices.includes(i), `${c.id}/${l.id}: ${u} where another line plays ${mine.get(k)}`);
            forks.push(i);
          }
          mine.set(k, u);
        }
        p.make(p.moveFromUci(u));
      });
    }
    assert.deepEqual(forks, choices);
  }
});

test('every move of every line passes the review: nothing worse than an Inaccuracy, and never one by the side the line teaches', { timeout: 600000 }, async () => {
  const report = [];
  for (const c of lineCourses) for (const l of c.lines) {
    const r = readLine(c, l), bad = await faults(r.uci, lineSide(c, l), r.fen);
    const p = new Position(r.fen);
    for (const u of r.uci) p.make(p.moveFromUci(u));
    const end = (await score(p)).score * ('wb'[p.side] === lineSide(c, l) ? 1 : -1); // centipawns, for the side the line teaches
    report.push(`${c.id}/${l.id}: ends ${end}: ${(await categories(r.uci, r.fen)).join(' ')}`);
    assert.deepEqual(bad, [], `${c.id}/${l.id}`);
  }
  if (process.env.COURSE_REPORT) console.log(report.join('\n'));
});

test('the check fails a line with a bad move in it (a control)', async () => {
  const kinds = async (t, side) => (await faults(parseLine(t).uci, side)).map((f) => f.split(': ')[1]);
  // A blunder by the learner: 9.Qb3?? leaves the bishop on c4 to the d5 pawn.
  assert.deepEqual(await kinds('1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Bd2 Bxd2+ 8.Nbxd2 d5 9.Qb3 dxc4', 'w'), ['blunder']);
  // A Mistake fails the line whichever side plays it: 2…f6 weakens the king and blocks the knight's best square.
  assert.deepEqual(await kinds('1.e4 e5 2.Nf3 f6', 'b'), ['mistake']);
  assert.deepEqual(await kinds('1.e4 e5 2.Nf3 f6', 'w'), ['mistake']);
  // An Inaccuracy fails it only when the learner plays it: 6…Nf6, where the review wants the usual 6…h6.
  const nf6 = '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 Nf6';
  assert.deepEqual(await kinds(nf6, 'b'), ['inaccuracy']);
  assert.deepEqual(await kinds(nf6, 'w'), []);
  // The Queen's Gambit Declined, which the house engine called an Inaccuracy at 2…e6 (§32), passes with Stockfish (§33).
  assert.deepEqual(await kinds('1.d4 d5 2.c4 e6 3.Nc3', 'b'), []);
});

test('a course line is read the same way the app reads it: notes on the move before them, SAN as the app writes it', () => {
  const r = parseLine('1.e4 {Centre.} e5 2.Nf3 {Attack e5.} Nc6 3.Bb5');
  assert.deepEqual(r.sans, ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']);
  assert.deepEqual(r.uci, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']);
  assert.deepEqual(r.notes, ['Centre.', '', 'Attack e5.', '', '']);
  assert.throws(() => parseLine('1.e4 e5 2.Ke3'), /illegal move Ke3 after e4 e5/);
  assert.throws(() => parseLine('{No move yet.} 1.e4'), /stray note/);
  assert.equal(moveText(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']), '1.e4 e5 2.Nf3 Nc6 3.Bc4');
  assert.equal(moveText(['c6', 'd4'], 1), '1…c6 2.d4');
});

// ---------------------------------------------------------------- the schedule
const C = { id: 'c', lines: [{ id: 'a' }, { id: 'b' }, { id: 'n' }] };
const T0 = Date.UTC(2026, 11, 1);
test('learn, then a clean drill: the line is learnt, up a box, and back after a day; then 3, 7, 14 and 30 days', () => {
  const d = {};
  assert.equal(lineState(d, 'c/a', T0).state, 'new');
  markLearnt(d, 'c/a', T0);
  assert.deepEqual(lineState(d, 'c/a', T0), { state: 'due', box: 0, due: T0, done: false }); // drill it straight away
  markClean(d, 'c/a', T0 + 1000);
  assert.equal(lineState(d, 'c/a', T0 + 2000).state, 'learnt');
  assert.equal(d.lines['c/a'].due, T0 + 1000 + DAY);
  let at = T0 + 1000;
  for (const days of DAYS.slice(2)) { at = d.lines['c/a'].due; markClean(d, 'c/a', at); assert.equal(d.lines['c/a'].due - at, days * DAY); }
  markClean(d, 'c/a', d.lines['c/a'].due); // box 5 stays at 30 days
  assert.equal(d.lines['c/a'].box, 5);
  assert.equal(lineState(d, 'c/a', d.lines['c/a'].due - 1).state, 'learnt');
  assert.equal(lineState(d, 'c/a', d.lines['c/a'].due).state, 'due');
});

test('a miss puts the line back in box 0 and due now; it stays learnt (the course stays complete)', () => {
  const d = {};
  markLearnt(d, 'c/a', T0); markClean(d, 'c/a', T0); markClean(d, 'c/a', T0 + DAY);
  markMissed(d, 'c/a', T0 + 2 * DAY);
  assert.deepEqual(lineState(d, 'c/a', T0 + 2 * DAY), { state: 'due', box: 0, due: T0 + 2 * DAY, done: true });
  assert.equal(d.lines['c/a'].misses, 1);
  assert.equal(d.lines['c/a'].drills, 3);
  // A miss straight after learning: not learnt until a clean drill.
  markLearnt(d, 'c/b', T0); markMissed(d, 'c/b', T0);
  assert.equal(lineState(d, 'c/b', T0).done, false);
  markLearnt(d, 'c/b', T0 + 5); // learning again changes nothing in the schedule
  assert.equal(d.lines['c/b'].due, T0);
});

test('what to drill: due lines, most overdue first; with nothing due, every learnt line, weakest first; never a new one', () => {
  const d = {};
  assert.deepEqual(drillQueue(d, C, T0), []);
  assert.deepEqual(nextStep(d, C, T0), { kind: 'learn', lines: ['a'] });
  markLearnt(d, 'c/a', T0); markLearnt(d, 'c/b', T0 - 5);
  assert.deepEqual(drillQueue(d, C, T0), ['b', 'a']);
  assert.deepEqual(nextStep(d, C, T0), { kind: 'drill', lines: ['b', 'a'], due: true });
  markClean(d, 'c/a', T0); markClean(d, 'c/b', T0); markClean(d, 'c/b', T0 + DAY);
  assert.deepEqual(nextStep(d, C, T0 + 10), { kind: 'learn', lines: ['n'] }, 'nothing due: the next new line');
  markLearnt(d, 'c/n', T0 + 10); markClean(d, 'c/n', T0 + 10);
  assert.deepEqual(nextStep(d, C, T0 + 20), { kind: 'drill', lines: ['a', 'n', 'b'], due: false }, 'all learnt, nothing due: weakest first');
  assert.deepEqual(courseProgress(d, C, T0 + 20), { lines: 3, learnt: 3, due: 0, fresh: 0, complete: true, earlier: false, started: true });
  assert.deepEqual(drillQueue(d, C, T0 + DAY + 20), ['a', 'n']); // b is in box 2
  assert.equal(dueText(T0 + DAY, T0), 'tomorrow');
  assert.equal(dueText(T0 + 3 * DAY - 5, T0), 'in 3 days');
  assert.equal(dueText(T0, T0), 'today');
});

// ---------------------------------------------------------------- lines added to a course (§36)
// The lines saved progress and drills in progress name (§32, §35): their ids, order and moves never change. A digest of
// every one's moves, so an edit to any of them fails here. Notes and summaries may change; they aren't in the digest.
const FIRST = 'italian/giuoco italian/d6 italian/two-knights london/e6 london/c5 london/bf5 london/kid scotch/c3 scotch/dxc3 scotch/nf6 caro/classical caro/advance caro/exchange caro/two-knights nimzo/e3 nimzo/qc2 nimzo/a3 nimzo/qgd kid/classical kid/samisch kid/four-pawns kid/fianchetto plans/rook plans/wing plans/tempo';
test('the lines a course first had keep their ids, order and moves; added lines come after them', () => {
  // The courses in WHOLE have their own digests above.
  const first = lineCourses.filter(c => !WHOLE[c.id]).flatMap((c) => c.lines.filter((l) => !l.added).map((l) => ({ c, l })));
  assert.equal(first.map(({ c, l }) => lineKey(c.id, l.id)).join(' '), FIRST);
  const moves = first.map(({ c, l }) => `${lineKey(c.id, l.id)}:${readLine(c, l).uci.join(' ')}`).join('\n');
  assert.equal(createHash('sha256').update(moves).digest('hex').slice(0, 16), '98a9cbd0eadd0e94');
  for (const c of lineCourses) assert.ok(c.lines.findIndex((l) => l.added) === -1 || c.lines.slice(c.lines.findIndex((l) => l.added)).every((l) => l.added), `${c.id}: added lines come last, so the first lines keep their numbers`);
});

test('a course finished before lines were added keeps its check; the added lines are new, and Learn takes them next', () => {
  const c = COURSES.find((x) => x.id === 'italian'), d = {};
  for (const id of ['giuoco', 'd6', 'two-knights']) { markLearnt(d, `italian/${id}`, T0); markClean(d, `italian/${id}`, T0 + 1); }
  markClean(d, 'italian/giuoco', T0 + 2 * DAY); // one line further up the boxes than the others
  const before = JSON.stringify(d);
  const p = courseProgress(d, c, T0 + 3 * DAY);
  assert.deepEqual(p, { lines: 8, learnt: 3, due: 2, fresh: 5, complete: false, earlier: true, started: true });
  assert.deepEqual(['giuoco', 'd6', 'two-knights', 'petrov', 'na5', 'bb6'].map((id) => lineState(d, `italian/${id}`, T0 + 3 * DAY).state), ['learnt', 'due', 'due', 'new', 'new', 'new']);
  assert.deepEqual(nextStep(d, c, T0 + 3 * DAY), { kind: 'drill', lines: ['d6', 'two-knights'], due: true }, 'what was due before is still due first');
  assert.deepEqual(nextStep(d, c, T0 + 1), { kind: 'learn', lines: ['petrov'] }, 'nothing due: the first added line');
  assert.equal(JSON.stringify(d), before, 'reading progress never changes it');
  // Learning the added lines: still earlier, until every line is learnt; then complete, as before.
  for (const id of ['petrov', 'na5']) { markLearnt(d, `italian/${id}`, T0 + 5); markClean(d, `italian/${id}`, T0 + 6); }
  assert.deepEqual(courseProgress(d, c, T0 + 7), { lines: 8, learnt: 5, due: 0, fresh: 3, complete: false, earlier: true, started: true });
  markLearnt(d, 'italian/bb6', T0 + 8); markClean(d, 'italian/bb6', T0 + 9);
  assert.deepEqual(courseProgress(d, c, T0 + 10), { lines: 8, learnt: 6, due: 0, fresh: 2, complete: false, earlier: true, started: true });
  for (const l of c.lines.slice(6)) { markLearnt(d, 'italian/' + l.id, T0 + 10); markClean(d, 'italian/' + l.id, T0 + 11); }
  assert.deepEqual(courseProgress(d, c, T0 + 12), { lines: 8, learnt: 8, due: 0, fresh: 0, complete: true, earlier: false, started: true });
  // Not finished before: no check. Two of three first lines learnt is just progress.
  const e = {};
  for (const id of ['giuoco', 'petrov']) { markLearnt(e, `italian/${id}`, T0); markClean(e, `italian/${id}`, T0); }
  assert.equal(courseProgress(e, c, T0).earlier, false);
  assert.equal(courseProgress({}, C, T0).earlier, false, 'a course with no added lines is never "earlier"');
});

// ---------------------------------------------------------------- from a game's review to a course
test('a game is linked to the deepest course position it reached, transpositions included', () => {
  const ucis = (t) => parseLine(t).uci;
  assert.deepEqual(findCourse(ucis('1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Nc3')), { course: 'italian', line: 'giuoco', ply: 12 });
  assert.equal(findCourse(ucis('1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6')).course, 'caro');
  assert.equal(findCourse(ucis('1.Nf3 Nf6 2.c4 e6 3.d4 d5')).course, 'nimzo', 'a transposition into the QGD line');
  const sicilian = ucis('1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6');
  assert.deepEqual(findCourse(sicilian, 30, 'w'), { course: 'sicilian', line: 'yugoslav', ply: 10 });
  assert.deepEqual(findCourse(sicilian, 30, 'b'), { course: 'sicilian', line: 'dragon', ply: 10 });
  const scandi = ucis('1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 c6 6.Bc4 Bf5 7.Bd2 e6 8.Qe2');
  assert.deepEqual(findCourse(scandi, 30, 'b'), { course: 'scandi', line: 'qa5', ply: 14 });
  assert.deepEqual(findCourse(scandi, 30, 'w'), { course: 'scandi', line: 'vs-qa5', ply: 14 });
  assert.equal(findCourse(ucis('1.e4 d5 2.exd5 c6 3.d4 cxd5 4.Bd3'), 30, 'b').course, 'caro', 'the Scandinavian turned into a Caro-Kann Exchange');
  // One Queen's Gambit Declined, by three move orders. …Nf6 first, with 3.Nf3 to avoid …Bb4, is the Nimzo-Indian course's own line.
  const d5 = ucis('1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bh4 b6'), nf6 = ucis('1.d4 Nf6 2.c4 e6 3.Nf3 d5 4.Nc3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6');
  assert.deepEqual(findCourse(d5, 30, 'b'), { course: 'gambit', line: 'bg5', ply: 11 });
  assert.deepEqual(findCourse(nf6, 30, 'b'), { course: 'nimzo', line: 'qgd', ply: 14 });
  const nc3 = ucis('1.d4 Nf6 2.c4 e6 3.Nc3 d5 4.Nf3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6');
  assert.deepEqual(findCourse(nc3, 30, 'b'), { course: 'gambit', line: 'bg5', ply: 11 }, '…Bb4 was there, and Black chose …d5');
  assert.deepEqual(findCourse(nc3, 30, 'w'), { course: 'gambit', line: 'exchange', ply: 6 });
  assert.deepEqual(findCourse(d5, 30, 'w'), { course: 'gambit', line: 'exchange', ply: 6 });
  assert.equal(findCourse(nf6, 30, 'w').course, 'gambit', 'White played a Queen\'s Gambit by either order');
  assert.equal(findCourse(d5).course, 'gambit', 'two players: the move order decides');
  assert.equal(findCourse(nf6).course, 'nimzo');
  assert.equal(findCourse(ucis('1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.e3 Bb4 5.Bd3 O-O 6.Nf3 c5'), 30, 'b').course, 'nimzo', '…Bb4 makes it a Nimzo-Indian, even after 1…d5');
  for (const side of ['w', 'b']) assert.equal(findCourse(ucis('1.d4 Nf6 2.Nf3 e6 3.c4 b6'), 30, side).course, 'nimzo', 'no …d5: as it was');
  assert.deepEqual(findCourse(ucis('1.d4 d5 2.Nf3 Nf6 3.c4 e6 4.Nc3 Be7'), 30, 'b'), { course: 'gambit', line: 'nf3', ply: 8 });
  assert.equal(findCourse(ucis('1.d4 d5 2.Nf3 Nf6 3.e3 e6'), 30, 'b'), null, 'no c4, no Queen\'s Gambit');
  assert.equal(findCourse(ucis('1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5'), 30, 'w').line, 'accepted-w');
  assert.equal(findCourse(ucis('1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5'), 30, 'b').line, 'accepted-b');
  assert.equal(findCourse(ucis('1.e4 e6 2.d4 d5')), null, 'no course has the French');
  assert.equal(findCourse(ucis('1.e4 e5 2.Nf3 Nc6 3.Bb5 a6'), 30), null, 'the Ruy Lopez shares 1.e4 e5 2.Nf3 Nc6, not the course');
  assert.equal(findCourse(ucis('1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5'), 4), null, 'only the first plies count');
  // The London (White) and the Nimzo-Indian's answer to 2.Bf4 (Black) share 15 plies (§36): your own side's course wins.
  const london = ucis('1.d4 Nf6 2.Bf4 d5 3.e3 c5 4.c3 Nc6 5.Nd2 e6 6.Ngf3 Bd6 7.Bg3 O-O 8.Bd3 b6');
  assert.deepEqual(findCourse(london, 30, 'w'), { course: 'london', line: 'e6', ply: 15 }, 'as White: the London, where it ends');
  assert.deepEqual(findCourse(london, 30, 'b'), { course: 'nimzo', line: 'london', ply: 16 }, 'as Black: the Nimzo-Indian');
  assert.deepEqual(findCourse(london.slice(0, 13), 30, 'b'), { course: 'nimzo', line: 'london', ply: 13 }, 'as Black, partway');
  assert.deepEqual(findCourse(london.slice(0, 13)), { course: 'london', line: 'e6', ply: 13 }, 'no side (two players): the first course');
  assert.equal(findCourse(ucis('1.d4 Nf6 2.Bf4 g6 3.e3 Bg7 4.Nf3 O-O'), 30, 'b').course, 'kid', 'the King\'s Indian against the London');
  assert.equal(findCourse(ucis('1.e4 c6 2.Nf3 d5'), 30, 'w').course, 'caro', 'no course of yours: the other side\'s');
});

// ---------------------------------------------------------------- saves
test('progress is merged across two tabs: each writes through update, so neither loses the other\'s result', () => {
  const ls = fakeLS(), a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.update('courses', (d) => markLearnt(d, 'italian/giuoco', T0));
  const stale = b.load('courses'); // B read before A's next writes
  a.update('courses', (d) => markClean(d, 'italian/giuoco', T0 + 1));
  b.update('courses', (d) => markLearnt(d, 'caro/advance', T0 + 2)); // a different line
  b.update('courses', (d) => markMissed(d, 'italian/giuoco', T0 + 3)); // the same line, later
  const d = createStore(ls, 'C').load('courses');
  assert.ok(d.lines['caro/advance'].learnt);
  assert.equal(d.lines['italian/giuoco'].done, T0 + 1, 'A\'s clean drill stands (the course stays learnt)');
  assert.equal(d.lines['italian/giuoco'].box, 0, 'B\'s later miss applies to what was stored');
  assert.equal(d.lines['italian/giuoco'].drills, 2);
  assert.equal(stale.lines['italian/giuoco'].drills, 0, 'what B held before was never written back');
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:courses')).schema, 1);
});

test('the learn or drill in progress has the game\'s revision guard: a stale tab adopts the newer one', () => {
  const ls = fakeLS(), a = createStore(ls, 'A'), b = createStore(ls, 'B');
  const g = (moves) => ({ id: 'cs1', mode: 'course', color: 'w', fen: START_FEN, moves, result: null, cs: { course: 'italian', line: 'giuoco', kind: 'drill' } });
  assert.ok(a.saveGame(g([]), 'course').ok);
  b.adoptGame('course');
  assert.ok(b.saveGame(g(['e2e4', 'e7e5']), 'course').ok);
  const r = a.saveGame(g(['e2e4']), 'course');
  assert.equal(r.reason, 'conflict');
  assert.deepEqual(r.current.moves, ['e2e4', 'e7e5']);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:course')).schema, 1);
  assert.equal(ls.getItem('neutrochess:v1:game'), null, 'the game key is never touched');
});

test('the store as it shipped before Story ignores the course keys, and its saves leave them alone', () => {
  const ls = fakeLS(), s = createStore(ls, 'NEW');
  s.saveGame({ id: 'cs1', mode: 'course', color: 'b', fen: START_FEN, moves: ['e2e4'], result: null, cs: {} }, 'course');
  s.update('courses', (d) => markLearnt(d, 'caro/advance', T0));
  s.saveSettings({ mode: 'course', course: 'caro' });
  const before = [ls.getItem('neutrochess:v1:course'), ls.getItem('neutrochess:v1:courses')];
  const old = createV2Store(ls, 'OLD');
  assert.equal(old.loadGame().game, null, 'no game: the course in progress isn\'t one');
  assert.ok(old.saveGame({ id: 'g', opp: 'pip', color: 'w', fen: START_FEN, moves: [], result: null }).ok);
  assert.ok(old.saveSettings({ ...old.loadSettings(), sound: false }));
  assert.deepEqual([ls.getItem('neutrochess:v1:course'), ls.getItem('neutrochess:v1:courses')], before);
  assert.deepEqual(createStore(ls, 'NEW2').loadSettings(), { mode: 'course', course: 'caro', sound: false }, 'older code keeps the new fields');
});

test('principle positions are distinct, balanced and every credited move passes review', { timeout: 120000 }, async () => {
  const course = COURSES.find(c => c.id === 'plans');
  const boards = course.lines.flatMap(l => l.boards);
  assert.equal(boards.length, 30);
  assert.equal(new Set(boards.map(b => b.fen.split(' ')[0])).size, 30);
  assert.equal(boards.filter(b => b.fen.includes(' w ')).length, 15);
  for (const b of boards) {
    const p = new Position(b.fen);
    assert.equal(p.fen(), b.fen);
    assert.equal(p.status(), null);
    assert.equal(b.choices.length, 3);
    assert.ok(b.clue && Object.keys(b.moves).length);
    for (const [u, why] of Object.entries(b.moves)) {
      assert.ok(p.moveFromUci(u) && why, b.fen + u);
      assert.deepEqual(await faults([u], b.fen.split(' ')[1], b.fen), [], b.fen);
    }
  }
});

test('the course index knows every line, and each course\'s key moves lead into all its lines', () => {
  for (const c of COURSES) {
    const p = courseProgress({}, c, T0);
    assert.deepEqual(p, { lines: c.lines.length, learnt: 0, due: 0, fresh: c.lines.length, complete: false, earlier: false, started: false });
    assert.equal(new Set(c.lines.map((l) => l.id)).size, c.lines.length);
    for (const l of c.lines) assert.equal(lineKey(c.id, l.id), `${c.id}/${l.id}`);
  }
});

// ---------------------------------------------------------------- an opening's "i" page (DECISIONS → Courses)
// The moves a page writes in notation: with a move number (5.d4, 3…Bb4), an ellipsis for Black (…d5), or a piece or
// castling with no prefix for White (Bb3). In a sequence (1.e4 e5 2.Nf3), the move straight after a numbered one is
// Black's reply. Each must be one the course's lines play, by that side, at that move number when it has one. Bare
// squares and bare pawn moves (f7, "c3 and d4") aren't read as moves: the PR lists those claims.
const MOVE = /(?<![\w.…])(?:(\d+)(\.|…)|(…))?([KQRBN][a-h]?[1-8]?x?[a-h][1-8]|O-O(?:-O)?|[a-h](?:x[a-h])?[1-8](?:=[QRBN])?)[+#]?(?![\w-])/g;
const bare = (s) => s.replace(/[+#]$/, '');
export function strayMoves(c, text) {
  const lines = c.lines.map((l) => readLine(c, l).sans.map(bare)), out = [];
  let after = null; // the numbered White move just read, if any
  for (const m of text.matchAll(MOVE)) {
    let [tok, n, dot, ell, san] = m, black = dot === '…' || !!ell;
    if (!n && !ell && after && /^ +$/.test(text.slice(after.end, m.index))) { n = after.n; black = true; } // its reply
    after = n && !black ? { n, end: m.index + tok.length } : null;
    if (!n && !ell && /^[a-h]/.test(san)) continue; // a square, or a pawn move with no number: not checked
    const ply = n ? 2 * (n - 1) + (black ? 1 : 0) : null;
    const played = lines.some((s) => s.some((m, i) => m === san && (ply === null ? i % 2 === (black ? 1 : 0) : i === ply)));
    if (!played) out.push(tok);
  }
  return out;
}
const pageText = (i) => [i.overview, ...i.principles.flat(), i.purpose, ...i.themes.flat()];

test('every opening has its "i" page: an overview, three principles, its purpose and middlegame themes, naming only moves its lines play', () => {
  for (const c of COURSES) {
    if (c.kind !== 'opening') { assert.equal(c.info, undefined, `${c.id} has no "i" page`); continue; }
    assert.ok(c.info, `${c.id} has an "i" page`);
    const { overview, principles, purpose, themes, ...rest } = c.info;
    assert.deepEqual(Object.keys(rest), [], `${c.id}: only the four parts`);
    assert.ok(typeof overview === 'string' && typeof purpose === 'string', c.id);
    assert.equal(principles.length, 3, `${c.id}: three principles`);
    assert.ok(themes.length >= 2 && themes.length <= 3, `${c.id}: two or three middlegame themes`);
    for (const p of [...principles, ...themes]) assert.ok(p.length === 2 && /\.$/.test(p[0]), `${c.id}: a lead ending in a full stop, then the text: ${p}`);
    const text = pageText(c.info);
    for (const t of text) { assert.ok(t.trim().length > 3, `${c.id}: empty part`); assert.doesNotMatch(t, /[<>{}]/); }
    const words = text.join(' ').split(/\s+/).length;
    assert.ok(words <= 350, `${c.id}: ${words} words, over 350 (a couple of minutes' reading)`);
    assert.deepEqual(strayMoves(c, text.join(' ')), [], `${c.id}: moves the course's lines don't play`);
  }
  // A control: the check catches a move the course doesn't play, by the wrong side, or at the wrong number.
  const italian = COURSES.find((c) => c.id === 'italian');
  assert.deepEqual(strayMoves(italian, '3.Bb5, …Bb3, 4.d4, f7, c3 and d4, 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bb4, …d5, 10.Qb3, O-O, 2.Nf3 Nf6 3.d4'), ['3.Bb5', '…Bb3', '4.d4', 'Bb4', '3.d4']);
});
