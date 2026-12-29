// The live "Great move" bug, counted on people's games. Run from the repository root:
//   mkdir -p /tmp/scored && tar -xJf review/2026-12-opponents/scored.tar.xz -C /tmp/scored
//   node review/2026-12-29-competitors/great-move.mjs /tmp/scored/scored
// While a game is live, app.js scores a position before you move from it, so info[i] is never set and classify()
// can't see a capture or a check evasion. A reopened game works info out again (scored() in app.js).
// This labels every move both ways, with the scores already committed for these games.
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const at = (f) => import(pathToFileURL(`${process.cwd()}/src/${f}`).href);
const { inBook } = await at('engine.js'), { Position, START_FEN } = await at('chess.js'), { classify, moveInfo } = await at('review.js');
const dir = process.argv[2], rows = [];
for (const f of readdirSync(dir).filter((x) => /^\d.*\.jsonl$/.test(x)).sort()) {
  const t = { band: f.replace('.jsonl', ''), games: 0, sides: 0, live: 0, reopened: 0, false: 0, brilliantLive: 0, brilliantReopened: 0, sidesWithFalse: 0 };
  for (const line of readFileSync(`${dir}/${f}`, 'utf8').trim().split('\n')) {
    const r = JSON.parse(line), g = { moves: r.moves, evals: r.ev, best: r.best, second: r.sec, book: [], info: [] }, p = new Position(START_FEN), info = [], hit = [0, 0];
    if (r.moves.length < 20) continue;
    for (const u of g.moves) { const m = p.moveFromUci(u); info.push(moveInfo(p, m)); p.make(m); g.book[info.length] = await inBook(p); }
    for (let k = 1; k <= g.moves.length; k++) {
      const a = classify({ ...g, info: [] }, k)?.kind, b = classify({ ...g, info }, k)?.kind;
      if (a === 'great') { t.live++; if (b !== 'great') { t.false++; hit[k & 1]++; } }
      if (b === 'great') t.reopened++;
      if (a === 'brilliant') t.brilliantLive++;
      if (b === 'brilliant') t.brilliantReopened++;
    }
    t.games++; t.sides += 2; t.sidesWithFalse += !!hit[0] + !!hit[1];
  }
  if (t.games) rows.push({ ...t, 'false per side per game': +(t.false / t.sides).toFixed(2), 'false share of live': `${Math.round(100 * t.false / t.live)}%`, 'sides with one': `${Math.round(100 * t.sidesWithFalse / t.sides)}%` });
}
console.table(rows);
