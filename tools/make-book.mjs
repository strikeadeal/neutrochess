// Builds src/book.js from lichess-org/chess-openings (CC0): every named line as UCI moves, capped at CAP plies,
// prefixes dropped. UCI because the worker replays it on first use, and moveFromSan costs 10x more.
// Dev-only:  git clone https://github.com/lichess-org/chess-openings /tmp/co && node tools/make-book.mjs /tmp/co 16 src/book.js
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Position } from '../src/chess.js';
const dir = process.argv[2], CAP = +process.argv[3] || 16, out = process.argv[4];
let lines = [];
for (const f of 'abcde') for (const row of readFileSync(`${dir}/${f}.tsv`, 'utf8').trim().split('\n').slice(1)) {
  const sans = row.split('\t')[2].replace(/\d+\.\s*/g, '').trim().split(/\s+/).slice(0, CAP);
  const p = new Position(), ucis = [];
  for (const s of sans) { const m = p.moveFromSan(s); if (!m) throw new Error('bad ' + row); ucis.push(p.uci(m)); p.make(m); }
  lines.push(ucis.join(' '));
}
lines = [...new Set(lines)].sort();
const keep = lines.filter((l, i) => !(lines[i + 1] && lines[i + 1].startsWith(l + ' ')));
const keys = new Set();
for (const l of keep) { const p = new Position(); for (const s of l.split(' ')) { p.make(p.moveFromUci(s)); keys.add(p.hlo + ',' + p.hhi); } }
const text = keep.join('\n');
console.log(`cap ${CAP}: ${keep.length} lines, ${keys.size} positions, ${text.length} B, gzip ${gzipSync(text).length} B`);
if (out) writeFileSync(out, `// Opening book: every named line in lichess-org/chess-openings (CC0 1.0, public domain), first ${CAP} plies as
// UCI, lines that are a prefix of another dropped. Built by tools/make-book.mjs. Used by the post-game review (DECISIONS §19).
export const BOOK = \`${text}\`;
`);
