// How much of what NeutroChess's own opponents play against each opening course the course prepares you for (DECISIONS §36).
//   node tools/course-coverage.mjs            the repertoire (exact) and 30 played games per opponent per course
//   GAMES=0 node tools/course-coverage.mjs    the repertoire only (no engine, a second)
//
// Each colour is measured on its own, from the lines that teach it. You play the course's move wherever one of them has one
// (transpositions included), and where they have two plans each is played equally; the opponent plays as in the app.
// A game is "covered" when it reaches the end of a course line, and "leaves" at the first opponent move after which the
// course has no move for you. "Moves prepared" counts your moves the course had before then. Only games whose first
// opponent move is one the course answers count (1…e5 for the Italian, 1.e4 for the Caro-Kann): the rest are other
// openings, which no course of this one's can cover.
//   Repertoire: the opponents' weighted book replies (repertoire.js), exactly, without the per-game preparation cut-off.
//     Where the book runs out while still on a course line, the game counts as covered (the book has nothing else).
//   Played: GAMES games per opponent (the eight and Story's two rungs) through the engine, book and Stockfish alike.
import { Position, START_FEN } from '../src/chess.js';
import { COURSES, readLine, lineSide } from '../src/course.js';
import { openingMove } from '../src/repertoire.js';
import { OPPONENTS, STORY_CAST } from '../src/opponents.js';
import { seedRandom } from '../src/engine.js';
import { nodeEngine } from './sf-node.mjs';

const GAMES = +(process.env.GAMES ?? 30), ONLY = process.env.COURSE, TOP = +(process.env.TOP || 14);
const CAST = [...OPPONENTS, ...STORY_CAST];
const key = (p) => p.fen().split(' ').slice(0, 4).join(' ');

// A course as positions for one colour: your moves in each position on that colour's lines, and where those lines end.
function mapOf(c, side) {
  const mine = new Map(), end = new Set();
  for (const l of c.lines.filter((x) => lineSide(c, x) === side)) {
    const r = readLine(c, l), p = new Position(r.fen);
    for (const u of r.uci) { if ('wb'[p.side] === side) mine.set(key(p), (mine.get(key(p)) ?? new Set()).add(u)); p.make(p.moveFromUci(u)); }
    end.add(key(p));
  }
  return { side, mine, end };
}
// The course's answers here: its moves, 'end' (a line is over), or null (the course has nothing).
const answer = (m, p) => (m.mine.has(key(p)) ? [...m.mine.get(key(p))] : m.end.has(key(p)) ? 'end' : null);

// The book's replies after `moves` with their chances for one opponent, from openingMove itself (1,000 even draws), or
// null where its book ends. openingMove's per-game cut-off hashes the game's name: DEEP's hash is 59 mod 60, so every
// opponent gets its deepest preparation (Pip 2 full moves, Neutro 16).
const DEEP = 'deep179';
function bookReplies(moves, level) {
  const n = new Map();
  for (let i = 0; i < 1000; i++) { const m = openingMove(DEEP, moves, level, () => (i + 0.5) / 1000); n.set(m, (n.get(m) || 0) + 1); }
  return n.has(null) ? null : [...n].map(([m, k]) => [m, k / 1000]);
}

