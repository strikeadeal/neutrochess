// Dev-only level calibration (not shipped, not run in CI). DECISIONS §12, §24, §33.
// A player is an engine and a level: new:3 is this build's level 3 (Stockfish, src/engine.js), old:3 the house engine's
// level 3 as it was before §33 (read from git at OLD_REV), and a level can be a Story rung (new:captain, old:champion).
//   node tools/calibrate.mjs pair <a> <b> <games>          a against b, colours alternating, 12 openings
//   node tools/calibrate.mjs ladder <games> [from] [to]    new:(i+1) against new:i (OLD=1: the old engine's)
//   node tools/calibrate.mjs tactics <a> [trials]          how often a plays a mate in one / takes a free queen
//   node tools/calibrate.mjs labels                        review categories on the fixed games, old and new
// SEED (default 7) seeds both engines' randomness; FROM=11 finishes a stopped match from game 11; TUNE='{"4":{"temp":110}}'
// tries other settings for the new levels.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Position, START_FEN } from '../src/chess.js';
import { seedRandom, inBook, levelOf, ANALYSE, PUZZLE } from '../src/engine.js';
import { classify, moveInfo, accuracy, winChance, MATE } from '../src/review.js';
import { parseSet, judgeAlternative, mateAfter, SEES } from '../src/puzzle.js';
import { nodeEngine } from './sf-node.mjs';

const OLD_REV = process.env.OLD_REV || '101ea79'; // the last commit with the house engine
const OPENINGS = [
  'e4 e5', 'd4 d5', 'e4 c5', 'e4 e6', 'e4 c6', 'd4 Nf6 c4 e6', 'c4 e5', 'Nf3 d5',
  'e4 e5 Nf3 Nc6', 'd4 Nf6 c4 g6', 'e4 d5', 'd4 d5 c4 c6',
];
const SEED = Number(process.env.SEED || 7);
seedRandom(SEED);
for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || '{}'))) Object.assign(levelOf(/^\d+$/.test(k) ? +k : k), v);

// The house engine, from git: its engine, rules core and book, in a scratch folder of their own.
let old = null;
async function oldEngine() {
  if (old) return old;
  const dir = mkdtempSync(join(tmpdir(), 'house-'));
  for (const f of ['engine.js', 'chess.js', 'book.js']) writeFileSync(join(dir, f), execFileSync('git', ['show', `${OLD_REV}:src/${f}`]));
  const [e, c] = await Promise.all([import(join(dir, 'engine.js')), import(join(dir, 'chess.js'))]);
  e.seedRandom(SEED + 1);
  return (old = { ...e, Position: c.Position });
}
const lv = (x) => (/^\d+$/.test(x) ? +x : x);

// A player: async (startFen, moves, gameId) => uci.
async function player(spec) {
  const [kind, level] = spec.split(':');
  if (kind === 'new' || kind === 'baseline') {
    // BASELINE is a clean worktree of the Stockfish release being compared.
    const base = process.env.BASELINE;
    if (kind === 'baseline') {
      const prior = await import(join(base, 'src/engine.js'));
      prior.seedRandom(SEED + 1);
      prior.levelOf(8).maxMs = 1e9;
    }
    levelOf(8).maxMs = 1e9;
    const e = kind === 'new' ? nodeEngine() : (await import(join(base, 'tools/sf-node.mjs'))).nodeEngine();
    return async (fen, moves, game) => (await e.request({ game, fen, moves, opts: { level: lv(level) } })).move;
  }
  const O = await oldEngine();
  let last = null;
  return async (fen, moves, game) => {
    if (game !== last) { O.clearMemory(); last = game; }
    const p = new O.Position(fen);
    for (const u of moves) p.make(p.moveFromUci(u));
    return p.uci(O.think(p, O.levelOf(lv(level))).move);
  };
}

function openingPosition(line) {
  const pos = new Position(START_FEN), moves = [];
  for (const san of line.split(' ')) { const m = pos.moveFromSan(san); moves.push(pos.uci(m)); pos.make(m); }
  return { pos, moves };
}

// Bot-vs-bot only: a drawn-out game where one side is a rook or more up counts as that side's win,
// so weak levels that can't convert don't hide strength gaps. (Humans still have to mate them.)
function material(pos) {
  const v = [0, 1, 3, 3, 5, 9, 0];
  let s = 0;
  for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } const p = pos.board[sq]; if (p) s += (p >> 3 ? -1 : 1) * v[p & 7]; }
  return s;
}

