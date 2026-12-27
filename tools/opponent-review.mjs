// Dev-only (not shipped, not run in CI): how far the computer opponents behave like people (review/2026-12-opponents).
// Games are one JSON line each: { set, id, moves, end, result, elo?, clk?, how? }. `how` is how a bot chose each ply.
//   node tools/opponent-review.mjs bots <opponent id> <games> [opponent id 2]   the shipped engine against itself (or another), from the start
//   node tools/opponent-review.mjs humans <pgn> <n> <lo-hi>...        n Lichess rapid games per band, both players in it
//   node tools/opponent-review.mjs same <opponent id> <file.jsonl>     the opponent's move in every position of people's games, from ply 16 (`alt`)
//   node tools/opponent-review.mjs ask <opponent id> <n> <fen> [uci moves]  what it plays in one position, n times over
//   node tools/opponent-review.mjs pgn <games.jsonl> <notes.jsonl>    tools/play-by-hand.mjs's games, its notes as comments
//   node tools/opponent-review.mjs score <file.jsonl> [shard] [shards]  every position judged by the referee, two lines each
//   node tools/opponent-review.mjs judge <scored.jsonl>...            mistakes, swings, won and lost games, per set
//   node tools/opponent-review.mjs report <scored.jsonl>...           the range the game report would show each side (its formula, the referee's scores)
//   node tools/opponent-review.mjs resign <file.jsonl>...            when each opponent would have resigned, and how those games ended (bots and strength.mjs match write what it needs)
//   node tools/opponent-review.mjs tell <file.jsonl> <file.jsonl>     how many games it takes to tell two sets apart by what the board shows
//   node tools/opponent-review.mjs openings <file.jsonl>...           how many different first five plies, and the commonest
//   node tools/opponent-review.mjs time <file.jsonl>...               time to reply by kind of move (people's clocks, or play-by-hand's games)
//   node tools/opponent-review.mjs features <file.jsonl>...           what the board alone shows, per set
// SEED (default 1) seeds the bots; TUNE='{"4":{"temp":90}}' tries other settings; NOSTYLE=1 plays without the character's lean.
// HOW=t or HOW=s keeps only tunnel-vision or only searched moves in `features`; MAXPLY=60 only the first 30 moves.
// REFEREE (default /usr/games/stockfish: Debian's Stockfish 16, not the app's build), NODES (default 60000).
import { spawn } from 'node:child_process';
import { createReadStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Position, START_FEN, PAWN, KING, moveFrom, moveTo, movePromo } from '../src/chess.js';
import { seedRandom, levelOf, pressure, inBook } from '../src/engine.js';
import { OPPONENTS, STORY_CAST, givesUp } from '../src/opponents.js';
import { winChance } from '../src/review.js';
import { gameRating } from '../src/rating.js';
import { nodeEngine } from './sf-node.mjs';

