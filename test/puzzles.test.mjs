// Puzzles (DECISIONS §22): the subset script, the shipped set, the solving rule, rating and progress, choosing a puzzle,
// and saves (including that older code ignores the new keys).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { Position, moveFrom, WHITE } from '../src/chess.js';
import { PUZZLE } from '../src/engine.js';
import { nodeEngine } from '../tools/sf-node.mjs';
import {
  parseSet, validate, THEMES, PRACTICE, DIFFICULTY, inTheme, pickPuzzle, dailyPuzzle, dayNumber, glicko, progress, record, scoreOf,
  firstLook, judgeAlternative, mateAfter, confirmed, asGood, goalOf, goalSpoken, nudgeOf, aboutOf, solverColour, START, expected,
} from '../src/puzzle.js';
import { build, extend, readLines, candidate } from '../tools/make-puzzles.mjs';
import { createStore, SCHEMA } from '../src/store.js';
import { createStore as createOldStore } from './fixtures/store-v1.js';
import { MATE } from '../src/review.js';

const SAMPLE = new URL('./fixtures/lichess-sample.csv', import.meta.url).pathname;
const SET = parseSet(readFileSync(new URL('../src/puzzles.txt', import.meta.url), 'utf8'));

// ---------------------------------------------------------------- the subset script
test('the subset script filters, validates with the rules core, flags the daily puzzle and writes a set the app can read', async () => {
  const lines = [];
  for await (const l of readLines(SAMPLE)) lines.push(l);
  assert.equal(candidate(lines[0]), null, 'the header is skipped');
  const { text, stats, puzzles } = await build(lines, { count: 6, daily: 1 });
  const ids = puzzles.map((p) => p.id);
  assert.equal(stats.read, 16);
  assert.equal(stats.passed, 10); // equality, veryLong, unpopular, unsure rating and rarely played are filtered out
  for (const out of ['ELVnH', '001Fg', 'UNPOP', 'WIDE1', 'FEWPL']) assert.ok(!ids.includes(out), out);
  // Broken copies are caught by the rules core: an illegal move, a mate theme without a mate, the fifty-move rule mid-line.
  assert.deepEqual(stats.invalid, { illegal: 1, mate: 1, fifty: 1 });
  for (const bad of ['BADMV', 'NOMAT', 'FIFTY']) assert.ok(!ids.includes(bad), bad);
  assert.equal(puzzles.length, 6);
  const set = parseSet(text);
  assert.deepEqual(set.map((p) => p.id), [...ids].sort((a, b) => set.find((p) => p.id === a).rating - set.find((p) => p.id === b).rating || (a < b ? -1 : 1)));
  assert.deepEqual(set.filter((p) => p.daily).map((p) => [p.id, p.daily]), [['9OVqg', 1]]);
  const yy = set.find((p) => p.id === 'YYFFU');
  assert.deepEqual(yy.line, ['g8f8', 'e1g1']); // castling, as Lichess writes it
  assert.deepEqual(yy.themes.sort(), ['discoveredAttack', 'endgame', 'mate', 'mateIn1']); // only the themes the app uses
  assert.equal(yy.open, "King's Gambit"); // the opening family, with the apostrophe Lichess's tags leave out
  for (const p of set) assert.equal(validate(p), null, p.id);
  assert.match(text, /^#NeutroChess puzzles/);
});

test('the subset script reads Lichess\'s pzstd layout: a skippable frame with each frame\'s size, lines split across frames', async () => {
  const text = readFileSync(SAMPLE, 'utf8'), cut = 700; // mid-line
  const frame = (s) => { const z = zstdCompressSync(Buffer.from(s)), h = Buffer.alloc(12); h.writeUInt32LE(0x184d2a50, 0); h.writeUInt32LE(4, 4); h.writeUInt32LE(z.length, 8); return Buffer.concat([h, z]); };
  const dir = mkdtempSync(join(tmpdir(), 'nc-')), file = join(dir, 'sample.csv.zst');
  writeFileSync(file, Buffer.concat([frame(text.slice(0, cut)), frame(text.slice(cut))]));
  const got = [];
  for await (const l of readLines(file)) got.push(l);
  assert.deepEqual(got, text.trimEnd().split('\n'));
  const plain = join(dir, 'plain.csv.zst'); // plain zstd (no skippable frames) streams
  writeFileSync(plain, zstdCompressSync(Buffer.from(text)));
  const got2 = [];
  for await (const l of readLines(plain)) got2.push(l);
  assert.deepEqual(got2, got);
});

// ---------------------------------------------------------------- the shipped set
test('the shipped set: 3,067 sound puzzles, each legal under the app\'s rules core, the opponent\'s first move applied correctly', () => {
  assert.equal(SET.length, 3067);
  assert.equal(new Set(SET.map((p) => p.id)).size, SET.length, 'ids are unique');
  for (let i = 1; i < SET.length; i++) assert.ok(SET[i - 1].rating <= SET[i].rating, 'sorted by rating');
  let mates = 0, promotions = 0, castles = 0;
  for (const p of SET) {
    assert.equal(validate(p), null, p.id);
    // And independently of validate(): the first move is made by the side to move in the FEN (the opponent), so the
    // puzzle is presented with the other side (the solver) to move; then the whole line plays legally.
    const pos = new Position(p.fen), opponent = pos.side;
    const first = pos.moveFromUci(p.line[0]);
    assert.ok(first, `${p.id}: the first move is legal`);
    assert.equal(pos.board[moveFrom(first)] >> 3, opponent, `${p.id}: the first move is the opponent's`);
    pos.make(first);
    assert.equal(pos.side, opponent ^ 1);
    assert.equal(solverColour(p), pos.side === WHITE ? 'White' : 'Black');
    for (const u of p.line.slice(1)) { const m = pos.moveFromUci(u); assert.ok(m, `${p.id}: ${u}`); if (u.length === 5) promotions++; if (/^e[18][gc][18]$/.test(u) && (pos.board[moveFrom(m)] & 7) === 6) castles++; pos.make(m); }
    assert.ok(p.line.length >= 2 && p.line.length <= 6 && p.line.length % 2 === 0, `${p.id}: 1 to 3 moves to find`);
    assert.ok(p.rating >= 400 && p.rating < 3000);
    assert.ok(p.themes.length && p.themes.every((t) => THEMES.includes(t)));
    if (p.themes.includes('mate')) { mates++; assert.ok(pos.inCheck() && !pos.hasLegalMove(), `${p.id} ends in mate`); }
    else assert.ok(p.themes.includes('crushing') || p.themes.includes('advantage'), `${p.id} has a goal`);
  }
  assert.ok(mates > 1000 && promotions > 100 && castles > 0, `${mates} mates, ${promotions} promotions, ${castles} castles`);
  const daily = SET.filter((p) => p.daily).map((p) => p.daily).sort((a, b) => a - b);
  assert.deepEqual(daily, Array.from({ length: 365 }, (_, i) => i + 1), '365 puzzles of the day, in order');
  for (const k of Object.keys(PRACTICE)) assert.ok(SET.filter((p) => inTheme(p, k)).length >= 150, `enough ${k} puzzles to practise`);
});

test('Normal has at least twenty puzzles per theme within 150 for ratings 600 to 800', () => {
  for (const [theme, [, matches]] of Object.entries(PRACTICE)) {
    const pool = SET.filter(matches);
    for (let r = 600; r <= 800; r++) {
      assert.ok(pool.filter(p => Math.abs(p.rating - (r + DIFFICULTY.normal)) <= 150).length >= 20, `${theme} at ${r}`);
    }
  }
});

test('extending a short theme preserves every saved ID and daily choice and stops at twenty', async () => {
  const p = SET.find(p => inTheme(p, 'discovered') && p.rating >= 550 && p.rating <= 650 && !p.open);
  const old = SET.filter(q => q !== p);
  const row = [p.id, p.fen, p.line.join(' '), p.rating, 60, 99, 1000, p.themes.join(' '), '', ''].join(',');
  await assert.rejects(extend([], old), /only/);
  const { text } = await extend([row, row], old);
  assert.deepEqual(parseSet(text), SET);
  assert.equal((await extend([row], SET)).stats.added, 0);
});

// ---------------------------------------------------------------- the solving rule
const position = (fen, ...moves) => { const p = new Position(fen); for (const u of moves) p.make(p.moveFromUci(u)); return p; };
// The app's judge request (Stockfish, PUZZLE's budget per move), without its time cap so the scores don't depend on the machine.
PUZZLE.maxMs = 1e9;
const sf = nodeEngine();
let asked = 0;
const judge = async (p, moves) => (await sf.request({ game: `judge${++asked}`, fen: p.fen(), moves: [], opts: { judge: moves } })).scores;
// Two rooks against a king: after 1...Kh8 both Rb8# and Ra8# mate.
const TWO_MATES = { fen: '6k1/RR6/8/8/8/8/8/4K3 b - - 0 1', line: ['g8h8', 'b7b8'], themes: ['mate', 'mateIn1'] };
// Mate in 2: 1...Kg8 2.Rb8+ Kh7 3.Rh2#. 2.Ra8+ also mates in 2.
const MATE2 = { fen: '7k/8/5K2/8/8/8/R7/1R6 b - - 0 1', line: ['h8g8', 'b1b8', 'g8h7', 'a2h2'], themes: ['mate', 'mateIn2'] };
// A rook up, Black's queen drops to d5: 2.Rxd5 is the puzzle's move; 2.Qxd5 is as good (it even mates); 2.f3 is a blunder.
const HANGING = { fen: '6k1/5ppp/2q5/R7/8/8/5PPP/3Q2K1 b - - 0 1', line: ['c6d5', 'a5d5'], themes: ['crushing', 'hangingPiece'] };

test('the crafted puzzles are sound', () => {
  for (const p of [TWO_MATES, MATE2]) assert.equal(validate(p), null);
  assert.equal(validate(HANGING), null);
});

test('the rules core accepts the puzzle\'s move and any checkmate; everything else goes to the engine', () => {
  const p = position(TWO_MATES.fen, 'g8h8');
  assert.equal(firstLook(p, p.moveFromUci('b7b8'), TWO_MATES.line, 1), 'line');
  assert.equal(firstLook(p, p.moveFromUci('a7a8'), TWO_MATES.line, 1), 'mate'); // the other mate in one wins too
  assert.equal(firstLook(p, p.moveFromUci('b7b6'), TWO_MATES.line, 1), 'judge');
  assert.equal(p.fen(), position(TWO_MATES.fen, 'g8h8').fen(), 'the position is unchanged');
});

test('mate in N for the solver from the engine\'s score after their move', () => {
  assert.equal(mateAfter(MATE - 1), 1); // the move itself mates
  assert.equal(mateAfter(MATE - 2), 2); // mated on the solver's next move
  assert.equal(mateAfter(MATE - 4), 3);
  assert.equal(mateAfter(800), 0);
  assert.equal(mateAfter(-(MATE - 2)), 0);
});

// Try again after the game (DECISIONS §28): judge's scores, the mover's view, after the move played and the engine's.
test('Try again: a mistake stands only if the deeper scores still show it, and another move counts if it\'s as good', () => {
  assert.equal(confirmed(0, 900), true); // a queen let go
  assert.equal(confirmed(150, 250), false); // under the Mistake margin: the review's shallower verdict doesn't stand
  assert.equal(confirmed(900, MATE - 2), true); // mate in 2 let go, though still winning
  assert.equal(confirmed(MATE - 4, MATE - 2), false); // a slower mate is no mistake
  assert.equal(confirmed(1500, MATE - 8), false); // mate in 5 is no short mate: the win chances decide
  assert.equal(asGood(880, 900), true); // the other capture of the queen
  assert.equal(asGood(950, 900), true); // better than the engine's
  assert.equal(asGood(500, 900), false);
  assert.equal(asGood(MATE - 2, MATE - 2), true); // another mate in 2
  assert.equal(asGood(MATE - 1, MATE - 2), true); // a faster one
  assert.equal(asGood(MATE - 4, MATE - 2), false); // a slower one
  assert.equal(asGood(1500, MATE - 2), false); // no mate at all
  assert.equal(asGood(1500, MATE - 8), true); // against a long mate, crushing is as good
});

test('the engine, in a mate line: another first move that still mates in 2 is as good; one that mates later, or not at all, isn\'t', async () => {
  const p = position(MATE2.fen, 'h8g8');
  const [stored, alt, slow, quiet] = await judge(p, ['b1b8', 'a2a8', 'f6e5', 'b1b2']);
  assert.equal(mateAfter(stored), 2);
  assert.deepEqual(judgeAlternative({ alt, stored, mateLine: true, movesLeft: 2 }), { ok: true, kind: 'excellent' });
  assert.equal(mateAfter(slow), 4);
  assert.deepEqual(judgeAlternative({ alt: slow, stored, mateLine: true, movesLeft: 2 }), { ok: false, kind: 'miss' });
  assert.ok(mateAfter(quiet) > 2);
  assert.equal(judgeAlternative({ alt: quiet, stored, mateLine: true, movesLeft: 2 }).ok, false);
});

test('the engine, in a winning line: an equal or better move is accepted; a worse one gets its category', async () => {
  const p = position(HANGING.fen, 'c6d5');
  const [stored, queen, blunder] = await judge(p, ['a5d5', 'd1d5', 'f2f3']);
  assert.ok(stored > 900, `Rxd5 wins: ${stored}`);
  assert.deepEqual(judgeAlternative({ alt: queen, stored, mateLine: false, movesLeft: 1 }), { ok: true, kind: 'excellent' });
  assert.deepEqual(judgeAlternative({ alt: blunder, stored, mateLine: false, movesLeft: 1 }), { ok: false, kind: 'blunder' });
});

test('the rule\'s thresholds', () => {
  const j = (alt, stored) => judgeAlternative({ alt, stored, mateLine: false, movesLeft: 1 });
  assert.equal(j(900, 900).ok, true);
  assert.equal(j(1400, 900).ok, true);
  assert.equal(j(820, 900).ok, true, 'within 0.04 win chance');
  assert.deepEqual(j(700, 900), { ok: false, kind: 'inaccuracy' }); // a drop of 0.07
  assert.deepEqual(j(450, 900), { ok: false, kind: 'mistake' }); // 0.25
  assert.deepEqual(j(0, 900), { ok: false, kind: 'blunder' });
  // When the engine doesn't see the puzzle's move as clearly winning, it vouches for nothing else.
  assert.deepEqual(j(300, 200), { ok: false, kind: 'mistake' });
  assert.deepEqual(j(MATE - 4, -50), { ok: false, kind: 'mistake' });
  // A mate line: mate in no more than the moves left, else a missed chance (or a blunder if it throws the game).
  const m = (alt, left) => judgeAlternative({ alt, stored: MATE - 2, mateLine: true, movesLeft: left });
  assert.equal(m(MATE - 2, 2).ok, true);
  assert.equal(m(MATE - 4, 2).ok, false);
  assert.equal(m(MATE - 4, 3).ok, true);
  assert.equal(m(700, 2).kind, 'miss');
  assert.equal(m(-200, 2).kind, 'blunder');
});

// ---------------------------------------------------------------- words
test('goals, nudges and what a puzzle was about', () => {
  const p = (themes, fen = '8/8/8/8/8/8/8/K6k w - - 0 1', open = null) => ({ themes, fen, open });
  assert.equal(goalOf(p(['mate', 'mateIn2'])), 'Mate in 2');
  assert.equal(goalOf(p(['crushing', 'fork'])), 'Find the win');
  assert.equal(goalSpoken(p(['mate', 'mateIn1'])), 'Black to play: mate in 1.'); // White moved first
  assert.equal(goalSpoken(p(['advantage'], '8/8/8/8/8/8/8/K6k b - - 0 1')), 'White to play: find the win.');
  assert.equal(nudgeOf(p(['crushing', 'fork', 'pin'])), 'Look for a fork: one piece attacking two.');
  assert.equal(nudgeOf(p(['mate', 'mateIn2', 'backRankMate', 'fork'])), 'Look at the back rank.');
  assert.equal(nudgeOf(p(['mate', 'mateIn3'])), 'There\'s a forced mate. Look at checks first.');
  assert.equal(nudgeOf(p(['advantage'])), 'Look for checks, captures and threats.');
  assert.equal(aboutOf(p(['crushing', 'fork', 'endgame'], undefined, 'Italian Game')), 'Fork · Endgame · Italian Game');
  for (const q of SET) assert.ok(nudgeOf(q) && goalOf(q));
});

// ---------------------------------------------------------------- rating, streak, progress
test('Glicko: a solve raises the rating, a miss lowers it, half a win sits between, and the deviation shrinks', () => {
  const [w, rdw] = glicko(1200, 350, 1100, 1), [l] = glicko(1200, 350, 1100, 0), [h] = glicko(1200, 350, 1100, 0.5);
  assert.ok(w > 1200 && l < 1200 && h > l && h < w, `${w} ${h} ${l}`);
  assert.ok(rdw < 350);
  assert.ok(w - 1200 < 1200 - l, 'beating an easier puzzle is worth less than losing to it costs');
  const [big] = glicko(1200, 350, 1100, 1), [small] = glicko(1200, 80, 1100, 1);
  assert.ok(big - 1200 > (small - 1200) * 3, 'a new player moves fast; a settled one slowly');
  assert.ok(expected(1200, 1100) > 0.6 && expected(1200, 1100) < 0.68, 'Normal (-100) is about 64% to solve');
  assert.ok(expected(1200, 900) > 0.82 && expected(1200, 1300) < 0.38);
  let r = 1200, rd = 350;
  for (let i = 0; i < 400; i++) [r, rd] = glicko(r, rd, 1500, i % 2); // the deviation has a floor, so it keeps moving
  assert.equal(rd, 60);
});

test('progress is computed from first attempts only, in time order, so tabs merge and nothing can disagree', () => {
  const d = {};
  record(d, 'a', 1, 1100, 1000);
  record(d, 'b', 1, 1150, 2000);
  record(d, 'c', 0.5, 1200, 3000);
  record(d, 'd', 1, 1200, 4000);
  record(d, 'a', 0, 1100, 5000); // a retry: ignored
  let p = progress(d);
  assert.equal(p.played, 4);
  assert.equal(p.solved, 4);
  assert.equal(p.streak, 3, 'half a win keeps the streak but doesn\'t add to it');
  assert.equal(p.best, 3);
  assert.ok(p.rating > START);
  assert.ok(p.provisional);
  record(d, 'e', 0, 1300, 6000);
  p = progress(d);
  assert.equal(p.streak, 0);
  assert.equal(p.best, 3);
  // The order attempts were recorded in doesn't matter, only their times.
  const e = {};
  for (const id of ['e', 'c', 'a', 'd', 'b']) record(e, id, d.att[id][1], d.att[id][2], d.att[id][0]);
  assert.deepEqual(progress(e), progress(d));
  assert.deepEqual(progress({}), { rating: START, rd: 250, provisional: true, streak: 0, best: 0, solved: 0, played: 0, dailyDone: false, dailyRun: 0 });
});

test('the score for a finished puzzle', () => {
  assert.equal(scoreOf({ failed: false, help: 0 }), 1);
  assert.equal(scoreOf({ failed: false, help: 1 }), 0.5);
  assert.equal(scoreOf({ failed: false, help: 2 }), 0);
  assert.equal(scoreOf({ failed: false, help: 3 }), 0);
  assert.equal(scoreOf({ failed: true, help: 0 }), 0);
});

test('the puzzle of the day: the same all day, a different one tomorrow, days in a row', () => {
  const a = dailyPuzzle(SET, new Date(2026, 11, 1, 8)), b = dailyPuzzle(SET, new Date(2026, 11, 1, 23)), c = dailyPuzzle(SET, new Date(2026, 11, 2, 1));
  assert.equal(a.id, b.id);
  assert.notEqual(a.id, c.id);
  assert.ok(a.daily);
  assert.equal(dayNumber(new Date(2026, 0, 1)), 0);
  assert.equal(dailyPuzzle(SET, new Date(2027, 0, 1)).daily, (365 % 365) + 1, 'it goes round once a year');
  assert.ok(dailyPuzzle(SET, new Date(2025, 5, 1)), 'dates before 2026 work too');
  const d = record(record(record({}, 'x', 1, 1500, 1, '2026-11-29'), 'y', 0, 1500, 2, '2026-11-30'), 'z', 1, 1500, 3, '2026-12-01');
  assert.equal(progress(d, new Date(2026, 11, 1)).dailyRun, 3);
  assert.equal(progress(d, new Date(2026, 11, 1)).dailyDone, true);
  assert.equal(progress(d, new Date(2026, 11, 2)).dailyRun, 3, 'yesterday\'s run still counts until today is done');
  assert.equal(progress(d, new Date(2026, 11, 2)).dailyDone, false);
  assert.equal(progress(d, new Date(2026, 11, 3)).dailyRun, 0);
});

// ---------------------------------------------------------------- choosing
test('choosing the next puzzle: near the target, in the theme, unseen first, widening, and repeats only when exhausted', () => {
  const r0 = () => 0, r9 = () => 0.999;
  for (const [diff, off] of [['easier', -300], ['normal', -100], ['harder', 100]]) {
    for (const rand of [r0, r9]) assert.ok(Math.abs(pickPuzzle(SET, { rating: 1500, difficulty: diff, rand }).rating - (1500 + off)) <= 75, diff);
  }
  const forks = pickPuzzle(SET, { rating: 1500, theme: 'fork', rand: r9 });
  assert.ok(forks.themes.includes('fork'));
  assert.ok(pickPuzzle(SET, { rating: 1500, theme: 'opening' }).open);
  // Seen puzzles are skipped, and the window widens to find unseen ones.
  const near = SET.filter((p) => Math.abs(p.rating - 1400) <= 300);
  const seen = new Set(near.map((p) => p.id));
  const far = pickPuzzle(SET, { rating: 1500, seen: (id) => seen.has(id) });
  assert.ok(!seen.has(far.id) && Math.abs(far.rating - 1400) > 300);
  // Everything seen: repeats come back (unrated), still nearest the target; never the one just played.
  const all = pickPuzzle(SET, { rating: 1500, seen: () => true, rand: r0 });
  assert.ok(Math.abs(all.rating - 1400) <= 75);
  const only = [SET[0], SET[1]];
  assert.equal(pickPuzzle(only, { rating: 400, not: SET[0].id, rand: r0 }).id, SET[1].id);
  // The easiest and hardest players still get something.
  assert.ok(pickPuzzle(SET, { rating: 100 }).rating < 600);
  assert.ok(pickPuzzle(SET, { rating: 3500 }).rating > 2400);
});

// ---------------------------------------------------------------- saves
const fakeLS = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m }; };
const PUZ = { id: 'p-1', mode: 'puzzle', color: 'w', fen: MATE2.fen, moves: ['h8g8'], result: null, pz: { id: 'TEST1', line: MATE2.line, rating: 900, themes: MATE2.themes, help: 0, failed: false, done: null } };