// Exact walk of the book: { covered, out: Map(SAN text → share) } for one opponent, given the first reply is in scope.
function walkBook(m, level) {
  const out = new Map();
  let covered = 0, scope = 0;
  const go = (p, moves, pr, first) => {
    if ('wb'[p.side] === m.side) { // your move
      const a = answer(m, p);
      if (a === 'end' || a === null) { covered += pr; return; } // a === null can't happen: an opponent move led here
      for (const u of a) {
        p.make(p.moveFromUci(u));
        if (m.end.has(key(p))) covered += pr / a.length; else go(p, [...moves, u], pr / a.length, first); // a line can end on your move
        p.unmake();
      }
      return;
    }
    const replies = bookReplies(moves, level);
    if (!replies) { covered += pr; return; } // the book ends on a course line
    for (const [u, q] of replies) {
      const mv = p.moveFromUci(u), san = p.san(mv);
      p.make(mv);
      const inside = answer(m, p) !== null;
      if (first && inside) scope += pr * q;
      if (inside) go(p, [...moves, u], pr * q, false);
      else if (!first) { const t = sanPath(moves, u); out.set(t, (out.get(t) || 0) + pr * q); }
      p.unmake();
    }
  };
  go(new Position(), [], 1, true);
  for (const [t, v] of out) out.set(t, v / scope);
  return { covered: covered / scope, out };
}
function sanPath(moves, u) {
  const p = new Position(), s = [];
  for (const x of [...moves, u]) { const mv = p.moveFromUci(x); s.push(p.san(mv)); p.make(mv); }
  return s.map((x, i) => (i % 2 ? x : `${i / 2 + 1}.${x}`)).join(' ');
}

const engine = GAMES ? nodeEngine() : null;
async function play(c, m, o, n) {
  const game = `cov-${c.id}-${m.side}-${o.id}-${n}`, moves = [], p = new Position();
  let mine = 0, plan = n; // your moves the course had for you; which plan to take at a choice
  seedRandom(1 + n * 7919 + CAST.indexOf(o) * 104729 + COURSES.indexOf(c) * 15485863);
  for (let first = true; ; ) {
    if ('wb'[p.side] === m.side) {
      const all = answer(m, p);
      if (all === 'end') return { covered: true, mine };
      const a = all[plan % all.length];
      if (all.length > 1) plan = Math.floor(plan / all.length);
      moves.push(a); p.make(p.moveFromUci(a)); mine++;
      if (m.end.has(key(p))) return { covered: true, mine };
      continue;
    }
    const r = await engine.request({ game, fen: START_FEN, moves: [...moves], opts: { level: o.level, style: o.style } });
    const t = sanPath(moves, r.move);
    moves.push(r.move); p.make(p.moveFromUci(r.move));
    if (answer(m, p) === null) return first ? { scope: false } : { out: t, book: !!r.book, mine };
    first = false;
  }
}

const pct = (x) => `${(100 * x).toFixed(0)}%`;
for (const c of COURSES.filter((x) => x.kind === 'opening' && (!ONLY || x.id === ONLY))) for (const side of ['w', 'b']) {
  const m = mapOf(c, side);
  // The repertoire: every opponent weighs the same.
  let cov = 0; const out = new Map();
  for (const o of CAST) { const w = walkBook(m, o.level); cov += w.covered / CAST.length; for (const [t, v] of w.out) out.set(t, (out.get(t) || 0) + v / CAST.length); }
  console.log(`\n${c.name}, as ${side === 'w' ? 'White' : 'Black'} (${c.lines.filter((l) => lineSide(c, l) === side).length} lines)\n  repertoire: ${pct(cov)} covered`);
  for (const [t, v] of [...out].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`    ${pct(v).padStart(4)}  ${t}`);
  if (!GAMES) continue;
  let inScope = 0, covered = 0, mine = 0; const left = new Map();
  for (const o of CAST) for (let n = 0; n < GAMES; n++) {
    const r = await play(c, m, o, n);
    if (r.scope === false) continue;
    inScope++; mine += r.mine;
    if (r.covered) covered++;
    else { const e = left.get(r.out) || { n: 0, book: 0, who: new Set() }; e.n++; e.book += r.book; e.who.add(o.name); left.set(r.out, e); }
  }
  console.log(`  played: ${pct(covered / inScope)} covered, ${(mine / inScope).toFixed(1)} of your moves prepared on average (${covered} of ${inScope} games in scope, ${CAST.length * GAMES} played)`);
  for (const [t, e] of [...left].sort((a, b) => b[1].n - a[1].n).slice(0, TOP)) console.log(`    ${String(e.n).padStart(4)}  ${t}${e.book ? ` (book ${e.book})` : ''}  [${[...e.who].join(', ')}]`);
}
process.exit(0);
