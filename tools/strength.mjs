// Dev-only (not shipped, not run in CI): how strong the computer opponents are against people (review/2026-12-strength).
// A player is one of:
//   tomasz            an opponent as the app plays it: src/engine.js, its style, its repertoire
//   tomasz@babd7f6    the same opponent on another commit's engine (101ea79 is the last with the house engine)
//   coach:tomasz      Bea at his setting: no style
//   maia1 maia5 maia9 the networks behind those Lichess accounts, their likeliest move
//   person:1300       a move drawn from Maia-2's chances for a player of that rating
//   uci:1320          the referee engine at that UCI_Elo
//   node tools/strength.mjs match <a> <b> <games>          full games, colours alternating, one JSON line each
//   node tools/strength.mjs same <player> <games.jsonl>    the player's move in every position from ply 16 (`alt`, for opponent-review.mjs score)
//   node tools/strength.mjs scores <file.jsonl>...         each pair's result, with a 95% interval
//   node tools/strength.mjs slim <file.jsonl>...           the results without the moves, small enough to keep (scores and rate read them)
//   node tools/strength.mjs rate <file.jsonl>...           ratings from every game with a rated bot in it, and from the chain below them
//   node tools/strength.mjs errors <scored.jsonl>...       mistakes against people's in the same positions, resampled by game
//   node tools/strength.mjs against <a.jsonl> <b.jsonl>    two builds in the same positions: the difference, resampled by game
//   node tools/strength.mjs kinds <scored.jsonl>...        what the mistakes were, the player's and people's, per 100 moves
//   node tools/strength.mjs equal <scored.jsonl>...        the rating where people slip as much as the player does
//   node tools/strength.mjs mix <opponent> <games.jsonl>   the share of its replies that are quick, and that are close (opponents.js thinkMs), in 60 games
//   node tools/strength.mjs patterns <player> <games>...   its games in the form `calibrate.mjs patterns` reads
// SEED (1), AT (games at once, 6), TUNE='{"5":{"temp":120}}' as in opponent-review.mjs. MAIA=<python with maia2 and onnxruntime>,
// MAIA1=<dir of maia-1100/1500/1900.onnx>, MAIA2=<dir of Maia-2's weights>. REFEREE (/usr/games/stockfish) for uci:.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Position, START_FEN } from '../src/chess.js';
import * as now from '../src/engine.js';
import { OPPONENTS, STORY_CAST } from '../src/opponents.js';
import { winChance } from '../src/review.js';
import { nodeEngine } from './sf-node.mjs';
import { moments } from './opponent-review.mjs';

