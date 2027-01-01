// Dev-only: works out src/method-data.js (DECISIONS.md#endings). For each ending it takes the moves src/method.js teaches,
// plays them against every defence, and writes how many moves the goal is away at most.
//   node tools/make-method.mjs
import { writeFileSync } from 'node:fs';
import { METHODS, SIZE, slot, gap, X, Y } from '../src/method.js';

const ALL = Array.from({ length: 64 }, (_, s) => s), id = (a, b, k) => a << 12 | b << 6 | k;
// { S: moves to the goal with you to move, or -1; A: the same once you've moved; positions: [[id, moves]] }
export function solve(kind) {
  const G = METHODS[kind], S = new Int16Array(1 << 18).fill(-1), A = new Int16Array(1 << 18).fill(-1), positions = [], after = new Map(), pawn = kind === 'pawn';
  for (const a of ALL) for (const b of pawn ? ALL.filter((s) => X(s) === 4 && Y(s) > 0 && Y(s) < 7) : ALL) for (const k of ALL) {
    if (a === b || a === k || b === k || (kind !== 'rooks' && gap(a, k) < 2) || G.check(a, b, k)) continue;
    const moves = G.jobs(a, b, k);
    positions.push([id(a, b, k), moves]);
    for (const m of moves) {
      m.i = id(m.a, m.b, k);
      if (after.has(m.i)) continue;
      const next = G.replies(m.a, m.b, k);
      after.set(m.i, next.map((t) => (t === m.b || (kind === 'rooks' && t === m.a) ? -1 : id(m.a, m.b, t)))); // -1: they take it
      if (m.job === 'mate' || m.job === 'queen') A[m.i] = 0; else if (!next.length) after.set(m.i, [-1]); // stalemate
    }
  }
  let todo = positions;
  for (let d = 1; ; d++) {
    const hit = [], rest = [];
    for (const p of todo) (p[1].some((m) => A[m.i] >= 0 && A[m.i] < d) ? hit : rest).push(p);
    for (const [i] of hit) S[i] = d;
    let changed = hit.length;
    for (const [i, next] of after) if (A[i] < 0 && next.every((j) => j >= 0 && S[j] > 0)) { A[i] = d; changed++; }
    if (!changed) break;
    todo = rest;
  }
  return { S, A, positions };
}
export function table(kind) {
  const out = new Array(SIZE[kind]).fill('~');
  const { S, positions } = solve(kind);
  for (const [i] of positions) if (S[i] > 0) {
    const s = slot(kind, i >> 12, i >> 6 & 63, i & 63), c = String.fromCharCode(35 + S[i]);
    if (out[s] !== '~' && out[s] !== c) throw new Error(`${kind}: two answers for one slot`);
    out[s] = c;
  }
  return out.join('');
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const data = Object.keys(SIZE).map((k) => `  ${k}: ${JSON.stringify(table(k))},\n`).join('');
  writeFileSync(new URL('../src/method-data.js', import.meta.url), `// Written by tools/make-method.mjs: moves to the goal by each ending's method (src/method.js). Don't edit by hand.\nexport const AWAY = {\n${data}};\n`);
}
