// Two checks behind rank 5 (DECISIONS.md#resigns), printed in 5/FIXES.txt, from the repository root:
//   node review/2026-12-opponents/fixes/resign-checks.mjs rules <dir>     stricter rules, on 5/results.tar.xz unpacked into <dir>
//   node review/2026-12-opponents/fixes/resign-checks.mjs people <dir>    people as far behind, on people's games as <band>.jsonl from ../reproduce.sh
import { readFileSync, readdirSync } from 'node:fs';
import { Position, START_FEN, VALUE } from '../../../src/chess.js';
import { OPPONENTS, STORY_CAST } from '../../../src/opponents.js';

const [mode, dir] = process.argv.slice(2), read = (f) => readFileSync(`${dir}/${f}`, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
// Every turn at which `side` has been `down` pawns behind for four of its turns in a row.
function* behind(moves, side, down) {
  const p = new Position(START_FEN), men = (s, a, b) => { let n = 0; for (let t = a; t <= b; t++) n += p.count[s << 3 | t]; return n; };
  let run = 0;
  for (let k = 0; k < moves.length; k++) {
    if (p.side === side) {
      let v = 0;
      for (let t = 1; t <= 5; t++) v += VALUE[t] * (p.count[t] - p.count[8 | t]);
      const d = side ? v : -v;
      run = d >= down ? run + 1 : 0;
      if (run >= 4) yield { k, d, pieces: men(side, 2, 5), theirPawns: men(side ^ 1, 1, 1), choices: p.legalMoves().length };
    }
    p.make(p.moveFromUci(moves[k]));
  }
}
if (mode === 'rules') {
  const RULES = { 'as built, four turns': () => 1, 'a piece left': (x) => x.pieces >= 1, 'two pieces left': (x) => x.pieces >= 2, '8 moves to choose from': (x) => x.choices >= 8, '12 moves to choose from': (x) => x.choices >= 12,
    '11 pawns down': (x) => x.d >= 11, '13 pawns down': (x) => x.d >= 13, '11 down and a piece left': (x) => x.d >= 11 && x.pieces >= 1, 'its score at -1000': (x) => x.sc <= -1000, 'by move 40': (x) => x.k <= 80, 'you have two pawns': (x) => x.theirPawns >= 2 };
  const T = {};
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.jsonl'))) for (const g of read(f)) for (const side of [0, 1]) {
    const [a, b] = g.set.split(' v '), o = [...OPPONENTS, ...STORY_CAST].find((c) => c.id === ((g.white === a) === (side === 0) ? a : b));
    if (!o?.resigns) continue;
    const lost = g.result === (side ? '1-0' : '0-1'), at = [...behind(g.moves, side, o.rating < 1700 ? 9 : 7)].map((x) => ({ ...x, sc: g.sc[x.k] })).filter((x) => x.sc != null && x.sc <= -700);
    for (const r in RULES) if (at.some(RULES[r])) { const t = T[`${f.includes('maia') ? 'the networks' : 'its equal'}, ${r}`] ||= [0, 0]; t[0]++; if (!lost) t[1]++; }
  }
  for (const [k, [n, s]] of Object.entries(T).sort()) console.log(`against ${k}: ${s} of ${n} saved, ${(100 * s / n).toFixed(1)}%`);
} else for (const band of ['800-999', '1000-1199', '1200-1399', '1400-1599', '1650-1849', '1900-2099', '2150-2349']) {
  let n = 0, games = 0; const saved = {};
  for (const g of read(`${band}.jsonl`)) for (const side of [0, 1]) {
    games += !side;
    if (behind(g.moves, side, +band.split('-')[0] < 1400 ? 9 : 7).next().done) continue;
    n++;
    if (g.result !== (side ? '1-0' : '0-1')) { const how = `${g.result === '1/2-1/2' ? 'drew' : 'won'}, ${g.end}`; saved[how] = (saved[how] || 0) + 1; }
  }
  console.log(`people ${band}: ${games} games, ${n} times as far behind, saved ${Object.values(saved).reduce((a, b) => a + b, 0)} (${Object.entries(saved).map((x) => x.join(' ')).join('; ')})`);
}