const CAST = [...OPPONENTS, ...STORY_CAST], SEED = +(process.env.SEED || 1), AT = +(process.env.AT || 6);
const print = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const lines = (f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

// ---- players: (slot) => async (moves, game id) => { move, how }
const builds = new Map();
async function build(rev) {
  if (!rev) return now;
  if (!builds.has(rev)) {
    const dir = mkdtempSync(join(tmpdir(), 'build-')), all = execFileSync('git', ['ls-tree', '--name-only', rev, 'src/'], { encoding: 'utf8' }).split('\n');
    for (const f of ['engine.js', 'chess.js', 'book.js', 'repertoire.js', 'repertoire-data.js', 'opponents.js']) if (all.includes('src/' + f)) writeFileSync(join(dir, f), execFileSync('git', ['show', `${rev}:src/${f}`]));
    const m = await import(join(dir, 'engine.js'));
    const { OPPONENTS: a, STORY_CAST: b = [] } = await import(join(dir, 'opponents.js')); // with the habits it had then
    builds.set(rev, { ...m, cast: [...a, ...b], ...!m.Engine && { Position: (await import(join(dir, 'chess.js'))).Position } });
  }
  return builds.get(rev);
}
let maia = null, asked = 0;
const waiting = new Map();
function askMaia(who, moves) {
  if (!maia) {
    maia = spawn(process.env.MAIA || 'python3', ['-I', new URL('../review/2026-12-strength/maia-player.py', import.meta.url).pathname, process.env.MAIA1, process.env.MAIA2, String(SEED)], { stdio: ['pipe', 'pipe', 'inherit'] });
    maia.on('exit', (c) => { if (c) { console.error('maia-player.py stopped'); process.exit(1); } });
    let buf = '';
    maia.stdout.on('data', (d) => { buf += d; const l = buf.split('\n'); buf = l.pop(); for (const x of l) { const r = JSON.parse(x); waiting.get(r.id)(r.move); waiting.delete(r.id); } });
  }
  return new Promise((r) => { waiting.set(++asked, r); maia.stdin.write(JSON.stringify({ id: asked, who, moves }) + '\n'); });
}
function uci(elo) { // the option picks its move at depth 1 at 1320 and 3 at 1700, whatever the time, so depth 6 is the same player
  const p = spawn(process.env.REFEREE || '/usr/games/stockfish'), send = (s) => p.stdin.write(s + '\n');
  let buf = '', done = null, last = null;
  p.stdout.on('data', (d) => { buf += d; const l = buf.split('\n'); buf = l.pop(); for (const x of l) if (x.startsWith('bestmove')) done(x.split(' ')[1]); });
  send('setoption name UCI_LimitStrength value true'); send(`setoption name UCI_Elo value ${elo}`);
  return (moves, game) => new Promise((r) => { done = (move) => r({ move, how: 'u' }); if (game !== last) { send('ucinewgame'); last = game; } send(`position startpos${moves.length ? ' moves ' + moves.join(' ') : ''}`); send('go depth 6'); });
}
async function player(spec) {
  if (/^(maia\d|person:\d+)$/.test(spec)) return () => async (moves) => ({ move: await askMaia(spec, moves), how: 'm' });
  if (spec.startsWith('uci:')) return () => uci(+spec.slice(4));
  const [name, rev] = spec.split('@'), coach = name.startsWith('coach:'), o = CAST.find((c) => c.id === name.replace('coach:', '')), m = await build(rev);
  if (!o) throw new Error('no player ' + spec);
  if (!rev) for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || '{}'))) Object.assign(m.levelOf(/^\d+$/.test(k) ? +k : k), v);
  m.seedRandom(SEED * 7919 + [...spec].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
  const style = coach ? undefined : (m.cast || CAST).find((c) => c.id === o.id)?.style;
  if (!m.Engine) { // the house engine keeps one table for all games, so it takes them one at a time (AT=1)
    let last = null;
    return () => async (moves, game) => { if (game !== last) { m.clearMemory(); last = game; } const p = new m.Position(START_FEN); for (const u of moves) p.make(p.moveFromUci(u)); return { move: p.uci(m.think(p, m.levelOf(o.level), style).move), how: 's' }; };
  }
  return () => { const e = nodeEngine(m.Engine); return async (moves, game) => { const r = await e.request({ game, fen: START_FEN, moves, opts: { level: o.level, style } }); return { move: r.move, how: r.book ? 'b' : r.blunder ? 't' : 's', score: r.score }; }; };
}

async function match(a, b, games) {
  const P = [await player(a), await player(b)];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(AT, games) }, async () => {
    const me = P.map((p) => p());
    for (let g; (g = next++) < games;) {
      const pos = new Position(START_FEN), moves = [], how = [], sc = [], side = g % 2; // even games: a has White
      let st = null;
      while (!(st = pos.status()) && moves.length < 400) {
        const p = pos.side ^ side, r = await me[p](moves, `${SEED}.${g}.${p}`), m = pos.moveFromUci(r.move);
        if (!m) throw new Error(`${[a, b][p]} played ${r.move} in ${pos.fen()}`);
        moves.push(r.move); how.push(r.how); sc.push(r.score ?? null); pos.make(m);
      }
      print({ set: `${a} v ${b}`, id: `${SEED}.${g}`, moves, how: how.join(''), sc, end: st?.reason || 'length', result: st?.result || '1/2-1/2', white: side ? b : a });
    }
  }));
}
async function same(spec, file) {
  const P = await player(spec), G = lines(file), out = [];
  let next = 0, shown = 0;
  await Promise.all(Array.from({ length: AT }, async () => {
    const p = P();
    for (let i; (i = next++) < G.length;) {
      const g = G[i], alt = [], how = [];
      const one = async (k) => { const r = await p(g.moves.slice(0, k), `${SEED}.${g.id}.${k & 1}`); if (r.how !== 'b') { alt[k] = r.move; how[k] = r.how; } };
      const ks = g.moves.map((_, k) => k).filter((k) => k >= 16);
      if (/^maia|^person/.test(spec)) await Promise.all(ks.map(one)); else for (const k of ks) await one(k);
      out[i] = { ...g, set: `${spec} in ${g.set}`, player: spec, band: g.set, seed: SEED, alt, how };
      while (out[shown]) { print(out[shown]); out[shown++] = 1; }
    }
  }));
}

