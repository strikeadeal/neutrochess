// Counterfactuals on the saved moves, holding the game's xorshift draws fixed.
// BASELINE points at the shipped worktree; give a material-games JSONL file.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { nodeEngine } from './sf-node.mjs';
import { Position, START_FEN, moveTo } from '../src/chess.js';
import { openingMove } from '../src/repertoire.js';
import { OPPONENTS } from '../src/opponents.js';
const { levelOf } = await import(join(process.env.BASELINE, 'src/engine.js'));
const engines = [nodeEngine(), nodeEngine()];
const clamp = x => Math.max(-1500, Math.min(1500,x));

function pick(lines, temp, pos, lean, draw, limit, transform) {
  const pool = lines.filter(x => x.s >= lines[0].s - limit);
  if (!temp) return pool[0].move;
  const scores = pool.map(({move,s}) => {
    if (!lean) return transform(s);
    const m=pos.moveFromUci(move), t=moveTo(m), k=pos.kings[pos.side^1];
    pos.make(m); const check=pos.inCheck(); pos.unmake();
    const near=Math.max(Math.abs((t>>4)-(k>>4)),Math.abs((t&7)-(k&7)))<=2;
    return transform(s + lean*(check ? 1 : near ? 0.5 : 0));
  });
  const best=Math.max(...scores), weights=scores.map(s=>Math.exp((s-best)/temp));
  let ticket=draw*weights.reduce((a,b)=>a+b,0);
  return pool[weights.findIndex(w=>(ticket-=w)<=0)]?.move || pool[0].move;
}

for (const row of readFileSync(process.argv[2],'utf8').trim().split('\n')) {
  const {game,levels,moves,trace}=JSON.parse(row), pos=new Position(), changes=[];
  let state=10001+Number(game.split('-')[1]);
  function random(){state^=state<<13;state>>>=0;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;}
  for (const e of engines) {await e.chain;e.post('ucinewgame');await e.cmd('isready','readyok');}
  for (const [i,u] of moves.entries()) {
    const level=levels[i%2], L=levelOf(level), t=trace[i], history=moves.slice(0,i);
    openingMove(game,history,level,random);
    if (t.source!=='book' && t.source!=='forced') {
      if (L.blunder) random();
      if (t.source==='tunnel') random();
      else {
        const variety=L.temp<12 && pos.full<=5, temp=variety ? 12 : L.temp;
        const draw=temp ? random() : 0, limit=temp>=25 ? Infinity : 4*temp;
        const lean=((OPPONENTS.find(o=>o.level===level)?.style?.aggression ?? 1)-1)*40;
        const args=[temp,pos,lean,draw,limit,clamp], raw=t.lines;
        if (pick(raw,...args)!==u) throw Error('draw replay mismatch '+game+' '+i);
        const alt={};
        if (lean) alt.noStyle=pick(raw,temp,pos,0,draw,limit,clamp);
        if (raw.some(x=>Math.abs(x.s)>1500)) alt.noClamp=pick(raw,temp,pos,lean,draw,limit,x=>x);
        if (L.nodes && L.top>1) {
          const exact=await engines[i%2].go(START_FEN,history,{nodes:L.nodes,multipv:Math.min(pos.legalMoves().length,L.top),maxMs:1e9});
          alt.complete=pick(exact,...args);
        }
        for (const [k,v] of Object.entries(alt)) if (v===u) delete alt[k];
        if (Object.keys(alt).length) changes.push({i,...alt});
      }
    }
    pos.make(pos.moveFromUci(u));
  }
  console.log(JSON.stringify({game,levels,changes}));
}
process.exit();
