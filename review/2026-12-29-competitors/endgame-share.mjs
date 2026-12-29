// How often people's games reach the endings the app doesn't teach. Run from the repository root:
//   node review/2026-12-29-competitors/endgame-share.mjs /tmp/scored/scored      (unpacking: see great-move.mjs)
// ending: a move is played with at most two pieces (not pawns or kings) left in all. bare: one side has only its king and the
// other has a queen, a rook, a pawn or two bishops. "not won" counts those games that the stronger side didn't win.
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { Position, START_FEN } = await import(pathToFileURL(`${process.cwd()}/src/chess.js`).href);
const dir = process.argv[2], rows = [];
for (const f of readdirSync(dir).filter((x) => /^\d.*\.jsonl$/.test(x)).sort((a, b) => parseInt(a) - parseInt(b))) {
  const t = { band: f.replace('.jsonl', ''), games: 0, ending: 0, bare: 0, notWon: 0, thrown: 0 };
  for (const line of readFileSync(`${dir}/${f}`, 'utf8').trim().split('\n')) {
    const g = JSON.parse(line), p = new Position(START_FEN);
    if (g.moves.length < 20) continue;
    let ending = false, bare = null, thrown = false;
    g.moves.forEach((u, i) => {
      p.make(p.moveFromUci(u));
      const men = [[], []];
      for (const x of p.board) if (x) { const s = /[A-Z]/.test(LETTER(p, x)) ? 0 : 1, y = LETTER(p, x).toUpperCase(); if (y !== 'K') men[s].push(y); }
      const small = men.flat().filter((y) => y !== 'P').length <= 2;
      if (small && i < g.moves.length - 1) {
        ending = true;
        // from winning (+5 or better) to level (within 1) or worse in one move
        if (Math.abs(g.ev[i + 1]) >= 500 && Math.abs(g.ev[i + 1]) > Math.abs(g.ev[i + 2] ?? 1e9) && Math.abs(g.ev[i + 2]) <= 100) thrown = true;
      }
      if (bare === null) for (const s of [0, 1]) if (!men[s].length && (men[1 - s].some((y) => 'QRP'.includes(y)) || men[1 - s].filter((y) => y === 'B').length > 1)) bare = 1 - s;
    });
    t.games++; t.ending += ending; t.thrown += thrown;
    if (bare !== null) { t.bare++; t.notWon += g.result !== (bare ? '0-1' : '1-0'); }
  }
  rows.push({ ...t, 'reach an ending': `${Math.round(100 * t.ending / t.games)}%`, 'win thrown there': `${Math.round(100 * t.thrown / t.games)}%`, 'bare king': `${Math.round(100 * t.bare / t.games)}%` });
}
function LETTER(p, x) { const c = ' PNBRQK'[x & 7]; return (x >> 3) & 1 ? c.toLowerCase() : c; }
console.table(rows);