async function mix(id, file) {
  const o = CAST.find((x) => x.id === id), e = nodeEngine();
  let n = 0, quick = 0, close = 0;
  for (const g of lines(file).slice(0, 60)) for (let i = +(g.white !== id); i < g.moves.length; i += 2) {
    const r = await e.request({ game: g.id, fen: START_FEN, moves: g.moves.slice(0, i), opts: { level: o.level, style: o.style } });
    n++; if (r.quick) quick++; else if (r.close) close++;
  }
  console.log(`${id}: ${n} replies, quick ${(100 * quick / n).toFixed(0)}%, close ${(100 * close / n).toFixed(0)}%`);
}

// ---- results
const pts = (g, who) => (g.result === '1/2-1/2' ? 0.5 : +((g.result === '1-0') === (g.white === who)));
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const E = (d) => 1 / (1 + 10 ** (-d / 400)), elo = (s) => -400 * Math.log10(1 / s - 1);
let rs = 1; const rand = () => (rs = (rs * 48271) % 2147483647) / 2147483647; // fixed, so a table comes out the same each time
const range = (v) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return [s[Math.floor(0.025 * s.length)], s[Math.ceil(0.975 * s.length) - 1]]; };
function pairs(files) {
  const S = new Map();
  for (const g of files.flatMap(lines)) { const [a, b] = g.set.split(' v '); if (!S.has(g.set)) S.set(g.set, { a, b, p: [], len: 0 }); const s = S.get(g.set); s.p.push(pts(g, a)); s.len += (g.plies ?? g.moves.length) / 2; }
  return [...S.values()];
}
function scores(files) {
  for (const { a, b, p, len } of pairs(files)) {
    const s = mean(p), h = 1.96 * Math.sqrt(mean(p.map((x) => (x - s) ** 2)) / p.length), c = (x) => p.filter((y) => y === x).length;
    console.log(`${a} v ${b}: ${p.length} games +${c(1)} =${c(0.5)} -${c(0)}  ${(100 * s).toFixed(1)}% ±${(100 * h).toFixed(1)}, ${Math.round(elo(s))} points (${Math.round(elo(s - h))} to ${Math.round(elo(s + h))}), ${(len / p.length).toFixed(0)} moves a game`);
  }
}
// What each rated bot has earned on Lichess rapid, January 2025 and December 2026 averaged (METHOD.md); everyone else is free.
const RATED = { maia1: 1510, maia5: 1620, maia9: 1715 };
function solve(P) { // the likeliest ratings: each step moves one player to where its expected points meet its points
  const R = { ...RATED }, who = [...new Set(P.flatMap((x) => [x.a, x.b]))].filter((w) => !(w in RATED));
  for (const w of who) R[w] = 1500;
  for (let i = 0; i < 400; i++) for (const w of who) {
    let got = 0, want = 0, slope = 0;
    for (const x of P) if (x.a === w || x.b === w) { const e = E(R[w] - R[x.a === w ? x.b : x.a]), s = x.a === w ? x.s : x.n - x.s; got += s; want += x.n * e; slope += x.n * e * (1 - e); }
    R[w] += Math.max(-100, Math.min(100, (got - want) / (slope * Math.LN10 / 400 + 1e-9)));
  }
  return R;
}
function rate(files) {
  const S = pairs(files), sum = (f) => S.map((x) => ({ a: x.a, b: x.b, n: x.p.length, s: f(x.p).reduce((a, c) => a + c, 0) })), R = solve(sum((p) => p));
  const boot = Array.from({ length: 200 }, () => solve(sum((p) => p.map(() => p[Math.floor(rand() * p.length)]))));
  for (const w of Object.keys(R).sort((a, b) => R[a] - R[b])) { const [lo, hi] = range(boot.map((r) => r[w])); console.log(`${w}: ${Math.round(R[w])}${w in RATED ? ' (given)' : ` (${Math.round(lo)} to ${Math.round(hi)})`}`); }
  for (const w of Object.keys(R)) if (w.includes('@') && w.split('@')[0] in R) { const u = w.split('@')[0]; console.log(`${u} since ${w.split('@')[1]}: ${Math.round(R[u] - R[w])} (${range(boot.map((r) => r[u] - r[w])).map(Math.round).join(' to ')})`); }
  console.log('fit:', S.map((x) => `${x.a} v ${x.b} ${(100 * mean(x.p)).toFixed(0)}% (${(100 * E(R[x.a] - R[x.b])).toFixed(0)}%)`).join(', '));
}