const CAST = [...OPPONENTS, ...STORY_CAST], VAL = [0, 1, 3, 3, 5, 9, 0];
const print = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const lines = (f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

// ---- games
async function bots(id, games, id2 = id) {
  const seed = +(process.env.SEED || 1);
  for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || '{}'))) Object.assign(levelOf(/^\d+$/.test(k) ? +k : k), v);
  seedRandom(seed * 7919 + CAST.findIndex((o) => o.id === id));
  // A Stockfish each, as if each side were its own phone: neither sees the other's hash.
  const o = [id, id2].map((x) => CAST.find((c) => c.id === x)), e = o.map(() => nodeEngine());
  for (let g = 0; g < games; g++) {
    const pos = new Position(START_FEN), moves = [], how = [], sc = [], side = g % 2;
    let st = null;
    while (!(st = pos.status()) && moves.length < 400) {
      const p = pos.side ^ side, r = await e[p].request({ game: `${id}${seed}.${g}.${p}`, fen: START_FEN, moves, opts: { level: o[p].level, style: process.env.NOSTYLE ? undefined : o[p].style } });
      moves.push(r.move); how.push(r.book ? 'b' : r.blunder ? 't' : 's'); sc.push(r.score);
      pos.make(pos.moveFromUci(r.move));
    }
    print({ set: id === id2 ? id : `${id}-${id2}`, id: `${id}${seed}.${g}`, moves, how: how.join(''), sc, end: st?.reason || 'length', result: st?.result || '*', white: o[side].id });
  }
}
// The cleanest comparison: the same positions, a person's move and the opponent's.
async function same(id, file) {
  seedRandom(+(process.env.SEED || 1) * 7919);
  for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || '{}'))) Object.assign(levelOf(/^\d+$/.test(k) ? +k : k), v);
  const o = CAST.find((c) => c.id === id), e = nodeEngine();
  for (const g of lines(file)) {
    const alt = [], how = [], pos = new Position(START_FEN);
    for (let k = 0; k < g.moves.length; k++) {
      if (k >= 16) {
        const r = await e.request({ game: `${id}${g.id}.${k & 1}`, fen: START_FEN, moves: g.moves.slice(0, k), opts: { level: o.level, style: process.env.NOSTYLE ? undefined : o.style } });
        if (!r.book) { alt[k] = r.move; how[k] = r.blunder ? 't' : 's'; }
      }
      pos.make(pos.moveFromUci(g.moves[k]));
    }
    print({ ...g, set: `${id} in ${g.set}`, band: g.set, alt, how });
  }
}
async function ask(id, n, fen, line = '') {
  seedRandom(+(process.env.SEED || 1) * 7919);
  const o = CAST.find((c) => c.id === id), e = nodeEngine(), moves = line.split(' ').filter(Boolean), pos = new Position(fen === 'start' ? START_FEN : fen), c = {};
  for (const u of moves) pos.make(pos.moveFromUci(u));
  for (let i = 0; i < n; i++) { const r = await e.request({ game: `${id}${i}`, fen: fen === 'start' ? START_FEN : fen, moves, opts: { level: o.level, style: o.style } }), s = pos.san(pos.moveFromUci(r.move)); c[s] = (c[s] || 0) + 1; }
  console.log(`${id} in ${pos.fen()}, ${n} times: ${Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
function pgn(file, notes) {
  const N = lines(notes);
  lines(file).forEach((g, i) => {
    const name = CAST.find((c) => c.id === g.opp).name, me = 'By hand', mine = g.color === 'w', r = g.result.result;
    const at = (k) => N.filter((n) => n.opp === g.opp && n.color === g.color && n.game === g.id && n.ply === k && n.last.join() === g.sans.slice(Math.max(0, k - 4), k).join()).map((n) => ` {${n.note.replace(/[{}]/g, '')}}`).join('');
    const text = g.sans.map((s, k) => `${k % 2 ? (at(k) ? `${(k >> 1) + 1}... ` : '') : `${(k >> 1) + 1}. `}${s}${at(k + 1)}`).join(' ');
    console.log(`[Event "Opponent review, by hand"]\n[Round "${i + 1}"]\n[White "${mine ? me : name}"]\n[Black "${mine ? name : me}"]\n[Result "${r}"]\n[Termination "${g.result.reason}"]\n\n${text} ${r}\n`);
  });
}
async function humans(file, n, bands) {
  const want = bands.map((b) => b.split('-').map(Number)), count = bands.map(() => 0), seen = bands.map(() => new Set());
  const read = createInterface({ input: createReadStream(file) });
  let tags = {};
  for await (const l of read) {
    if (l[0] === '[') { const m = l.match(/^\[(\w+) "([^"]*)"/); if (m) { if (m[1] === 'Event') tags = {}; tags[m[1]] = m[2]; } continue; }
    if (!l || !tags.Event?.startsWith('Rated Rapid') || tags.WhiteTitle === 'BOT' || tags.BlackTitle === 'BOT') continue;
    const elo = [+tags.WhiteElo, +tags.BlackElo], k = want.findIndex(([lo, hi]) => elo.every((r) => r >= lo && r <= hi));
    if (k < 0 || count[k] >= n || seen[k].has(tags.White) || seen[k].has(tags.Black) || !/^(Normal|Time forfeit)$/.test(tags.Termination)) continue;
    const clk = [...l.matchAll(/%clk (\d+):(\d+):(\d+)/g)].map((c) => 3600 * c[1] + 60 * c[2] + +c[3]);
    const sans = l.replace(/\{[^}]*\}/g, ' ').replace(/\d+\.+/g, ' ').trim().split(/\s+/), result = sans.pop();
    if (sans.length < 10) continue; // abandoned at the start
    const pos = new Position(START_FEN), moves = [];
    for (const s of sans) { const m = pos.moveFromSan(s.replace(/[?!]+$/, '')); if (!m) break; moves.push(pos.uci(m)); pos.make(m); }
    if (moves.length !== sans.length) continue;
    seen[k].add(tags.White).add(tags.Black);
    const st = pos.status();
    print({ set: bands[k], id: tags.Site.split('/').pop(), elo, tc: tags.TimeControl, moves, clk, end: st?.reason || (tags.Termination === 'Time forfeit' ? 'time' : result === '1/2-1/2' ? 'agreed' : 'resign'), result });
    if (++count[k] >= n && count.every((c) => c >= n)) break;
  }
  console.error(bands.map((b, i) => `${b}: ${count[i]}`).join('  '));
}

// ---- the referee: score (side to move, mate as ±(10000 - n)), best move and the second line's score, for every position
async function score(file, shard = 0, shards = 1) {
  const p = spawn(process.env.REFEREE || '/usr/games/stockfish'), NODES = +process.env.NODES || 60000, got = [];
  let buf = '', wake = () => {};
  p.stdout.on('data', (d) => { buf += d; const l = buf.split('\n'); buf = l.pop(); got.push(...l); wake(); });
  const send = (s) => p.stdin.write(s + '\n');
  const until = async (w) => { for (;;) { const k = got.findIndex((l) => l.startsWith(w)); if (k >= 0) return got.splice(0, k + 1); await new Promise((r) => (wake = r)); } };
  send('uci'); await until('uciok'); send('setoption name Hash value 64'); send('setoption name MultiPV value 2');
  const val = (l) => { const t = l.split(' '), i = t.indexOf('score'), v = +t[i + 2]; return t[i + 1] === 'mate' ? (v > 0 ? 10000 - v : -10000 - v) : Math.max(-9000, Math.min(9000, v)); };
  let i = -1;
  for await (const l of createInterface({ input: createReadStream(file) })) {
    if (!l || ++i % shards !== +shard) continue;
    const g = JSON.parse(l), ev = g.ev ? [...g.ev] : [], sec = g.sec || [], best = g.best || [], done = !!g.ev;
    send('ucinewgame'); send('isready'); await until('readyok');
    const over = !['resign', 'agreed', 'time', 'length'].includes(g.end);
    for (let k = 0; !done && k <= g.moves.length; k++) {
      if (k === g.moves.length && over) { ev.push(g.end === 'checkmate' ? -10000 : 0); break; }
      send(`position startpos moves ${g.moves.slice(0, k).join(' ')}`); send(`go nodes ${NODES}`);
      const out = (await until('bestmove')).filter((x) => x.includes(' pv ') && !/bound/.test(x));
      const a = out.findLast((x) => x.includes(' multipv 1 ')), b = out.findLast((x) => x.includes(' multipv 2 '));
      ev.push(a ? val(a) : 0); sec.push(b ? val(b) : null); best.push(a ? a.split(' pv ')[1].split(' ')[0] : null);
    }
    // The opponent's move in the same position: the score after it, from the opponent's side.
    const aev = [];
    if (g.alt) for (let k = 0; k < g.alt.length; k++) if (g.alt[k]) {
      send(`position startpos moves ${[...g.moves.slice(0, k), g.alt[k]].join(' ')}`); send(`go nodes ${NODES}`);
      const l = (await until('bestmove')).findLast((x) => x.includes(' score ') && !/multipv 2|bound/.test(x)), end = new Position(START_FEN);
      if (!l) for (const u of [...g.moves.slice(0, k), g.alt[k]]) end.make(end.moveFromUci(u)); // the game is over, and only Stockfish says so
      aev[k] = l ? -val(l) : end.inCheck() ? 10000 : 0;
    }
    print({ ...g, ev, sec, best, ...(g.alt && { aev }) });
  }
  send('quit');
}

// ---- what the board shows
// Net material the side to move wins by capturing on sq, cheapest piece first, either side free to stop.
function swap(pos, sq) {
  const v = pos.board[sq];
  if (!v) return 0;
  let m = 0, cheap = 99;
  for (const x of pos.legalMoves()) if (moveTo(x) === sq) { const c = VAL[pos.board[moveFrom(x)] & 7] || 20; if (c < cheap) { cheap = c; m = x; } }
  if (!m) return 0;
  const promo = movePromo(m) ? VAL[movePromo(m)] - 1 : 0;
  pos.make(m);
  const s = VAL[v & 7] + promo - swap(pos, sq);
  pos.unmake();
  return Math.max(0, s);
}
const squares = [...Array(128).keys()].filter((s) => !(s & 0x88));
const mates = (pos, all) => all.filter((m) => { pos.make(m); const r = pos.inCheck() && !pos.hasLegalMove(); pos.unmake(); return r; });
// The same board with the other side to move (what was already under attack), or null in check.
function passed(pos) {
  if (pos.inCheck()) return null;
  const f = pos.fen().split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-';
  return new Position(f.join(' '));
}
function material(pos) { let s = 0; for (const q of squares) { const p = pos.board[q]; if (p) s += (p >> 3 ? -1 : 1) * VAL[p & 7]; } return s; }
// A passed pawn that wins the race alone: the enemy has only pawns and a king too far away (the square of the pawn).
function runner(pos) {
  const me = pos.side, foe = squares.filter((q) => pos.board[q] && pos.board[q] >> 3 !== me);
  if (foe.some((q) => ![PAWN, KING].includes(pos.board[q] & 7))) return null;
  for (const q of squares) {
    const p = pos.board[q];
    if (!p || p >> 3 !== me || (p & 7) !== PAWN) continue;
    const up = me ? -16 : 16, f = q & 7, r = q >> 4, left = me ? r : 7 - r, k = pos.kings[me ^ 1];
    if (foe.some((s) => (pos.board[s] & 7) === PAWN && Math.abs((s & 7) - f) <= 1 && (me ? s >> 4 < r : s >> 4 > r))) continue;
    let clear = true; for (let s = q + up; !(s & 0x88); s += up) if (pos.board[s]) clear = false;
    const steps = left - ((me ? r === 6 : r === 1) ? 1 : 0);
    if (clear && Math.max(Math.abs((k & 7) - f), Math.abs((k >> 4) - (me ? 0 : 7))) > steps) return q;
  }
  return null;
}
export function moments(g) { // one record per ply; with `alt`, one per ply where the opponent was asked, on the game as people played it
  const pos = new Position(START_FEN), out = [], last = [null, null], castled = [null, null];
  let prev = null;
  g.moves.forEach((u, i) => {
    const real = pos.moveFromUci(u), mine = { from: moveFrom(real), to: moveTo(real), took: pos.board[moveTo(real)] & 7 };
    if (g.alt && !g.alt[i]) { last[pos.side] = prev = mine; pos.make(real); return; }
    const all = pos.legalMoves(), m = g.alt ? pos.moveFromUci(g.alt[i]) : real, from = moveFrom(m), to = moveTo(m), piece = pos.board[from] & 7, took = pos.board[to] & 7, me = pos.side;
    const r = { i, side: me, piece, took, legal: all.length, check: pos.inCheck(), how: g.how?.[i], mat: (me ? -1 : 1) * material(pos) };
    const ms = mates(pos, all);
    if (ms.length) r.mate = ms.includes(m);
    if (prev?.took && VAL[prev.took] >= 3 && !r.mate) { const w = swap(pos, prev.to); if (w >= 3) { r.back = to === prev.to; r.backWhat = prev.took; } }
    const free = all.length > 1 ? squares.filter((q) => pos.board[q] && pos.board[q] >> 3 !== me && VAL[pos.board[q] & 7] >= 3 && swap(pos, q) >= 3) : [];
    if (free.length && !r.mate) r.free = free.includes(to);
    // Even trades on offer: a capture of a knight or more that comes out level.
    const trades = all.filter((x) => { const v = pos.board[moveTo(x)] & 7, w = pos.board[moveFrom(x)] & 7; if (VAL[v] < 3 || !(VAL[w] === VAL[v])) return false; pos.make(x); const s = swap(pos, moveTo(x)); pos.unmake(); return s === VAL[w]; });
    if (trades.length && r.back === undefined && r.free === undefined) r.trade = trades.includes(m);
    r.queens = pos.count[5] && pos.count[13] ? 1 : 0;
    r.endgame = squares.reduce((a, q) => { const v = VAL[pos.board[q] & 7]; return a + (v > 1 ? v : 0); }, 0) <= 20;
    r.press = pressure(pos, m);
    if (!r.check && all.length > 4) { let t = 0; for (const x of all) t += pressure(pos, x); r.press0 = t / all.length; }
    if (runner(pos) != null) r.run = piece === PAWN && from === runner(pos);
    const L = last[me];
    r.undo = !!L && L.to === from && L.from === to && !took;
    if (piece === KING && Math.abs(from - to) === 2) castled[me] = (i >> 1) + 1;
    // Rank 7: a pawn move on the wing where the other king stands, and a move after which it threatens a new piece or pawn.
    const k = pos.kings[me ^ 1] & 7, wing = (s) => (k >= 5 && (s & 7) >= 5) || (k <= 2 && (s & 7) <= 2);
    if (all.some((x) => (pos.board[moveFrom(x)] & 7) === PAWN && wing(moveFrom(x)))) r.storm = piece === PAWN && wing(from);
    const loot = () => squares.filter((q) => pos.board[q] && pos.board[q] >> 3 !== me && (pos.board[q] & 7) !== KING && swap(pos, q) > 0);
    const eyed = r.check || took ? null : loot();
    const before = passed(pos);
    pos.make(m);
    if (movePromo(m)) r.promo = movePromo(m);
    if (eyed) { // as if it were its move again
      const { side, ep } = pos;
      r.gives = pos.inCheck();
      if (!r.gives) { pos.side = me; pos.ep = -1; r.threat = loot().some((q) => !eyed.includes(q)); pos.side = side; pos.ep = ep; }
    }
    let worst = 0, at = null;
    const over = !pos.hasLegalMove();
    if (!over) for (const q of squares) if (pos.board[q] && pos.board[q] >> 3 === me && VAL[pos.board[q] & 7] >= 3) { const s = swap(pos, q); if (s > worst) { worst = s; at = q; } }
    if (worst - VAL[took] >= 3 && !r.check) {
      const taker = Math.min(...pos.legalMoves().filter((x) => moveTo(x) === at).map((x) => VAL[pos.board[moveFrom(x)] & 7] || 20));
      r.hang = at === to ? (took ? 'took' : 'put') : before && swap(before, at) >= 3 ? 'left' : 'uncovered';
      r.taker = taker; r.lost = worst - VAL[took]; r.what = pos.board[at] & 7;
    }
    r.to = to; r.from = from; r.castled = castled[me];
    if (g.alt) { pos.unmake(); pos.make(real); }
    last[me] = prev = mine;
    out.push(r);
  });
  return out;
}
const pct = (k, n) => { if (!n) return '–'; const p = k / n, z = 1.96, d = 1 + z * z / n, c = (p + z * z / 2 / n) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / d; return `${(100 * p).toFixed(1)}% (${Math.abs(100 * Math.max(0, c - h)).toFixed(0)}–${(100 * (c + h)).toFixed(0)}) of ${n}`; };
function features(files) {
  const S = {};
  // With `alt`, people's own moves on the same plies go in beside the opponent's.
  for (const g of files.flatMap(lines).flatMap((g) => g.alt ? [g, { ...g, set: `${g.set}: the people`, alt: g.moves.map((m, i) => g.alt[i] && m) }] : [g])) {
    const s = S[g.set] ||= { games: 0, moves: 0, back: [0, 0], backQ: [0, 0], free: [0, 0], mate: [0, 0], trade: [0, 0], undo: 0, quiet: 0, hang: {}, putPawn: 0, run: [0, 0], c10: 0, c15: 0, cEver: 0, sides: 0, len: 0, end: {}, press: 0, press0: 0, pn: 0, tunnel: 0, engine: 0, under: [0, 0] };
    const M = moments(g);
    s.games++; s.len += g.moves.length / 2; s.end[g.end] = (s.end[g.end] || 0) + 1;
    for (const side of [0, 1]) { const mine = M.filter((r) => r.side === side), c = mine.at(-1)?.castled; if (mine.length < 12) continue; s.sides++; if (c) s.cEver++; if (c && c <= 10) s.c10++; if (c && c <= 15) s.c15++; }
    for (const r of M) {
      if (r.i >= (+process.env.MAXPLY || 1e9)) continue;
      if (process.env.HOW && r.how !== process.env.HOW) continue;
      const tally = (k, v) => { if (v !== undefined) { s[k][1]++; if (v) s[k][0]++; } };
      s.moves++; tally('back', r.back); if (r.back !== undefined && r.backWhat === 5) tally('backQ', r.back); tally('free', r.free); tally('mate', r.mate); tally('trade', r.trade); tally('run', r.run);
      if (!r.took && r.piece !== PAWN) { s.quiet++; if (r.undo) s.undo++; }
      if (r.promo) tally('under', r.promo !== 5);
      if (r.hang && r.mat > -3) { s.hang[r.hang] = (s.hang[r.hang] || 0) + 1; if (r.hang === 'put' && r.taker === 1) s.putPawn++; }
      if (r.mat > -3) s.live = (s.live || 0) + 1;
      if (r.press0 !== undefined) { s.press += r.press; s.press0 += r.press0; s.pn++; }
    }
  }
  for (const [k, s] of Object.entries(S)) {
    const h = Object.values(s.hang).reduce((a, b) => a + b, 0), per = (x) => (40 * x / s.live).toFixed(2);
    console.log(`\n### ${k}: ${s.games} games, ${(s.len / s.games).toFixed(0)} moves each`);
    console.log(`takes back ${pct(...s.back)} | the queen's taker ${pct(...s.backQ)} | takes a free piece ${pct(...s.free)}`);
    console.log(`mate in one ${pct(...s.mate)} | pushes the runner ${pct(...s.run)} | takes an even trade ${pct(...s.trade)} | underpromotes ${pct(...s.under)}`);
    console.log(`moves back ${pct(s.undo, s.quiet)} | castled by 10 ${pct(s.c10, s.sides)} by 15 ${pct(s.c15, s.sides)} ever ${pct(s.cEver, s.sides)}`);
    console.log(`pieces lost per 40 live moves ${per(h)}: put ${per(s.hang.put || 0)} (to a pawn ${per(s.putPawn)}), took ${per(s.hang.took || 0)}, left ${per(s.hang.left || 0)}, uncovered ${per(s.hang.uncovered || 0)}; share put ${pct(s.hang.put || 0, h)}`);
    console.log(`pressure on the king ${(s.press / s.pn).toFixed(3)} against ${(s.press0 / s.pn).toFixed(3)} for a random move | ends ${Object.entries(s.end).map(([a, b]) => `${a} ${(100 * b / s.games).toFixed(0)}%`).join(', ')}`);
  }
}