let gameNo = 0;
async function playGame(white, black, line) {
  const { pos, moves } = openingPosition(line), id = `g${++gameNo}`;
  for (let ply = 0; ply < 300; ply++) {
    const st = pos.status();
    if (st && st.reason !== 'fifty' && st.reason !== 'threefold') return { result: st.result, reason: st.reason, moves };
    if (st) {
      const m = material(pos);
      if (Math.abs(m) >= 5) return { result: m > 0 ? '1-0' : '0-1', reason: st.reason + '+adj', moves };
      return { result: st.result, reason: st.reason, moves };
    }
    const uci = await (pos.side === 0 ? white : black)(START_FEN, moves, id);
    const m = pos.moveFromUci(uci);
    if (!m) throw new Error(`illegal ${uci} in ${pos.fen()}`);
    pos.make(m); moves.push(uci);
  }
  const m = material(pos);
  return { result: Math.abs(m) >= 5 ? (m > 0 ? '1-0' : '0-1') : '1/2-1/2', reason: 'maxlen+adj', moves };
}

const pts = (res, asWhite) => (res === '1/2-1/2' ? 0.5 : (res === '1-0') === asWhite ? 1 : 0);
const elo = (score) => (score <= 0 ? -999 : score >= 1 ? 999 : Math.round(-400 * Math.log10(1 / score - 1)));

async function match(nameA, nameB, games) {
  const a = await player(nameA), b = await player(nameB);
  let score = 0, w = 0, d = 0, l = 0;
  const from = +(process.env.FROM || 1) - 1;
  for (let g = from; g < games; g++) {
    const line = OPENINGS[Math.floor(g / 2) % OPENINGS.length], aWhite = g % 2 === 0;
    const r = await playGame(aWhite ? a : b, aWhite ? b : a, line);
    const p = pts(r.result, aWhite);
    score += p; if (p === 1) w++; else if (p === 0.5) d++; else l++;
    process.stdout.write(`  g${g + 1} ${line.padEnd(14)} ${aWhite ? nameA : nameB} (W) ${r.result} ${r.reason} ${r.moves.length} plies\n`);
  }
  console.log(`${nameA} vs ${nameB}: +${w} =${d} -${l}  score ${(100 * score / (games - from)).toFixed(0)}%  (≈ ${elo(score / (games - from))} Elo diff)`);
}

// Fixed positions from the shipped puzzles: the solver to move with a mate in one, or with the opponent's queen to
// take (a puzzle whose first move takes a queen).
function tacticPositions() {
  const set = parseSet(readFileSync(new URL('../src/puzzles.txt', import.meta.url), 'utf8')), out = { mate: [], queen: [] };
  for (const p of set) {
    const pos = new Position(p.fen);
    pos.make(pos.moveFromUci(p.line[0]));
    const m = pos.moveFromUci(p.line[1]);
    if (p.themes.includes('mateIn1') && out.mate.length < 25) out.mate.push({ fen: pos.fen(), ok: (u) => { const q = new Position(pos.fen()); q.make(q.moveFromUci(u)); return q.inCheck() && !q.hasLegalMove(); } });
    else if ((pos.board[(m >> 7) & 127] & 7) === 5 && out.queen.length < 25) out.queen.push({ fen: pos.fen(), ok: (u) => u === p.line[1] });
  }
  return out;
}

const REVIEW_GAMES = { // DECISIONS §18-19's games (REVIEW.md), plus two bot games kept fixed here
  'G1a': ['1. e4 c5 2. Qh5 b6 3. Bc4 Bb7 4. Qxf7#', 'mate'],
  'Légal': ['1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#', 'mate'],
  'G2': ['1. Nc3 d5 2. e3 Nf6 3. Be2 e5 4. Nf3 Nc6 5. Bb5 Bd6 6. d4 e4 7. Bxc6+ bxc6 8. Ne5 Bxe5 9. dxe5 Ng4 10. Qd4 Qh4 11. g3 Qh3 12. Qc5 Bd7 13. Qa5 Qg2 14. Rf1 Nxe5 15. Qxc7 Nf3+ 16. Ke2 Ng1+ 17. Ke1 Qxh2 18. Qe5+ Be6 19. Nxe4 dxe4 20. c4 Nf3+ 21. Ke2 Nxe5 22. Rb1 Bg4+ 23. Ke1 O-O-O 24. Bd2 Nf3+ 25. Kd1 Nxd2+ 26. Ke1 Nf3+ 27. Ke2 Nd4+ 28. Ke1 Nc2#', 'mate'],
  'G3': ['1. e4 Nc6 2. Nf3 e6 3. d4 Nf6 4. Nc3 Bb4 5. Bd3 d5 6. e5 Bxc3+ 7. bxc3 Ne4 8. Bxe4 dxe4 9. Ng5 Qd5 10. Qh5 g6 11. Qh4 Qd8 12. Qxe4 Qd5 13. Qf3 Qxf3 14. Nxf3 a5 15. Ba3 b6 16. O-O h5 17. Nd2 a4 18. Ne4 Ba6 19. Nf6+ Kd8 20. Rfd1 Kc8 21. d5 Nxe5 22. dxe6 fxe6 23. Re1 Nc4 24. Bb4 c5 25. Rxe6 cxb4 26. cxb4 Rd8 27. Ne4 Bb7 28. Nc3 g5 29. Rh6 h4 30. Rh5 Rg8 31. Rd1 Kc7 32. Rd4 Na3 33. Rd2 Rad8 34. Re2 Rd7 35. f3 Rgg7 36. Ne4 Bxe4 37. fxe4 Rd1+ 38. Kf2 Rf7+ 39. Ke3 Nc4#', 'mate'],
};

