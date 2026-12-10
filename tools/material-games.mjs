// Seeded games for an audit of the moves chosen by the shipped opponents.
// Usage: node tools/material-games.mjs <white-level> <black-level> <games> > games.jsonl
import { nodeEngine } from './sf-node.mjs';
import { seedRandom, levelOf } from '../src/engine.js';
import { OPPONENTS } from '../src/opponents.js';
import { Position, START_FEN } from '../src/chess.js';

const [a, b, games] = process.argv.slice(2);
const engines = [nodeEngine(), nodeEngine()];
// The device watchdog must never decide a move in an offline calibration match.
levelOf(8).maxMs = 1e9;
for (let i = Number(process.env.FROM || 1) - 1; i < +games; i++) {
  seedRandom(i + 10001);
  const levels = (i % 2 ? [b,a] : [a,b]).map(x => Number(x) || x);
  const game = 'audit-' + i, pos = new Position(), moves = [], trace = [];
  while (!pos.status() && moves.length < 300) {
    const side = pos.side, level = levels[side], e = engines[side];
    let lines = [], bounds = 0;
    const observe = e.line;
    e.line = function(s) {
      if (/ (lowerbound|upperbound) /.test(s)) bounds++;
      observe.call(this,s);
      if (s.startsWith('bestmove')) lines = this.lines?.slice() || [];
    };
    const r = await e.request({game, fen:START_FEN, moves, opts:{level,style:OPPONENTS.find(o=>o.level===level)?.style}});
    e.line = observe;
    trace.push({source:r.book?'book':r.blunder?'tunnel':lines.length?'search':'forced',bounds,lines});
    pos.make(pos.moveFromUci(r.move));
    moves.push(r.move);
  }
  console.log(JSON.stringify({game,levels,moves,trace,result:pos.status()?.result || '*'}));
}
process.exit(0);
