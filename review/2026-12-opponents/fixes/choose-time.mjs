// Time to choose a move, without the search: node|bun choose-time.mjs <repo root> <people's games.jsonl> [games]
// A stand-in engine answers at once with the level's number of lines, so what is timed is the app's own work.
import { readFileSync } from 'node:fs';
const [root, file, games = 40] = process.argv.slice(2);
const { Engine, levelOf, seedRandom } = await import(root + '/src/engine.js'), { Position, START_FEN } = await import(root + '/src/chess.js'), { OPPONENTS, STORY_CAST } = await import(root + '/src/opponents.js');
const G = readFileSync(file, 'utf8').trim().split('\n').slice(0, +games).map((l) => JSON.parse(l).moves), med = (a, q = 0.5) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];
const list = [];
for (const m of G) for (let k = 16; k < m.length; k += 3) list.push(m.slice(0, k));
for (const o of [...OPPONENTS, ...STORY_CAST].filter((x) => x.id !== 'neutro')) {
  let ucis = [];
  const e = new Engine((c) => { if (c === 'uci') queueMicrotask(() => e.line("uciok")); else if (c === 'isready') queueMicrotask(() => e.line('readyok'));
    else if (c.startsWith('go')) { ucis.slice(0, e.multipv).forEach((u, i) => e.line(`info depth 3 multipv ${i + 1} score cp ${20 - 9 * i} nodes 1 pv ${u}`)); e.line('bestmove ' + ucis[0]); } });
  await e.chain; const L = levelOf(o.level), t = [];
  for (let round = 0; round < 3; round++) for (const moves of list) {
    const pos = new Position(START_FEN); for (const u of moves) pos.make(pos.moveFromUci(u));
    const legal = pos.legalMoves(); if (legal.length < 2) continue;
    ucis = legal.map((m) => pos.uci(m)); seedRandom(7);
    const t0 = performance.now(); await e.play(pos, START_FEN, moves, L, o.style); if (round) t.push(performance.now() - t0);
  }
  console.log(`${o.id.padEnd(7)} median ${med(t).toFixed(3)} ms, 95th percentile ${med(t, 0.95).toFixed(3)}, longest ${Math.max(...t).toFixed(1)} of ${t.length}`);
}
