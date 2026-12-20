// Dev only. Read the decompressed prefix of the January 2025 Lichess archive.
// node tools/rating-games.mjs games.pgn [shard index] [shard count] > scores.jsonl
import { readFileSync } from 'node:fs';
import { Position, START_FEN } from '../src/chess.js';
import { MATE } from '../src/review.js';
import { ANALYSE } from '../src/engine.js';
import { nodeEngine } from './sf-node.mjs';

const [, , file, shard = 0, shards = 1] = process.argv;
if (!Number.isInteger(+shards) || !Number.isInteger(+shard) || +shard < 0 || +shard >= +shards) throw Error('Invalid shard');
const seen = new Set(), bands = [[], [], []];
for (const text of readFileSync(file, 'utf8').split(/\n\n(?=\[Event )/)) {
  if (bands.every(b => b.length === 70)) break;
  const tag = key => text.match(new RegExp('\\[' + key + ' "([^"]*)"'))?.[1];
  if (tag('Event') !== 'Rated Rapid game' || tag('Termination') !== 'Normal' || text.includes('Title "BOT"')) continue;
  const elo = [+tag('WhiteElo'), +tag('BlackElo')], band = Math.floor((elo[0] - 800) / 500);
  const players = [tag('White'), tag('Black')];
  if (!bands[band] || bands[band].length >= 70 || players.some(p => seen.has(p)) ||
      !elo.every(r => Math.floor((r - 800) / 500) === band)) continue;
  const sans = text.split('\n\n')[1]?.replace(/\{[^}]*\}/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
  if (!sans || !/^(1-0|0-1|1\/2-1\/2)$/.test(sans.pop()) || sans.length < 32) continue;
  const p = new Position(), moves = [];
  for (const san of sans) {
    const m = p.moveFromSan(san);
    if (!m || p.status()) break;
    moves.push(p.uci(m));
    p.make(m);
  }
  if (moves.length !== sans.length) continue;
  players.forEach(name => seen.add(name));
  bands[band].push({ id: tag('Site').split('/').pop(), elo, moves, end: p.status()?.reason });
}
console.error(bands.map(b => [b.length, b.reduce((n, g) => n + g.moves.length, 0)]));
if (bands.some(b => b.length < 70)) throw Error('Need more PGN');
if (ANALYSE.nodes !== 100000) throw Error('Check the review budget before refitting');
ANALYSE.maxMs = 1e9; // No wall-clock truncation under load, like test/review.test.mjs.
const engine = nodeEngine();
for (let i = +shard; i < 210; i += +shards) {
  const g = bands[i % 3][Math.floor(i / 3)];
  const evals = [], book = [], best = [], second = [];
  for (let k = 0; k <= g.moves.length; k++) {
    if (k === g.moves.length && g.end) {
      evals.push(g.end === 'checkmate' ? -MATE : 0);
      book.push(false);
      break;
    }
    const r = await engine.request({ game: g.id, fen: START_FEN, moves: g.moves.slice(0, k), opts: { analyse: true } });
    evals.push(r.score);
    book.push(r.book);
    best.push(r.move);
    second.push(r.second);
  }
  console.log(JSON.stringify({ i, ...g, evals, book, best, second }));
}
