// Dev-only level calibration (not shipped, not run in CI). DECISIONS §12, §24, §33.
// A player is an engine and a level: new:3 is this build's level 3 (Stockfish, src/engine.js), old:3 the house engine's
// level 3 as it was before §33 (read from git at OLD_REV), cur:3 Stockfish's level 3 as it was before §39 (CUR_REV),
// and a level can be a Story rung (new:captain, old:champion) or one of the three added later (new:5a, Femi; 5b, Margit; 5c, Joon).
// new: and cur: levels play with their character's style, as the app does (DECISIONS.md#added; before it, pair and ladder had none).
//   node tools/calibrate.mjs pair <a> <b> <games>          a against b, colours alternating, 12 openings
//   node tools/calibrate.mjs ladder <games> [from] [to]    new:(i+1) against new:i (OLD=1: the old engine's)
//   node tools/calibrate.mjs tactics <a> [trials]          how often a plays a mate in one / takes a free queen
//   node tools/calibrate.mjs labels                        review categories on the fixed games, old and new
//   node tools/calibrate.mjs budget <nodes> <nodes>...     the same games (and LONG) reviewed at each ANALYSE budget, the
//                                                          first as the baseline, each against a REF-node referee
//   node tools/calibrate.mjs blunders <level> <opp> <games> a level's games against opp (a level, or sf:<nodes> for the
//                                                          referee engine), each move it loses material on judged (§39)
//   node tools/calibrate.mjs humans <pgn> <lo> <hi> <games> the same judge on Lichess rapid games rated lo-hi (§39)
//   node tools/calibrate.mjs report <file.jsonl>...        the tables of §39 from those runs' output
// SEED (default 7) seeds both engines' randomness; FROM=11 finishes a stopped match from game 11; JUDGE=0 plays blunder
// runs without judging them (for patterns, which judges only what it finds); TUNE='{"4":{"temp":110}}'
// tries other settings for the new levels.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Position, START_FEN, QUEEN, KNIGHT, BISHOP, PAWN, moveFrom, moveTo, movePromo } from '../src/chess.js';
import { seedRandom, inBook, levelOf, ANALYSE, PUZZLE, pressure } from '../src/engine.js';
import { OPPONENTS, STORY_CAST } from '../src/opponents.js';
import { classify, moveInfo, accuracy, winChance, MATE } from '../src/review.js';
import { parseSet, judgeAlternative, mateAfter, SEES, confirmed } from '../src/puzzle.js';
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
// The Stockfish levels as they were before §39, from git: engine.js and what it imports, in a scratch folder.
const CUR_REV = process.env.CUR_REV || 'c0c7023';
let cur = null;
async function curEngine() {
  if (cur) return cur;
  const dir = mkdtempSync(join(tmpdir(), 'cur-'));
  for (const f of ['engine.js', 'chess.js', 'book.js', 'repertoire.js', 'repertoire-data.js']) writeFileSync(join(dir, f), execFileSync('git', ['show', `${CUR_REV}:src/${f}`]));
  cur = await import(join(dir, 'engine.js'));
  cur.seedRandom(SEED + 2);
  return cur;
}
const lv = (x) => (/^\d+$/.test(x) ? +x : x);