// ---- what the referee's scores show. A mistake loses 15 points or more of winning chance.
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length, sd = (v) => { const m = mean(v); return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); };
const med = (v, q = 0.5) => [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))];
const chance = (cp) => 50 + 50 * winChance(cp); // the app's scale, as a percentage
const GAPS = [[0, 2], [2, 5], [5, 10], [10, 20], [20, 101]];
function judge(files) {
  const S = {};
  for (const g0 of files.flatMap(lines)) for (const g of g0.alt ? [g0, { ...g0, set: `${g0.set}: the people`, people: 1 }] : [g0]) {
    const s = S[g.set] ||= { games: 0, loss: [], bad: [0, 0], gap: GAPS.map(() => [0, 0]), after: [[0, 0], [0, 0]], sides: [], join: [[], []], how: {}, phase: [[], []], cost: { back: [0, 0], free: [0, 0], mate: [0, 0] }, won: [], slip: [0, 0], kept: [0, 0], lost: [], stop: [], end: {} };
    s.games++;
    const M = [];
    for (const r of moments(g)) M[r.i] = r;
    const wc = g.ev.map((e) => chance(e)), side = [[], []], prevBad = [null, null];
    for (let k = 0; k < g.moves.length; k++) {
      const next = g.alt && !g.people ? (g.aev[k] == null ? null : chance(g.aev[k])) : g.alt && g.aev[k] == null ? null : 100 - wc[k + 1];
      if (next == null || g.sec[k] == null || k < 16) continue;
      const me = k & 1, loss = Math.max(0, wc[k] - next), bad = loss >= 15, live = wc[k] > 15;
      if (!live) { prevBad[me] = null; continue; }
      const r = M[k];
      s.phase[+r.endgame].push(loss);
      for (const w of ['back', 'free', 'mate']) if (r[w] === false) { const x = s.cost[w]; x[1]++; if (bad) x[0]++; }
      s.loss.push(loss); s.bad[1]++; if (bad) s.bad[0]++;
      const gap = wc[k] - chance(g.sec[k]), b = GAPS.findIndex(([a, z]) => gap >= a && gap < z);
      if (b >= 0) { s.gap[b][1]++; if (bad) s.gap[b][0]++; }
      const h = g.how?.[k]; if (h && !g.people) { const x = s.how[h] ||= [0, 0]; x[1]++; if (bad) x[0]++; }
      if (prevBad[me] !== null) { const x = s.after[+prevBad[me]]; x[1]++; if (bad) x[0]++; }
      prevBad[me] = bad; side[me].push(loss);
      if (g.how && !g.alt) { const n = [...g.how].slice(0, k).filter((c, j) => (j & 1) === me && c !== 'b').length; if (n < 4) s.join[0].push(loss); else if (k < 60) s.join[1].push(loss); }
    }
    for (const x of side) if (x.length >= 10) s.sides.push(x);
    if (g.alt) continue;
    for (const r of M) if (r?.mate === false && g.ev[r.i + 1] != null) { s.kept[1]++; if (g.ev[r.i + 1] < -9500) s.kept[0]++; }
    s.end[g.end] = (s.end[g.end] || 0) + 1;
    // First time a side stands 5 pawns or more ahead on its own move; how it ends from there.
    const k = g.ev.findIndex((e, i) => i < g.moves.length && e >= 500);
    if (k >= 0) {
      const won = g.result === (k & 1 ? '0-1' : '1-0');
      s.slip[1]++; if (g.ev.some((e, i) => i > k && ((i ^ k) & 1 ? -e : e) < 200)) s.slip[0]++;
      if (won && g.end === 'checkmate') s.won.push((g.moves.length - k) / 2);
      if (g.end === 'resign' && won) s.stop.push((g.moves.length - k) / 2);
      if (won) s.lost.push(g.end);
    }
  }
  for (const [k, s] of Object.entries(S)) {
    const all = s.loss, n = s.sides.map((x) => x.length), m = s.sides.map(mean);
    console.log(`\n### ${k}: ${s.games} games, positions with more than 15% winning chance, from move 9`);
    console.log(`average loss ${mean(all).toFixed(1)} points | mistakes ${pct(...s.bad)}${Object.entries(s.how).map(([h, x]) => ` | ${h === 't' ? 'tunnel vision' : h === 's' ? 'search' : 'book'} ${pct(...x)}`).join('')}`);
    console.log(`mistakes by how much the second-best move gives up: ${GAPS.map(([a, z], i) => `${a}-${z === 101 ? 100 : z}: ${pct(...s.gap[i])}`).join(' | ')}`);
    if (s.phase[1].length > 20) console.log(`average loss before the endgame ${mean(s.phase[0]).toFixed(1)}, in it (pieces worth 20 or less in all) ${mean(s.phase[1]).toFixed(1)} of ${s.phase[1].length}`);
    console.log(`cost 15 points or more, by the referee, where the opponent didn't take back ${pct(...s.cost.back)} | left a free piece ${pct(...s.cost.free)} | passed up mate in one ${pct(...s.cost.mate)}`);
    console.log(`after a mistake ${pct(...s.after[1])} | after a sound move ${pct(...s.after[0])}`);
    // Interval: 400 resamples of the sides, fixed seed
    let r = 1; const pick = () => s.sides[Math.floor((r = (r * 48271) % 2147483647) / 2147483647 * n.length)];
    const less = (a) => Math.sqrt(Math.max(0, sd(a.map(mean)) ** 2 - mean(a.map((x) => sd(x) ** 2 / x.length))));
    const range = (f) => { const a = Array.from({ length: 400 }, () => f(Array.from({ length: n.length }, pick))).sort((x, y) => x - y); return `(${a[10].toFixed(2)}–${a[389].toFixed(2)})`; };
    const share = (a) => less(a) / mean(a.map(mean));
    if (m.length > 2) console.log(`swing between games: sd of a side's average loss ${sd(m).toFixed(2)}, less chance ${less(s.sides).toFixed(2)} ${range(less)}, over the average loss ${share(s.sides).toFixed(2)} ${range(share)}; share of games under half the average loss ${pct(m.filter((x) => x < mean(m) / 2).length, m.length)}`);
    if (s.join[0].length) console.log(`first four moves after the repertoire: average loss ${mean(s.join[0]).toFixed(1)}, mistakes ${pct(s.join[0].filter((x) => x >= 15).length, s.join[0].length)}; later, to move 30: ${mean(s.join[1]).toFixed(1)}, ${pct(s.join[1].filter((x) => x >= 15).length, s.join[1].length)}`);
    if (s.slip[1]) console.log(`five pawns ahead: later under two ahead ${pct(...s.slip)}; to mate ${s.won.length ? `${med(s.won)} moves (tenth to ninetieth percentile ${med(s.won, 0.1)}-${med(s.won, 0.9)}, ${s.won.length} games)` : '–'}; to the loser's resignation ${s.stop.length ? `${med(s.stop)} (${s.stop.length})` : '–'}; the loser resigned ${pct(s.lost.filter((x) => x === 'resign').length, s.lost.length)}\nmates in one passed up that kept a forced mate ${pct(...s.kept)}`);
  }
}
async function report(files) {
  const S = {};
  for (const g of files.flatMap(lines)) {
    const s = S[g.set] ||= { sides: 0 }, pos = new Position(START_FEN), book = [await inBook(pos)];
    for (const u of g.moves) { pos.make(pos.moveFromUci(u)); book.push(await inBook(pos)); }
    const r = gameRating({ fen: START_FEN, moves: g.moves }, { evals: g.ev, best: g.best, second: g.sec, book });
    for (const x of r.ranges || [null, null]) { s.sides++; const k = x ? x.join('-') : 'none'; s[k] = (s[k] || 0) + 1; }
  }
  for (const [k, { sides, ...r }] of Object.entries(S)) console.log(`${k}: ${sides} sides | ${Object.entries(r).sort().map(([a, n]) => `${a} ${(100 * n / sides).toFixed(0)}%`).join(' | ')}`);
}
// d': the gap between two sets' averages in standard deviations of one side's game. Telling them apart nine times in
// ten takes about (2.56 / d')^2 games.
function tell(a, b) {
  const share = (M, k) => { const t = M.filter((r) => r[k] !== undefined); return t.length ? t.filter((r) => r[k]).length / t.length : null; };
  const F = {
    'moves at the king (checks and squares beside it) above chance': (M) => mean(M.filter((r) => r.press0 !== undefined).map((r) => r.press - r.press0)),
    'share of even trades taken': (M) => share(M, 'trade'),
    'share of even trades taken when a pawn or more ahead': (M) => share(M.filter((r) => r.mat >= 1), 'trade'),
    'pawn moves on the wing where the other king stands': (M) => share(M, 'storm'),
    'quiet moves that threaten something new': (M) => share(M, 'threat'),
    'castled by move 15': (M) => +(M.at(-1).castled <= 15 && M.at(-1).castled !== null),
    'captures': (M) => M.filter((r) => r.took).length / M.length,
    'pawn moves': (M) => M.filter((r) => r.piece === PAWN).length / M.length,
  };
  const [A, B] = [a, b].map((f) => lines(f).flatMap((g) => { const M = moments(g).filter((r) => r.i < 80); return [0, 1].map((x) => M.filter((r) => r.side === x)).filter((x) => x.length >= 15); }));
  for (const [k, f] of Object.entries(F)) {
    const x = A.map(f).filter((v) => v !== null), y = B.map(f).filter((v) => v !== null), d = Math.abs(mean(x) - mean(y)) / Math.sqrt((sd(x) ** 2 + sd(y) ** 2) / 2);
    console.log(`${k}: ${mean(x).toFixed(3)} against ${mean(y).toFixed(3)}, d' ${d.toFixed(2)}, about ${Math.ceil((2.56 / d) ** 2)} games`);
  }
}
function time(files) {
  const S = {};
  for (const g of files.flatMap(lines)) {
    const s = S[g.set || g.opp] ||= { back: [], only: [], book: [], rest: [], all: [], games: [] };
    const inc = +(g.tc?.split('+')[1] || 0), own = [[], []];
    for (const r of moments({ moves: g.moves })) {
      const t = g.clk ? (r.i > 1 && g.clk[r.i - 2] != null && g.clk[r.i] != null ? g.clk[r.i - 2] - g.clk[r.i] + inc : null) : g.times[r.i] != null ? g.times[r.i] / 1000 : null;
      if (t == null || t < 0) continue;
      s[r.back ? 'back' : r.legal === 1 ? 'only' : r.i < 12 ? 'book' : 'rest'].push(t); s.all.push(t); own[r.side].push(t);
    }
    for (const x of own) if (x.length > 10) s.games.push(sd(x) / mean(x));
  }
  for (const [k, s] of Object.entries(S)) console.log(`${k}: ${s.all.length} replies | median s: takes back ${med(s.back) ?? '–'}, only move ${med(s.only) ?? '–'}, first six moves ${med(s.book) ?? '–'}, the rest ${med(s.rest) ?? '–'} | the rest, tenth to ninetieth percentile ${med(s.rest, 0.1)}-${med(s.rest, 0.9)}, longest ${Math.max(...s.all)} | sd over mean within a game ${s.games.length ? med(s.games).toFixed(2) : '–'}`);
}