// ---- mistakes, counted as opponent-review.mjs judge does: from ply 16, with more than 15% winning chance left
const chance = (cp) => 50 + 50 * winChance(cp);
function losses(g) { // [the player's loss, the person's] in every position both answered
  const wc = g.ev.map(chance), out = [];
  for (let k = 16; k < g.moves.length; k++) if (g.sec[k] != null && wc[k] > 15 && (!g.alt || g.aev[k] != null)) out.push([g.alt ? Math.max(0, wc[k] - chance(g.aev[k])) : null, Math.max(0, wc[k] - (100 - wc[k + 1])), k]);
  return out;
}
const M = { 'lose 15+': (x) => +(x >= 15) * 100, 'lose 30+': (x) => +(x >= 30) * 100, 'average loss': (x) => x };
const byGame = (G) => { const m = new Map(); for (const g of G) { const k = g.id; m.set(k, [...(m.get(k) || []), ...losses(g)]); } return [...m.values()]; }; // seeds of one game stay together
const total = (B, f, i) => { let s = 0, n = 0; for (const g of B) for (const x of g) { s += f(x[i]); n++; } return s / n; };
const redraw = (B) => B.map(() => B[Math.floor(rand() * B.length)]);
const fmt = (v, [a, b]) => `${v.toFixed(1)} (${a.toFixed(1)}–${b.toFixed(1)})`;
function errors(files) {
  const S = new Map();
  for (const g of files.flatMap(lines)) S.set(g.set, [...(S.get(g.set) || []), g]);
  for (const [k, G] of S) {
    const B = byGame(G), boot = Array.from({ length: 1000 }, () => redraw(B)), alt = !!G[0].alt;
    console.log(`${k}: ${B.length} games, ${B.flat().length} moves | ` + Object.entries(M).map(([n, f]) => `${n} ${alt ? fmt(total(B, f, 0), range(boot.map((b) => total(b, f, 0)))) + ', people ' : ''}${fmt(total(B, f, 1), range(boot.map((b) => total(b, f, 1))))}`).join(' | '));
  }
}
function against(a, b) {
  const A = new Map(), put = (f, i) => { for (const g of lines(f)) { const e = A.get(g.id) || [[], []]; e[i].push(...losses(g)); A.set(g.id, e); } };
  put(a, 0); put(b, 1);
  const G = [...A.values()].filter((e) => e[0].length && e[1].length), at = (B, i) => B.map((e) => e[i]);
  for (const [n, f] of Object.entries(M)) { const d = (B) => total(at(B, 1), f, 0) - total(at(B, 0), f, 0); console.log(`${n}: ${total(at(G, 0), f, 0).toFixed(2)} then ${total(at(G, 1), f, 0).toFixed(2)}, difference ${d(G).toFixed(2)} (${range(Array.from({ length: 1000 }, () => d(redraw(G)))).map((x) => x.toFixed(2)).join(' to ')}) over ${G.length} games`); }
}
// The player's rate over people's, band by band, falls as a straight line in log terms when the rating falls: where it is 1,
// the player slips as often as people do. Fitted over every band given. With all three rated networks among the files, the
// average loss is also read off a line through what those three get against what they have earned.
// ponytail: that line is taken as exact, so its range is a little too narrow; redraw the networks too if it ever decides anything.
function equal(files) {
  const S = new Map(), got = {};
  for (const g of files.flatMap(lines)) { const s = S.get(g.player) || new Map(); s.set(g.band, [...(s.get(g.band) || []), g]); S.set(g.player, s); }
  const fit = (p) => { const mx = mean(p.map((x) => x[0])), my = mean(p.map((x) => x[1])), k = p.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / p.reduce((a, [x]) => a + (x - mx) ** 2, 0); return [k, my - k * mx]; };
  for (const [who, bands] of S) {
    if (bands.size < 3) continue; // too few to fit a line
    const B = [...bands].map(([b, G]) => [mean(b.split('-').map(Number)), byGame(G)]).sort((a, b) => a[0] - b[0]);
    const at = (D, f) => { const [k, c] = fit(D.map(([r, g]) => [r, Math.log(total(g, f, 0) / total(g, f, 1))])); return -c / k; };
    for (const [n, f] of Object.entries(M)) {
      const v = [at(B, f), ...range(Array.from({ length: 400 }, () => at(B.map(([r, g]) => [r, redraw(g)]), f)))];
      if (n === 'average loss') got[who] = v;
      console.log(`${who}, ${n}: people of ${Math.round(v[0])} (${v.slice(1).map(Math.round).join('–')}) | ` + B.map(([r, g]) => `${r.toFixed(0)}: ${total(g, f, 0).toFixed(1)} v ${total(g, f, 1).toFixed(1)}`).join(', '));
    }
  }
  if (!Object.keys(RATED).every((m) => got[m])) return;
  const [k, c] = fit(Object.entries(RATED).map(([m, r]) => [got[m][0], r]));
  for (const [who, v] of Object.entries(got)) console.log(`${who}, average loss set by the three networks: ${v.map((x) => Math.round(k * x + c)).join(' ').replace(/ (\S+) (\S+)$/, ' ($1–$2)')}${who in RATED ? `, earned ${RATED[who]}` : ''}`);
}