// A player: async (startFen, moves, gameId) => uci.
async function player(spec) {
  const [kind, level] = spec.split(':');
  if (kind === 'new' || kind === 'cur') {
    const e = kind === 'new' ? nodeEngine() : nodeEngine((await curEngine()).Engine);
    const style = [...OPPONENTS, ...STORY_CAST].find((o) => String(o.level) === level)?.style;
    return async (fen, moves, game) => (await e.request({ game, fen, moves, opts: { level: lv(level), style } })).move;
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
// A player may answer a move (uci) or { move, ...what it knows about it }; the latter is kept in meta, ply by ply.
// stop: end the game once one side has been this much material up for 4 plies, or at 160 plies (the blunder runs).
async function playGame(white, black, line, stop = Infinity) {
  const { pos, moves } = openingPosition(line), id = `g${++gameNo}`, meta = moves.map(() => null);
  for (let ply = 0, up = 0; ply < (stop < Infinity ? 160 : 300); ply++) {
    if ((up = Math.abs(material(pos)) >= stop ? up + 1 : 0) >= 4) return { result: material(pos) > 0 ? '1-0' : '0-1', reason: 'adj', moves, meta };
    const st = pos.status();
    if (st && st.reason !== 'fifty' && st.reason !== 'threefold') return { result: st.result, reason: st.reason, moves, meta };
    if (st) {
      const m = material(pos);
      if (Math.abs(m) >= 5) return { result: m > 0 ? '1-0' : '0-1', reason: st.reason + '+adj', moves, meta };
      return { result: st.result, reason: st.reason, moves, meta };
    }
    const r = await (pos.side === 0 ? white : black)(START_FEN, moves, id), uci = r.move ?? r;
    const m = pos.moveFromUci(uci);
    if (!m) throw new Error(`illegal ${uci} in ${pos.fen()}`);
    pos.make(m); moves.push(uci); meta.push(r.move ? { ...r, move: undefined } : null);
  }
  const m = material(pos);
  return { result: Math.abs(m) >= 5 ? (m > 0 ? '1-0' : '0-1') : '1/2-1/2', reason: 'maxlen+adj', moves, meta };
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
  const n = games - from, s = score / n, se = Math.sqrt((w * (1 - s) ** 2 + d * (0.5 - s) ** 2 + l * s ** 2) / n) / Math.sqrt(n); // per-game variance
  console.log(`${nameA} vs ${nameB}: +${w} =${d} -${l}  score ${(100 * s).toFixed(0)}% ±${(196 * se).toFixed(0)} (95%)  (≈ ${elo(s)} Elo diff, ${elo(s - 1.96 * se)} to ${elo(s + 1.96 * se)})`);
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
// An 80-move game (tools/review-budget.mjs's LONG): two Story captains, self-play, seed 4. Ends unfinished.
const LONG = 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5 exd5 Nxd5 Qb3 Nce7 O-O a5 Rfe1 O-O a4 Nb6 Bd3 Ned5 h3 Nb4 Be4 Qf6 Rac1 Qd6 Ng5 g6 Bb1 Qf4 Nge4 Be6 Qd1 Rad8 g3 Qf5 Nf3 N6d5 Neg5 Qf6 Qd2 Rfe8 Rc5 Bf5 Rxe8+ Rxe8 Ba2 c6 Bxd5 cxd5 g4 Bb1 Rc7 Re7 Rc1 Be4 Nxe4 Qxf3 Ng5 Qf6 Rc3 Kg7 b3 h6 Nf3 Re4 Ne5 Nc6 Nxc6 bxc6 Rd3 h5 gxh5 Qf4 Qxf4 Rxf4 Kf1 g5 Kg2 Kh6 Rd2 Re4 Rd1 f5 Rc1 f4 Rxc6+ Kxh5 Rc5 Rxd4 Rb5 Kh4 Rb6 f3+ Kxf3 Kh5 Rb8 Rd3+ Kg2 Rc3 Rd8 Rd3 Rd6 g4 Rb6 gxh3+ Kh1 Kh4 b4 Rd2 Kg1 d4 Rb7 Rb2 Rh7+ Kg4 Rg7+ Kf3 Rf7+ Ke2 bxa5 h2+ Kxh2 Rb8 Re7+ Kf3 a6 Ra8 Kg1 Rxa6 Kf1 Ra8 Rf7+ Kg4 f3+ Kg3 Ke2 d3+ Kxd3 Rxa4 Ke2 Ra3 f4 Kg4 Re7 Kf5 Rf7+ Ke4 Kf1 Ra2 Kg1 Kf3';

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

// ---------- Blunders (DECISIONS §39): a move that loses a minor piece or more, judged by a referee ----------
// The referee is a native UCI engine, not the app's: Debian/Ubuntu's Stockfish 16 with its full network by default
// (`apt-get install stockfish`), so the app's Stockfish isn't marking its own homework. Every position is screened at
// SCREEN nodes; a move the screen says drops 1.5 pawns is searched again at DEEP nodes, before and after, and the
// material each line ends with (its first 10 plies, then the captures left on the board) is compared.
const REFEREE = process.env.REFEREE || '/usr/games/stockfish', SCREEN = +process.env.SCREEN || 60000, DEEP = +process.env.DEEP || 1500000;
function referee() {
  const p = spawn(REFEREE), got = [];
  let buf = '', wake = () => {};
  p.stdout.on('data', (d) => { buf += d; const l = buf.split('\n'); buf = l.pop(); got.push(...l); wake(); });
  const send = (s) => p.stdin.write(s + '\n');
  const until = async (word) => { for (;;) { const k = got.findIndex((l) => l.startsWith(word)); if (k >= 0) return got.splice(0, k + 1); await new Promise((r) => (wake = r)); } };
  const ready = (async () => { send('uci'); await until('uciok'); send('setoption name Hash value 64'); send('isready'); await until('readyok'); })();
  return {
    async newGame() { await ready; send('ucinewgame'); send('isready'); await until('readyok'); },
    // { cp: side to move's score (a mate is ±1500), mate: in n (signed, or 0), pv, best }, from the last exact line
    async search(moves, nodes, searchmoves) {
      await ready;
      send(`position startpos${moves.length ? ' moves ' + moves.join(' ') : ''}`);
      send(`go nodes ${nodes}${searchmoves ? ' searchmoves ' + searchmoves.join(' ') : ''}`);
      const out = await until('bestmove'), l = out.filter((x) => x.startsWith('info ') && x.includes(' pv ') && !x.includes('bound')).at(-1);
      const best = out.at(-1).split(' ')[1];
      if (!l) { const q = new Position(); for (const u of moves) q.make(q.moveFromUci(u)); return { cp: q.inCheck() ? -1500 : 0, mate: 0, pv: [], best }; } // game over
      const t = l.split(' '), sc = t.indexOf('score'), v = +t[sc + 2], mate = t[sc + 1] === 'mate' ? v : 0;
      return { cp: mate ? Math.sign(mate) * 1500 : Math.max(-1500, Math.min(1500, v)), mate, pv: t.slice(t.indexOf('pv') + 1), best };
    },
    quit() { send('quit'); },
  };
}

// Material for the side to move once the captures (and promotions) on the board are played out, a few plies deep.
function settled(pos, depth = 4) {
  let best = (pos.side ? -1 : 1) * material(pos);
  if (depth) for (const m of pos.legalMoves()) {
    if (!pos.board[moveTo(m)] && !movePromo(m)) continue;
    pos.make(m); best = Math.max(best, -settled(pos, depth - 1)); pos.unmake();
  }
  return best;
}
// The material of the side to move after `moves`, at the end of `line` played from there.
function lineMaterial(moves, line) {
  const pos = new Position();
  for (const u of moves) pos.make(pos.moveFromUci(u));
  let k = 0;
  for (const u of line.slice(0, 10)) { const m = pos.moveFromUci(u); if (!m) break; pos.make(m); k++; }
  return (k % 2 ? -1 : 1) * settled(pos);
}

// Judge the moves at `plies` (indexes into moves). live: those played when the mover wasn't already three pawns down
// (by the screen). flagged: those the screen says drop 1.5 pawns and 2 points of material, re-judged deep. A material
// blunder is a flagged move whose line ends 3 or more points (a minor piece) of material behind the best move's, and
// 2 pawns behind in score.
async function judge(ref, moves, plies) {
  await ref.newGame();
  const E = {}, flagged = [];
  for (const i of [...new Set(plies.flatMap((i) => [i, i + 1]))].sort((a, b) => a - b)) E[i] = await ref.search(moves.slice(0, i), SCREEN);
  const live = [];
  for (const i of plies) {
    if (E[i].cp < -300) continue;
    live.push(i);
    const at = moves.slice(0, i);
    if (E[i].cp + E[i + 1].cp < 150 || lineMaterial(at, E[i].pv) - lineMaterial(at, [moves[i], ...E[i + 1].pv]) < 2) continue;
    const a = await ref.search(at, DEEP), b = await ref.search(moves.slice(0, i + 1), DEEP);
    const pos = new Position();
    for (const u of at) pos.make(pos.moveFromUci(u));
    const m = pos.moveFromUci(moves[i]), piece = pos.board[moveFrom(m)] & 7, took = pos.board[moveTo(m)] & 7;
    flagged.push({ ply: i, move: moves[i], san: pos.san(m), best: a.best, before: a.cp, after: -b.cp, drop: a.cp + b.cp,
      loss: lineMaterial(at, a.pv) - lineMaterial(at, [moves[i], ...b.pv]), allowsMate: b.mate > 0 && a.mate >= 0, piece, took });
  }
  return { live, flagged };
}
const isBlunder = (f) => f.loss >= 3 && f.drop >= 200;
// A one-move blunder: captures alone, starting with the opponent's reply, take 3 points more than the mover had before it.
function hung(moves, ply) {
  const pos = new Position();
  for (const u of moves.slice(0, ply)) pos.make(pos.moveFromUci(u));
  const before = (pos.side ? -1 : 1) * material(pos);
  pos.make(pos.moveFromUci(moves[ply]));
  return before + settled(pos) >= 3;
}
// The pattern players reported: the queen takes a minor piece or a pawn and is lost for it.
const queenForMinor = (f) => isBlunder(f) && f.piece === QUEEN && f.took && f.took <= BISHOP && f.loss >= 5;

// A level as the app plays it, with its character's style, and what it saw: the lines `go` returned, and Stockfish's
// last two batches of info lines (each batch is one line per MultiPV slot, slot 1 first, as Stockfish prints them).
function levelPlayer(level) {
  const o = [...OPPONENTS, ...STORY_CAST].find((x) => String(x.level) === String(level)), e = nodeEngine(), raw = [];
  const line = e.line.bind(e), go = e.go.bind(e);
  e.line = (s) => { if (e.lines && s.startsWith('info ') && s.includes(' pv ')) raw.push(s); line(s); };
  let seen = null;
  e.go = async (...a) => { raw.length = 0; const l = await go(...a); seen = { lines: l.map((x) => [x.move, x.s, x.depth]), batches: toBatches(raw).slice(-2) }; return l; };
  return async (fen, moves, game) => {
    seen = null;
    const r = await e.request({ game, fen, moves, opts: { level: lv(level), style: o.style } });
    return { move: r.move, book: r.book, tunnel: r.blunder, ...seen };
  };
}
function toBatches(raw) {
  const out = [];
  for (const s of raw) {
    const t = s.split(' '), at = (k) => t[t.indexOf(k) + 1], sc = t.indexOf('score'), b = /bound$/.test(t[sc + 3]) ? t[sc + 3][0] : '';
    if ((+at('multipv') || 1) === 1) out.push([]);
    out.at(-1)?.push([at('pv'), t[sc + 1] === 'mate' ? `#${t[sc + 2]}` : +t[sc + 2], +at('depth'), b]);
  }
  return out;
}
// The referee as a player: its best move at `nodes`.
function sfPlayer(nodes) {
  const r = referee();
  let last = null;
  return async (fen, moves, game) => { if (game !== last) { await r.newGame(); last = game; } return (await r.search(moves, nodes)).best; };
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
  // VS=cur: "old" is the Stockfish review as it was before §39 (CUR_REV), not the house engine.
  const vsCur = process.env.VS === 'cur', O = vsCur ? { ...await curEngine(), clearMemory() {} } : await oldEngine(), e = nodeEngine(), c = vsCur && nodeEngine(O.Engine);
  ANALYSE.maxMs = O.ANALYSE.maxMs = 1e9; // nodes decide, as on the phone
  // Each game is a new game for every engine (a fresh hash), as each review is in the app (`${gid}:review`).
  let g = '';
  const oldScore = vsCur ? (fen, moves) => c.request({ game: `labels:${g}`, fen, moves, opts: { analyse: true } })
    : async (fen, moves) => { const p = new O.Position(fen); for (const u of moves) p.make(p.moveFromUci(u)); const r = O.think(p, O.ANALYSE); return { score: r.score, move: r.move ? p.uci(r.move) : null, second: r.second }; };
  const newScore = (fen, moves) => e.request({ game: `labels:${g}`, fen, moves, opts: { analyse: true } });
  // The referee: the same Stockfish at 40x the review's budget (REF nodes), with no time cap.
  const REF = +process.env.REF || 2000000, budget = { ...ANALYSE };
  const refScore = async (fen, moves) => { Object.assign(ANALYSE, { nodes: REF, maxMs: 1e9 }); try { return await e.request({ game: `ref:${g}`, fen, moves, opts: { analyse: true } }); } finally { Object.assign(ANALYSE, budget); } };
  let same = 0, all = 0, oldRight = 0, newRight = 0;
  for (const [name, [pgn, end]] of Object.entries(REVIEW_GAMES)) {
    const sans = pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/);
    O.clearMemory(); g = name;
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
} else if (mode === 'budget') {
  // The review at other node budgets (DECISIONS.md#review-budget): every move's category at each budget, compared with
  // the first budget's and with a referee (the same Stockfish at REF nodes). No time cap: nodes decide, as on the phone.
  const e = nodeEngine(), REF = +process.env.REF || 2000000, budgets = [...args.map(Number), REF];
  const games = { ...REVIEW_GAMES, LONG: [LONG, null] };
  const at = (nodes, g) => (fen, moves) => { Object.assign(ANALYSE, { nodes, maxMs: 1e9 }); return e.request({ game: `budget:${nodes}:${g}`, fen, moves, opts: { analyse: true } }); };
  const n = budgets.map(() => ({ same: 0, ref: 0 })), txt = (c) => c.kind + (c.detail ? ` (${c.detail})` : '');
  let all = 0;
  for (const [name, [pgn, end]] of Object.entries(games)) {
    const sans = pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/), r = [];
    for (const b of budgets) r.push(await labels(sans, end, at(b, name)));
    // Try again's confirmation (§28) of each Mistake, Missed chance and Blunder: the played and the engine's move judged
    // side by side at PUZZLE's budget, as app.js's verify() does. Confirmed: still loses the Mistake margin or a short mate.
    const p = new Position(START_FEN), uci = sans.map((s) => { const m = p.moveFromSan(s), u = p.uci(m); p.make(m); return u; });
    for (const [i, x] of r.entries()) for (const [k, c] of x.kinds.entries()) {
      if (!['mistake', 'miss', 'blunder'].includes(c.kind) || !x.best[k] || x.best[k] === uci[k]) continue;
      PUZZLE.maxMs = 1e9;
      const j = await e.request({ game: `budget:${budgets[i]}:${name}`, fen: START_FEN, moves: uci.slice(0, k), opts: { judge: [uci[k], x.best[k]] } });
      n[i].errors = (n[i].errors || 0) + 1; if (confirmed(j.scores[0], j.scores[1])) n[i].confirmed = (n[i].confirmed || 0) + 1;
    }
    console.log(`\n${name}: accuracy ${budgets.map((b, i) => `${b}: ${r[i].acc.map((x) => x?.toFixed(1)).join('/')}`).join(', ')}`);
    sans.forEach((s, k) => {
      all++;
      r.forEach((x, i) => { if (x.kinds[k].kind === r[0].kinds[k].kind) n[i].same++; if (x.kinds[k].kind === r.at(-1).kinds[k].kind) n[i].ref++; });
      if (r.slice(1, -1).some((x) => x.kinds[k].kind !== r[0].kinds[k].kind)) console.log(`  ${(k >> 1) + 1}${k & 1 ? '...' : '.'}${s}: ${r.map((x, i) => `${budgets[i]} ${txt(x.kinds[k])} [${x.best[k]}]`).join(' | ')}`);
    });
  }
  console.log(`\n${all} moves.`);
  budgets.forEach((b, i) => console.log(`${b}: same category as ${budgets[0]} for ${n[i].same}, as the referee for ${n[i].ref}; Try again confirms ${n[i].confirmed || 0} of its ${n[i].errors || 0} Mistakes, Missed chances and Blunders`));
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
} else if (mode === 'blunders') {
  // One JSON line per game: the moves, and every move of the level's that the screen flagged, judged, with how the
  // level chose it (book, tunnel vision, or its search: lines and batches); `how` is kept for every move of the level.
  const [level, opp, games] = [args[0], args[1], +args[2] || 24], ref = referee();
  const me = levelPlayer(level), them = opp.startsWith('sf:') ? sfPlayer(+opp.slice(3)) : levelPlayer(opp);
  for (let g = +(process.env.FROM || 1) - 1; g < games; g++) {
    const line = OPENINGS[Math.floor(g / 2) % OPENINGS.length], meWhite = g % 2 === 0;
    const r = await playGame(meWhite ? me : them, meWhite ? them : me, line, 10);
    const first = openingPosition(line).moves.length, mine = r.moves.map((_, i) => i).filter((i) => i >= first && (i % 2 === 0) === meWhite);
    const j = process.env.JUDGE === '0' ? { live: mine, flagged: null } : await judge(ref, r.moves, mine), how = Object.fromEntries(mine.map((i) => [i, r.meta[i]]));
    console.log(JSON.stringify({ level, opp, g: g + 1, line, white: meWhite, result: r.result, reason: r.reason, moves: r.moves, mine: mine.length, live: j.live.length, flagged: j.flagged, how }));
  }
  ref.quit();
} else if (mode === 'humans') {
  // Lichess games (a PGN file) at rapid or slower (10 minutes or more each), both players rated lo to hi; every move
  // judged, with the clock the mover had left after it (clk, seconds), so the report can leave out time trouble.
  const [file, lo, hi, n] = [args[0], +args[1], +args[2], +args[3] || 100], ref = referee();
  let done = 0, skip = +(process.env.FROM || 1) - 1; // FROM=6: start at the 6th game that qualifies
  for (const text of readFileSync(file, 'utf8').split(/\n\n(?=\[Event )/)) {
    if (done >= n) break;
    const tag = (k) => (text.match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1], we = +tag('WhiteElo'), be = +tag('BlackElo');
    if (+(tag('TimeControl') || '0').split('+')[0] < 600 || !(we >= lo && we < hi && be >= lo && be < hi) || tag('Termination') !== 'Normal' && tag('Termination') !== 'Time forfeit') continue;
    const clk = [...text.matchAll(/%clk (\d+):(\d+):(\d+)/g)].map((c) => 3600 * c[1] + 60 * c[2] + +c[3]);
    const sans = text.slice(text.indexOf('\n\n')).replace(/\{[^}]*\}/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/).filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
    const pos = new Position(), moves = [];
    for (const san of sans) { const m = pos.moveFromSan(san); if (!m) break; moves.push(pos.uci(m)); pos.make(m); }
    if (moves.length < 20 || skip-- > 0) continue;
    done++;
    const j = await judge(ref, moves, moves.map((_, i) => i));
    console.log(JSON.stringify({ band: `${lo}-${hi}`, site: tag('Site'), elo: [we, be], tc: tag('TimeControl'), moves, clk, mine: moves.length, live: j.live, flagged: j.flagged }));
  }
  ref.quit();
} else if (mode === 'patterns') {
  // The one-move patterns alone, without the referee, so thousands of human games can be counted: a piece lost to
  // captures alone (hung), and the queen taking a pawn or minor piece and lost for it to captures alone (5 points or
  // more). Counted on moves made with the mover no more than 2 points down, and for humans with 2+ minutes left.
  // args: blunder-run .jsonl files (the level's moves), and Lichess .pgn files read as BANDS (default the five of §39),
  // up to N games (default 600) per band. A queen-for-a-minor found that way is then judged by the referee as the blunder
  // runs are (a level's from its run's own verdicts): confirmed, it's the report's "queen for a minor".
  const ref = referee(), rows = {}, N = +process.env.N || 600, bands = (process.env.BANDS || '1000-1200,1400-1600,1650-1850,1900-2100,2150-2350').split(',').map((b) => b.split('-').map(Number));
  const count = async (key, moves, mine, ok = () => true, tunnel = () => false, verdict = async (i) => (await judge(ref, moves, [i])).flagged[0]) => {
    const r = rows[key] ||= { games: 0, players: 0, moves: 0, hung: 0, qfm: 0, tunnel: 0, confirmed: 0 }, pos = new Position(), qfm = [];
    r.games++; r.players += mine.length;
    moves.forEach((u, i) => {
      const m = pos.moveFromUci(u), before = (pos.side ? -1 : 1) * material(pos), piece = pos.board[moveFrom(m)] & 7, took = pos.board[moveTo(m)] & 7;
      pos.make(m);
      if (!mine.includes(i % 2) || before < -2 || !ok(i)) return;
      const loss = before + settled(pos);
      r.moves++; if (loss >= 3) r.hung++; if (loss >= 5 && piece === QUEEN && took && took <= BISHOP) { r.qfm++; qfm.push(i); }
      if (loss >= 3 && tunnel(i)) r.tunnel++;
    });
    for (const i of qfm) { const f = await verdict(i); if (f && queenForMinor(f)) r.confirmed++; }
  };
  for (const f of args) {
    if (f.endsWith('.jsonl')) for (const g of readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))) await count(g.level, g.moves, [g.white ? 0 : 1], undefined, (i) => g.how?.[i]?.tunnel, g.flagged ? async (i) => g.flagged.find((f) => f.ply === i) : undefined);
    else {
      const done = bands.map(() => 0);
      for (const text of readFileSync(f, 'utf8').split(/\n\n(?=\[Event )/)) {
        const tag = (k) => (text.match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1], we = +tag('WhiteElo'), be = +tag('BlackElo');
        const b = bands.findIndex(([lo, hi]) => we >= lo && we < hi && be >= lo && be < hi);
        if (b < 0 || done[b] >= N || +(tag('TimeControl') || '0').split('+')[0] < 600 || tag('Termination') !== 'Normal' && tag('Termination') !== 'Time forfeit') continue;
        const clk = [...text.matchAll(/%clk (\d+):(\d+):(\d+)/g)].map((c) => 3600 * c[1] + 60 * c[2] + +c[3]);
        const sans = text.slice(text.indexOf('\n\n')).replace(/\{[^}]*\}/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/).filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
        const pos = new Position(), moves = [];
        for (const san of sans) { const m = pos.moveFromSan(san); if (!m) break; moves.push(pos.uci(m)); pos.make(m); }
        if (moves.length < 20) continue;
        done[b]++;
        await count(bands[b].join('-'), moves, [0, 1], (i) => !(clk[i] < 120));
      }
    }
  }
  console.log('| Level / band | Games | Moves | Hung to captures, per 40 moves | of them tunnel vision | Queen for a minor or pawn, found | confirmed | per 100 games (players) |\n|---|---|---|---|---|---|---|---|');
  for (const [k, r] of Object.entries(rows)) console.log(`| ${k} | ${r.games}${r.players !== r.games ? ` (${r.players} players)` : ''} | ${r.moves} | ${(40 * r.hung / r.moves).toFixed(2)} | ${r.tunnel ? `${(100 * r.tunnel / r.hung).toFixed(0)}%` : '–'} | ${r.qfm} | ${r.confirmed} | ${(100 * r.confirmed / r.players).toFixed(1)} |`);
  ref.quit();
} else if (mode === 'lines') {
  // Lead 2 of §39: the scores a node-limited level chooses from, against the referee's for the same moves. From the
  // blunder runs' output (args: files), up to SAMPLE positions per level; every move in Stockfish's last two batches is
  // searched alone (searchmoves) by the referee at REFN nodes. A line's error: its gap to its batch's first line, less
  // the referee's gap between the same two moves. Unsafe: the level saw it within 1 pawn of its best; the referee, 3 worse.
  const SAMPLE = +process.env.SAMPLE || 120, REFN = +process.env.REFN || 400000, ref = referee(), by = {};
  for (const f of args) for (const l of readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
    const g = JSON.parse(l), L = levelOf(lv(g.level));
    if (L.depth || L.top < 2) continue;
    for (const [ply, h] of Object.entries(g.how)) if (h?.batches?.length === 2) (by[g.level] ||= []).push({ moves: g.moves.slice(0, +ply), h });
  }
  for (const [level, all] of Object.entries(by)) {
    const pick = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / SAMPLE)) === 0).slice(0, SAMPLE), st = {};
    for (const { moves, h } of pick) {
      const [prev, fin] = h.batches, sc = {};
      await ref.newGame();
      for (const m of new Set([...prev, ...fin].map((x) => x[0]))) sc[m] = (await ref.search(moves, REFN, [m])).cp;
      const top = Math.max(...fin.map((x) => x[2]));
      for (const [name, b] of [['complete', prev], ['final', fin]]) b.forEach((x, k) => {
        if (!k || typeof x[1] !== 'number' || typeof b[0][1] !== 'number') return;
        const kind = name === 'complete' ? 'last complete iteration' : x[3] ? 'stop batch: bound' : x[2] < top ? 'stop batch: older depth' : 'stop batch: current depth';
        const gap = b[0][1] - x[1], refGap = sc[b[0][0]] - sc[x[0]], s = st[kind] ||= { n: 0, err: 0, unsafe: 0, under: 0 };
        s.n++; s.err += Math.abs(gap - refGap); if (gap - refGap <= -150) s.under++; if (gap < 100 && refGap >= 300) s.unsafe++;
      });
    }
    console.log(`\n${level}: ${pick.length} positions of ${all.length}`);
    for (const [k, s] of Object.entries(st)) console.log(`  ${k.padEnd(26)} lines ${String(s.n).padStart(4)}  mean |error| ${(s.err / s.n).toFixed(0).padStart(4)} cp  1.5 pawns too kind ${(100 * s.under / s.n).toFixed(1)}%  unsafe ${s.unsafe}`);
  }
  ref.quit();
} else if (mode === 'report') {
  // Per level (or Lichess band): material blunders per game and per 40 live moves, by cause, and the queen-for-a-minor
  // pattern. A search move's cause: softmax (the scores the level chose from put it 1.5 pawns below their best), parser
  // (they didn't, but the last complete iteration, which §39 chooses from, did or left it out), or horizon (neither
  // did: its search didn't see the loss).
  const rows = {}, examples = [], CALM = +process.env.CALM || 120;
  const lines = args.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter(Boolean)).map((l) => JSON.parse(l));
  // A human game counts twice: every move, and only the moves made with CALM seconds or more left (no time trouble).
  for (const h of lines.filter((g) => g.band)) lines.push({ ...h, band: `${h.band}, ${CALM / 60}+ min left`, live: h.live.filter((p) => h.clk[p] >= CALM), flagged: h.flagged.filter((f) => h.clk[f.ply] >= CALM) });
  for (const g of lines) {
    if (Array.isArray(g.live)) g.live = g.live.length;
    const key = g.level ?? g.band, r = rows[key] ||= { games: 0, players: 0, live: 0, moves: 0, n: 0, withOne: 0, qxm: 0, hung: 0, cause: {}, lean: 0, searches: 0, boundFinal: 0, mixedFinal: 0, tunnelMoves: 0 };
    const L = g.level != null && levelOf(lv(g.level)), nodeLimited = L && !L.depth;
    r.games++; r.players += g.level != null ? 1 : 2; r.live += g.live; r.moves += g.mine;
    for (const h of Object.values(g.how || {})) {
      if (h?.tunnel) r.tunnelMoves++;
      const fin = h?.batches?.at(-1);
      if (!fin) continue;
      r.searches++;
      if (fin.some((x) => x[3])) r.boundFinal++;
      if (new Set(fin.map((x) => x[2])).size > 1) r.mixedFinal++;
    }
    const bl = g.flagged.filter(isBlunder);
    r.n += bl.length; if (bl.length) r.withOne++;
    for (const f of bl) {
      const h = g.how?.[f.ply];
      let cause = !h ? 'human' : h.book ? 'book' : h.tunnel ? 'tunnel' : !h.lines ? 'forced' : null;
      if (!cause) {
        const sc = (v) => (typeof v === 'number' ? v : v.slice(1) > 0 ? 1500 : -1500);
        const complete = (nodeLimited && h.batches.at(-2)) || h.batches.at(-1), x = complete.find((y) => y[0] === f.move);
        const used = h.lines[0][1] - h.lines.find((y) => y[0] === f.move)[1];
        cause = used >= 150 ? 'softmax' : !x || sc(complete[0][1]) - sc(x[1]) >= 150 ? 'parser' : 'horizon';
        if (h.lines.some((x) => Math.abs(x[1]) > 1500)) cause += '+mate';
        const o = [...OPPONENTS, ...STORY_CAST].find((x) => String(x.level) === String(g.level));
        if (o.style && o.style.aggression !== 1) { // how much the style's lean raised this move's chance (§4)
          const pos = new Position();
          for (const u of g.moves.slice(0, f.ply)) pos.make(pos.moveFromUci(u));
          const lean = (o.style.aggression - 1) * 40, T = L.temp, w = (k) => h.lines.map((x) => Math.exp((Math.min(1500, Math.max(-1500, x[1])) + k * lean * pressure(pos, pos.moveFromUci(x[0]))) / T));
          const p = (k) => { const a = w(k); return a[h.lines.findIndex((x) => x[0] === f.move)] / a.reduce((s, x) => s + x, 0); };
          r.lean += 1 - p(0) / p(1);
        }
      }
      r.cause[cause] = (r.cause[cause] || 0) + 1;
      if (queenForMinor(f)) r.qxm++;
      if (hung(g.moves, f.ply)) r.hung++;
      examples.push({ key, cause, g: g.g, opp: g.opp, ply: f.ply, san: f.san, best: f.best, before: f.before, after: f.after, loss: f.loss, qxm: queenForMinor(f) });
    }
  }
  console.log('| Level / band | Games | Live moves | Blunders | Per game | Per 40 live moves | Games with one | Hung to captures | Queen for a minor | Causes |\n|---|---|---|---|---|---|---|---|---|---|');
  for (const [k, r] of Object.entries(rows)) console.log(`| ${k} | ${r.games}${r.players !== r.games ? ` (${r.players} players)` : ''} | ${r.live} | ${r.n} | ${(r.n / r.players).toFixed(2)} | ${(40 * r.n / r.live).toFixed(2)} | ${(100 * r.withOne / r.games).toFixed(0)}% | ${r.hung} | ${r.qxm} | ${Object.entries(r.cause).map(([c, n]) => `${c} ${n}`).join(', ')}${r.lean ? `; lean's share ${r.lean.toFixed(2)}` : ''} |`);
  console.log('\nSearches: final batch with a bound line / with mixed depths; tunnel-vision moves per game');
  for (const [k, r] of Object.entries(rows)) if (r.searches) console.log(`${k}: ${r.searches} searches, bound ${(100 * r.boundFinal / r.searches).toFixed(1)}%, mixed ${(100 * r.mixedFinal / r.searches).toFixed(1)}%; tunnel ${(r.tunnelMoves / r.games).toFixed(2)}/game`);
  if (process.env.EXAMPLES) for (const x of examples) console.log(JSON.stringify(x));
} else console.log('usage: pair <a> <b> <games> | ladder <games> [from] [to] | tactics <a> [trials] | labels | puzzles | blunders <level> <opp> <games> | humans <pgn> <lo> <hi> <games> | report <files>');
process.exit(0);