const [mode, ...a] = process.argv[1]?.endsWith('opponent-review.mjs') ? process.argv.slice(2) : []; // strength.mjs imports `moments`
// When each opponent would have resigned in games played to the end, and what happened to those games. Every hold and every
// game counts here, whatever share of games it resigns in; the last figure has the share too.
function resign(files) {
  const S = {};
  for (const g of files.flatMap(lines)) {
    const [a, b] = g.set.includes(' v ') ? g.set.split(' v ') : [g.set, g.set], bots = /maia|person/.test(g.set) ? 'the networks' : 'opponents';
    for (const side of [0, 1]) {
      const id = g.set.includes(' v ') ? ((g.white === a) === (side === 0) ? a : b) : g.set, o = CAST.find((c) => c.id === id);
      if (!o?.resigns) continue;
      const s = S[`${id}, against ${bots}`] ||= { games: 0, lost: 0, would: 0, really: 0, saved: [], left: [], held: [], mated: 0 };
      const won = g.result === (side ? '0-1' : '1-0'), lost = g.result === (side ? '1-0' : '0-1'), down = [];
      s.games++; s.lost += lost;
      const pos = new Position(START_FEN);
      let first = null;
      for (let k = 0; k < g.moves.length; k++) {
        if (pos.side === side) {
          if ((side ? 1 : -1) * material(pos) >= (o.rating < 1700 ? 9 : 7)) first ??= k; else first = null;
          const at = (share) => givesUp({ ...o, resigns: share }, { id: `${g.id}.${side}`, fen: START_FEN, moves: g.moves.slice(0, k) }, { score: g.sc[k], move: g.moves[k] });
          if (first !== null && g.sc[k] != null && at(1)) {
            s.would++; if (!lost) s.saved.push(won ? 'won' : g.end); else s.left.push((g.moves.length - k) / 2);
            s.held.push((k - first) / 2); if (at(o.resigns)) s.really++;
            break;
          }
        }
        pos.make(pos.moveFromUci(g.moves[k]));
      }
    }
  }
  for (const [k, s] of Object.entries(S)) console.log(`${k}: ${s.games} games, lost ${s.lost} | resignable ${s.would}, saved if played on ${pct(s.saved.length, s.would)} (${Object.entries(s.saved.reduce((a, x) => (a[x] = (a[x] || 0) + 1, a), {})).map((x) => x.join(' ')).join(', ')}) | held on ${med(s.held)} moves, ${med(s.left)} left | resigns in ${pct(s.really, s.lost)} of lost games`);
}
function openings(files) {
  for (const f of files) {
    const c = {}, G = lines(f);
    for (const g of G) { const p = new Position(START_FEN), k = g.moves.slice(0, 5).map((u) => { const m = p.moveFromUci(u), san = p.san(m); p.make(m); return san; }).join(' '); c[k] = (c[k] || 0) + 1; }
    console.log(`${G[0].set}: ${Object.keys(c).length} different in ${G.length} | ${Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${n}`).join('; ')}`);
  }
}

if (mode === 'bots') await bots(a[0], +a[1] || 10, a[2]);
else if (mode === 'humans') await humans(a[0], +a[1], a.slice(2));
else if (mode === 'same') await same(a[0], a[1]);
else if (mode === 'ask') await ask(a[0], +a[1], a[2], a[3]);
else if (mode === 'pgn') pgn(...a);
else if (mode === 'score') await score(...a);
else if (mode === 'features') features(a);
else if (mode === 'judge') judge(a);
else if (mode === 'openings') openings(a);
else if (mode === 'resign') resign(a);
else if (mode === 'time') time(a);
else if (mode === 'report') await report(a);
else if (mode === 'tell') tell(...a);
if (mode) process.exit(0);