// Each move that loses 15 points or more, by the first of these that fits, read from the board.
function kindOf(r, before, after) {
  if (r.mate === false) return 'missed mate in one';
  if (r.back === false || r.free === false) return 'left a free piece';
  if (r.hang === 'put' || r.hang === 'took') return 'put a piece where it is lost';
  if (r.hang) return 'forgot a piece under attack';
  return before >= 60 && after >= 40 ? 'missed a win further ahead' : 'missed the reply further ahead';
}
const KINDS = ['missed mate in one', 'left a free piece', 'put a piece where it is lost', 'forgot a piece under attack', 'missed a win further ahead', 'missed the reply further ahead'];
function kinds(files) {
  const S = new Map();
  for (const g of files.flatMap(lines)) for (const [name, alt] of g.alt ? [[g.set, g.alt], [`${g.band}: the people`, g.moves.map((u, k) => g.alt[k] && u)]] : [[g.set, g.moves]]) {
    const L = losses(g), was = new Map(moments({ ...g, alt }).map((r) => [r.i, r])), me = alt === g.alt ? 0 : 1;
    const row = L.map((x) => [x[me] >= 15 ? kindOf(was.get(x[2]), chance(g.ev[x[2]]), chance(g.ev[x[2]]) - x[me]) : null]);
    if (!S.has(name)) S.set(name, new Map());
    S.get(name).set(g.id, [...(S.get(name).get(g.id) || []), ...row]);
  }
  for (const [name, m] of S) { const B = [...m.values()], boot = Array.from({ length: 1000 }, () => redraw(B)); console.log(`${name}, per 100 of ${B.flat().length} moves: ` + KINDS.map((k) => { const f = (x) => +(x === k) * 100; return `${k} ${total(B, f, 0).toFixed(2)} (${range(boot.map((b) => total(b, f, 0))).map((v) => v.toFixed(2)).join('–')})`; }).join(' | ')); }
}

const [mode, ...a] = process.argv.slice(2);
if (mode === 'slim') for (const g of a.flatMap(lines)) print({ set: g.set, id: g.id, plies: g.moves.length, end: g.end, result: g.result, white: g.white });
else if (mode === 'patterns') for (const g of a.slice(1).flatMap(lines)) print({ level: a[0], white: g.white === a[0], moves: g.moves, how: Object.fromEntries([...g.how].map((h, i) => [i, { tunnel: h === 't' }])) });
else if (mode === 'mix') await mix(a[0], a[1]);
else if (mode === 'match') await match(a[0], a[1], +a[2]);
else if (mode === 'same') await same(a[0], a[1]);
else if (mode === 'scores') scores(a);
else if (mode === 'rate') rate(a);
else if (mode === 'errors') errors(a);
else if (mode === 'against') against(a[0], a[1]);
else if (mode === 'kinds') kinds(a);
else if (mode === 'equal') equal(a);
if (mode) process.exit(0);
