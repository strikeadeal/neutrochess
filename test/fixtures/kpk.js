// The truth about king and pawn against king, by brute force, for test/endings.test.mjs: kpk()(stm, wk, bk, p) says whether White, who has
// the pawn, wins with best play. stm: 0 White to move, 1 Black. Squares 0 (a1) to 63 (h8). It finds 124,960 wins in the 163,328 legal
// positions with White to move.
const kd = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
const nb = Array.from({ length: 64 }, (_, s) => Array.from({ length: 64 }, (_, t) => t).filter((t) => t !== s && kd(s, t) === 1));
const pa = (p) => [(p & 7) && p + 7, (p & 7) < 7 && p + 9].filter((x) => x && x < 64);
export function kpk() {
  const W = new Uint8Array(1 << 19), ix = (stm, wk, bk, p) => stm << 18 | wk << 12 | bk << 6 | p, ok = (wk, bk, p) => wk !== bk && wk !== p && bk !== p && kd(wk, bk) > 1;
  const slide = (from, to, block) => { const df = Math.sign((to & 7) - (from & 7)), dr = Math.sign((to >> 3) - (from >> 3)); if (!((from & 7) === (to & 7) || (from >> 3) === (to >> 3) || Math.abs((to & 7) - (from & 7)) === Math.abs((to >> 3) - (from >> 3)))) return false; for (let s = from + df + 8 * dr; s !== to; s += df + 8 * dr) if (s === block) return false; return true; };
  const queens = (wk, bk, p) => { // p on the 7th, White to move: does queening (or a rook) win? not taken, not stalemate
    const q = p + 8; if (q === wk || q === bk) return false;
    if (kd(bk, q) === 1 && kd(wk, q) > 1) return false;
    for (const rook of [0, 1]) { const att = (s) => (rook ? ((s & 7) === (q & 7) || s >> 3 === q >> 3) && slide(q, s, wk) : slide(q, s, wk)); if (att(bk) || nb[bk].some((t) => t !== wk && kd(t, wk) > 1 && t !== q && !att(t)) || (nb[bk].includes(q) && kd(wk, q) > 1)) return true; }
    return false; };
  for (let ch = true; ch;) { ch = false;
    for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let p = 8; p < 56; p++) { if (!ok(wk, bk, p)) continue;
      const w = ix(0, wk, bk, p), b = ix(1, wk, bk, p);
      if (!W[w] && !pa(p).includes(bk)) { let win = nb[wk].some((t) => ok(t, bk, p) && W[ix(1, t, bk, p)]);
        if (!win && p < 48 && p + 8 !== wk && p + 8 !== bk) win = !!W[ix(1, wk, bk, p + 8)] || (p < 16 && p + 16 !== wk && p + 16 !== bk && !!W[ix(1, wk, bk, p + 16)]);
        if (!win && p >= 48) win = queens(wk, bk, p);
        if (win) { W[w] = 1; ch = true; } }
      if (!W[b]) { const ms = nb[bk].filter((t) => kd(t, wk) > 1 && !pa(p).includes(t)); if (ms.length && ms.every((t) => t !== p && W[ix(0, wk, t, p)])) { W[b] = 1; ch = true; } } } }
  return (stm, wk, bk, p) => !!W[ix(stm, wk, bk, p)]; }
export const legalKpk = (stm, wk, bk, p) => wk !== bk && wk !== p && bk !== p && kd(wk, bk) > 1 && !(stm === 0 && pa(p).includes(bk));
export const fenOf = (stm, wk, bk, p) => { let s = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const q = r * 8 + f, c = q === wk ? 'K' : q === bk ? 'k' : q === p ? 'P' : ''; if (c) { s += (e || '') + c; e = 0; } else e++; } s += (e || '') + (r ? '/' : ''); } return `${s} ${stm ? 'b' : 'w'} - - 0 1`; };