test('the puzzle in progress has its own key and revision guard; the game key is never touched', () => {
  const ls = fakeLS(), a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.saveGame({ id: 'g1', opp: 'pip', moves: ['e2e4'] });
  const game = ls.getItem('neutrochess:v1:game');
  assert.ok(a.saveGame(PUZ, 'puzzle').ok);
  assert.equal(ls.getItem('neutrochess:v1:game'), game, 'the game in progress is untouched');
  const env = JSON.parse(ls.getItem('neutrochess:v1:puzzle'));
  assert.equal(env.schema, 1);
  assert.deepEqual(b.loadGame('puzzle').game, PUZ);
  // A stale tab can't overwrite a newer puzzle; it gets it back to adopt.
  b.adoptGame('puzzle'); a.adoptGame('puzzle');
  assert.ok(b.saveGame({ ...PUZ, moves: ['h8g8', 'b1b8'] }, 'puzzle').ok);
  const r = a.saveGame({ ...PUZ, id: 'p-2' }, 'puzzle');
  assert.equal(r.reason, 'conflict');
  assert.deepEqual(r.current.moves, ['h8g8', 'b1b8']);
  // The two keys keep separate revisions: saving one never makes the other look stale.
  const c = createStore(ls, 'C');
  c.adoptGame(); c.adoptGame('puzzle');
  assert.ok(c.saveGame({ id: 'g2', moves: [] }).ok);
  assert.ok(c.saveGame(PUZ, 'puzzle').ok);
  assert.ok(c.saveGame({ id: 'g2', moves: ['d2d4'] }).ok);
});