// Every move of a game categorised as the app does (§19), with positions scored by `score(fen, moves)`.
async function labels(sans, end, score) {
  const p = new Position(START_FEN), g = { evals: [], best: [], second: [], book: [], moves: [], info: [] };
  for (const s of sans) { const m = p.moveFromSan(s); g.info.push(moveInfo(p, m)); g.moves.push(p.uci(m)); p.make(m); }
  const q = new Position(START_FEN);
  for (let i = 0; i <= g.moves.length; i++) {
    g.book.push(await inBook(q));
    if (i === g.moves.length && end) { g.evals.push(end === 'mate' ? -MATE : 0); break; }
    const r = await score(START_FEN, g.moves.slice(0, i));
    g.evals.push(r.score); g.best.push(r.move); g.second.push(r.second ?? null);
    if (i < g.moves.length) q.make(q.moveFromUci(g.moves[i]));
  }
  return { kinds: sans.map((_, k) => classify(g, k + 1)), acc: accuracy(g.evals, true), best: g.best };
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'pair') await match(args[0], args[1], +args[2] || 16);
else if (mode === 'ladder') {
  const games = +args[0] || 12, from = +args[1] || 1, to = +args[2] || from, e = process.env.OLD ? 'old' : 'new';
  for (let i = from; i <= to; i++) await match(`${e}:${i + 1}`, `${e}:${i}`, games);
} else if (mode === 'tactics') {
  const play = await player(args[0]), trials = +args[1] || 8, T = tacticPositions();
  for (const kind of ['mate', 'queen']) {
    let hit = 0, n = 0;
    for (const t of T[kind]) for (let i = 0; i < trials; i++, n++) if (t.ok(await play(t.fen, [], `${kind}${n}`))) hit++;
    console.log(`${args[0]} ${kind === 'mate' ? 'plays a mate in one' : 'takes a free queen'}: ${(100 * hit / n).toFixed(0)}% (${hit}/${n}, ${T[kind].length} positions)`);
  }
} else if (mode === 'labels') {
  const base = process.env.BASELINE, O = base ? null : await oldEngine(), e = nodeEngine();
  ANALYSE.maxMs = 1e9;
  let oldScore;
  if (base) {
    const prior = await import(join(base, 'src/engine.js'));
    prior.ANALYSE.maxMs = 1e9;
    const previous = (await import(join(base,'tools/sf-node.mjs'))).nodeEngine();
    oldScore = (fen,moves) => previous.request({game:'labels',fen,moves,opts:{analyse:true}});
  } else {
    O.ANALYSE.maxMs = 1e9;
    oldScore = async (fen, moves) => { const p = new O.Position(fen); for (const u of moves) p.make(p.moveFromUci(u)); const r = O.think(p, O.ANALYSE); return { score: r.score, move: r.move ? p.uci(r.move) : null, second: r.second }; };
  }
  const newScore = (fen, moves) => e.request({ game: 'labels', fen, moves, opts: { analyse: true } });
  // The referee: the same Stockfish at 40x the review's budget (REF nodes), with no time cap.
  const REF = +process.env.REF || 2000000, budget = { ...ANALYSE };
  const refScore = async (fen, moves) => { Object.assign(ANALYSE, { nodes: REF, maxMs: 1e9 }); try { return await e.request({ game: 'ref', fen, moves, opts: { analyse: true } }); } finally { Object.assign(ANALYSE, budget); } };
  let same = 0, all = 0, oldRight = 0, newRight = 0;
  for (const [name, [pgn, end]] of Object.entries(REVIEW_GAMES)) {
    const sans = pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/);
    O?.clearMemory();
    const a = await labels(sans, end, oldScore), b = await labels(sans, end, newScore), r = await labels(sans, end, refScore);
    console.log(`\n${name}: accuracy old ${a.acc.map((x) => x?.toFixed(1)).join('/')}, new ${b.acc.map((x) => x?.toFixed(1)).join('/')}, referee ${r.acc.map((x) => x?.toFixed(1)).join('/')}`);
    sans.forEach((s, k) => {
      const x = a.kinds[k], y = b.kinds[k], z = r.kinds[k], txt = (c) => c.kind + (c.detail ? ` (${c.detail})` : '');
      all++; if (x.kind === y.kind) { same++; return; }
      if (z.kind === x.kind) oldRight++; if (z.kind === y.kind) newRight++;
      console.log(`  ${(k >> 1) + 1}${k & 1 ? '...' : '.'}${s}: ${txt(x)} [best ${a.best[k]}] -> ${txt(y)} [best ${b.best[k]}]; referee ${txt(z)} [best ${r.best[k]}]`);
    });
  }
  console.log(`\n${same} of ${all} moves keep their category. Of the ${all - same} that change, the referee agrees with the old label on ${oldRight} and the new on ${newRight}.`);
} else if (mode === 'puzzles') {
  // §22's measurement of the puzzle rule, as the app judges: every solver move of every 10th shipped puzzle, and for
  // each the three most plausible other moves (checks, then captures), each judged beside the puzzle's move.
  PUZZLE.maxMs = 1e9; // nodes decide, as on a fast phone; the time each took is reported
  const e = nodeEngine(), set = parseSet(readFileSync(new URL('../src/puzzles.txt', import.meta.url), 'utf8')).filter((_, i) => i % 10 === 0);
  const n = { steps: 0, alts: 0, accepted: 0, acceptedNoSees: 0, mates: 0, matesFound: 0, wins: 0, sees: 0, lastWins: 0, lastSees: 0 }, ms = [], took = [];
  for (const P of set) {
    const pos = new Position(P.fen), mateLine = P.themes.includes('mate');
    for (let i = 0; i < P.line.length; i++) {
      if (i % 2 === 1) {
        const stored = P.line[i], movesLeft = (P.line.length - i + 1) >> 1;
        const others = pos.legalMoves().filter((m) => pos.uci(m) !== stored).map((m) => {
          pos.make(m); const check = pos.inCheck(), mate = check && !pos.hasLegalMove(); pos.unmake();
          return { u: pos.uci(m), check, mate, take: pos.board[(m >> 7) & 127] ? 1 : 0 };
        }).filter((x) => !x.mate).sort((a, b) => b.check - a.check || b.take - a.take).slice(0, 3);
        n.steps++;
        for (const o of others) {
          const r = await e.request({ game: `pz${n.alts}`, fen: P.fen, moves: P.line.slice(0, i), opts: { judge: [o.u, stored] } });
          const [alt, st] = r.scores; ms.push(r.ms); n.alts++;
          const v = judgeAlternative({ alt, stored: st, mateLine, movesLeft });
          if (v.ok) { n.accepted++; took.push(`${P.id} ply ${i}: ${o.u} (${alt}) for ${stored} (${st})`); }
          if (!mateLine && !v.ok && winChance(st) < SEES && winChance(st) - winChance(alt) < 0.04) n.acceptedNoSees++;
          if (o === others[0]) {
            if (mateLine) { n.mates++; if (mateAfter(st) && mateAfter(st) <= movesLeft) n.matesFound++; }
            else { n.wins++; if (winChance(st) >= SEES) n.sees++; if (movesLeft === 1) { n.lastWins++; if (winChance(st) >= SEES) n.lastSees++; } }
          }
        }
      }
      pos.make(pos.moveFromUci(P.line[i]));
    }
  }
  ms.sort((a, b) => a - b);
  console.log(JSON.stringify({ puzzles: set.length, ...n, msMedian: ms[ms.length >> 1], ms95: ms[Math.floor(ms.length * 0.95)], msMax: ms.at(-1) }), '\n' + took.join('\n'));
} else console.log('usage: pair <a> <b> <games> | ladder <games> [from] [to] | tactics <a> [trials] | labels | puzzles');
process.exit(0);
