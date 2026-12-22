// The coach's reasons, measured on real moves (DECISIONS.md#coach-reasons, review/coach/README.md). Development only.
//   node tools/explain-set.mjs pick games.jsonl out.json [--seed=1] [--n=150] [--skip=set.json,…]   choose moves from analysed games
//   node tools/explain-set.mjs run set.json [out.json]        what the coach says of each, and the counts by kind
//   node tools/explain-set.mjs all games.jsonl out.jsonl      what it says of every move in the games, for tools/explain-check.py
// games.jsonl: a line per game, { id, set (the rating band), moves (UCI), evals, best, second, book, pv, alt }, one entry
// per position, as Engine's `analyse` answers: the same engine and budget as the app.
import { readFileSync, writeFileSync } from 'node:fs';
import { Position, START_FEN, KING, PAWN } from '../src/chess.js';
import { classify, moveInfo } from '../src/review.js';
import { explain } from '../src/explain.js';

const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'], GOOD = ['brilliant', 'great', 'best', 'excellent', 'good', 'book'];
const lines = (f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

// Every move of the games with a label, as a self-contained row: the position one move earlier, that move, and the lines.
export function* moments(games) {
  for (const g of games) {
    const p = new Position(START_FEN), info = [];
    let prev = null;
    for (let k = 1; k <= g.moves.length; k++) {
      const m = p.moveFromUci(g.moves[k - 1]);
      info[k - 1] = moveInfo(p, m);
      const c = classify({ ...g, info }, k), fen = p.fen();
      if (c && g.pv[k - 1].length) {
        const pieces = p.board.filter((x) => x && ![PAWN, KING].includes(x & 7)).length;
        yield { id: `${g.id}:${k}`, set: g.set, side: p.side ? 'b' : 'w', phase: pieces <= 6 ? 'endgame' : k <= 24 ? 'opening' : 'middlegame', kind: c.kind,
          from: prev, last: g.moves[k - 2] ?? null, fen, move: g.moves[k - 1], san: p.san(m), before: g.evals[k - 1], now: g.evals[k], best: g.pv[k - 1], reply: g.pv[k], alt: g.alt[k - 1] };
      }
      prev = fen;
      p.make(m);
    }
  }
}
// What the coach says of a row, with the move before it on the board's record, as in a game.
export function comment(r) {
  const pos = new Position(r.from || r.fen);
  if (r.from) pos.make(pos.moveFromUci(r.last));
  return explain(pos, { move: r.move, kind: r.kind, before: r.before, now: r.now, best: r.best, reply: r.reply, alt: r.alt });
}
export function tally(rows) {
  const t = {};
  for (const { kind, says } of rows) { const g = t[BAD.includes(kind) ? kind : 'good moves'] ??= { moves: 0, reason: 0, fact: 0, none: 0, quiet: 0 }; g.moves++; g[says?.sort ?? 'quiet']++; }
  return t;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, input, output] = process.argv.slice(2).filter((a) => !a.startsWith('--')), opt = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
  if (cmd === 'pick') {
    // Two in three are errors, evenly by kind; each third by phase; colours level; then as even as can be over the rating bands.
    let s = +opt('seed', 1) >>> 0;
    const rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const n = +opt('n', 150), used = new Set(opt('skip', '').split(',').filter(Boolean).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')).map((r) => r.id)));
    const pool = [...moments(lines(input))].filter((r) => !used.has(r.id)).map((r) => ({ r, x: rand() })).sort((a, b) => a.x - b.x).map(({ r }) => r);
    const out = [], count = {}, bump = (k) => { count[k] = (count[k] || 0) + 1; }, games = new Set();
    for (let i = 0; i < n; i++) {
      const phase = ['opening', 'middlegame', 'endgame'][i % 3], side = 'wb'[Math.floor(i / 3) % 2], g = Math.floor(i / 6);
      const kinds = g % 3 < 2 ? [BAD[(g - Math.floor(g / 3)) % 4]] : GOOD;
      const fit = pool.filter((r) => r.phase === phase && r.side === side && kinds.includes(r.kind) && !games.has(r.id.split(':')[0]));
      const pick = (fit.length ? fit : pool.filter((r) => r.phase === phase && r.side === side && kinds.includes(r.kind) && !out.includes(r))).sort((a, b) => (count[a.set] || 0) - (count[b.set] || 0))[0];
      if (!pick) continue;
      out.push(pick); bump(pick.set); games.add(pick.id.split(':')[0]);
    }
    writeFileSync(output, `[\n${out.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
    const by = (k) => out.reduce((a, r) => ({ ...a, [r[k]]: (a[r[k]] || 0) + 1 }), {});
    console.log(out.length, 'moves', by('phase'), by('side'), by('kind'), by('set'));
  } else if (cmd === 'run') {
    const rows = JSON.parse(readFileSync(input, 'utf8')).map((r) => ({ ...r, says: comment(r) }));
    console.table(tally(rows));
    if (output) writeFileSync(output, `[\n${rows.map(({ id, fen, san, kind, says }) => JSON.stringify({ id, fen, san, kind, sort: says?.sort ?? 'quiet', how: says?.how ?? null, why: says?.why ?? '', better: says?.better ?? '', habit: says?.habit ?? null })).join(',\n')}\n]\n`);
  } else if (cmd === 'all') {
    const rows = [...moments(lines(input))].map((r) => ({ ...r, says: comment(r) }));
    console.table(tally(rows));
    writeFileSync(output, rows.filter((r) => r.says).map(({ says, ...r }) => JSON.stringify({ ...r, ...says })).join('\n') + '\n');
  } else console.log('usage: see the top of this file');
}
