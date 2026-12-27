// How an opponent's games against itself end: node review/2026-12-opponents/fixes/finish.mjs <bots .jsonl>...
// The median counts moves from the last time the winner went five pawns up to the mate.
import { readFileSync } from 'node:fs';
import { Position, VALUE, START_FEN } from '../../../src/chess.js';
for (const f of process.argv.slice(2)) {
  const won = [], ends = {};
  for (const l of readFileSync(f, 'utf8').trim().split('\n')) {
    const g = JSON.parse(l), p = new Position(START_FEN), since = [null, null];
    g.moves.forEach((u, k) => {
      p.make(p.moveFromUci(u));
      let b = 0;
      for (let t = 1; t <= 5; t++) b += VALUE[t] * (p.count[t] - p.count[8 | t]);
      for (const s of [0, 1]) if ((s ? -b : b) >= 5) since[s] ??= k; else since[s] = null;
    });
    ends[g.end] = (ends[g.end] || 0) + 1;
    const s = since[g.result === '1-0' ? 0 : 1];
    if (g.end === 'checkmate' && s !== null) won.push((g.moves.length - s) / 2);
  }
  won.sort((a, b) => a - b);
  console.log(`${f.split('/').at(-1).replace('.jsonl', '')}: ${Object.entries(ends).map(([k, n]) => `${k} ${n}`).join(', ')} | five pawns up to mate, median ${won[won.length >> 1]} moves of ${won.length}`);
}
