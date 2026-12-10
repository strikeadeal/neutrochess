// Read the Jan 2013 Lichess standard PGN (zstdcat) and emit games for material-audit.
// First approximately 24 qualifying player-games per bin, rapid/classical time controls, at least 10 full moves.
import { createInterface } from 'node:readline';
import { Position } from '../src/chess.js';
const ratings=[200,400,600,800,1100,1500,1750,2000,2250,2700], count=new Map();
let headers={};
for await (const line of createInterface({input:process.stdin})) {
  const tag=/^\[(\w+) "(.*)"\]$/.exec(line);
  if(tag){headers[tag[1]]=tag[2];continue;}
  if(!line.startsWith('1.')) continue;
  const [base,inc]=(headers.TimeControl||'').split('+').map(Number);
  if(!(base+40*inc>=600) || !line.includes('10.'))continue;
  const levels=['WhiteElo','BlackElo'].map(k=>ratings.find(r=>Math.abs(r-Number(headers[k]))<=100 && (count.get(r)||0)<24));
  if(!levels.some(Boolean))continue;
  const p=new Position(),moves=[];
  for(const s of line.replace(/\{[^}]*\}|\d+\.(?:\.\.)?/g,'').trim().split(/\s+/)){
    if(['1-0','0-1','1/2-1/2','*'].includes(s))break;
    const m=p.moveFromSan(s.replace(/[!?]/g,'')); if(!m){moves.length=0;break;}
    moves.push(p.uci(m));p.make(m);
  }
  if(!moves.length)continue;
  for(const l of levels)if(l)count.set(l,(count.get(l)||0)+1);
  console.log(JSON.stringify({game:headers.Link || headers.Site,levels,moves}));
}