test('progress merges across tabs: two tabs\' attempts are both kept', () => {
  const ls = fakeLS(), a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.update('puzzles', (d) => record(d, 'x1', 1, 1200, 1));
  b.update('puzzles', (d) => record(d, 'x2', 0, 1300, 2, '2026-12-01'));
  a.update('puzzles', (d) => record(d, 'x3', 1, 1250, 3));
  const d = createStore(ls, 'C').load('puzzles');
  assert.deepEqual(Object.keys(d.att).sort(), ['x1', 'x2', 'x3']);
  assert.deepEqual(d.daily, { '2026-12-01': 0 });
  assert.equal(progress(d).played, 3);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:puzzles')).schema, 1);
  ls.setItem('neutrochess:v1:puzzles', JSON.stringify({ schema: SCHEMA + 1, rev: 1, data: { att: { future: 1 } } }));
  assert.deepEqual(a.load('puzzles'), {}, 'a newer schema is not read');
  assert.equal(a.update('puzzles', (x) => record(x, 'x4', 1, 1, 4)), false, 'or overwritten');
});

test('older code ignores puzzle data: it never reads the new keys, and keeps the new settings fields', () => {
  const ls = fakeLS(), s = createStore(ls, 'NEW');
  s.saveGame({ id: 'g1', opp: 'pip', color: 'w', moves: ['e2e4'] });
  s.saveGame(PUZ, 'puzzle');
  s.update('puzzles', (d) => record(d, 'x1', 1, 1200, 1));
  s.saveSettings({ sound: true, mode: 'puzzle', pdiff: 'harder', ptheme: 'fork' });
  const keys = [...ls.map.keys()].sort();
  const old = createOldStore(ls, 'OLD'); // store.js as it shipped before pass-and-play
  assert.deepEqual(old.loadGame().game, { id: 'g1', opp: 'pip', color: 'w', moves: ['e2e4'] }, 'the game in progress still loads');
  const settings = old.loadSettings();
  assert.equal(settings.mode, 'puzzle');
  assert.ok(old.saveSettings({ ...settings, sound: false })); // older code writes the whole object back
  assert.deepEqual(s.loadSettings(), { sound: false, mode: 'puzzle', pdiff: 'harder', ptheme: 'fork' });
  assert.ok(old.saveGame({ id: 'g1', opp: 'pip', color: 'w', moves: ['e2e4', 'e7e5'] }).ok);
  assert.deepEqual(createStore(ls, 'NEW2').loadGame('puzzle').game, PUZ, 'the puzzle in progress survives');
  assert.equal(progress(s.load('puzzles')).played, 1, 'and so does progress');
  assert.deepEqual([...ls.map.keys()].sort(), keys, 'no keys added or removed');
  // The store from the pass-and-play release (current code before puzzles) reads only fixed keys too: 'game' with no key
  // argument is the game, exactly as before.
  assert.deepEqual(createStore(ls, 'X').loadGame().game.moves, ['e2e4', 'e7e5']);
});
