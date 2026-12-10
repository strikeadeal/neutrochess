// Read material-games JSONL on stdin. Audit immediate hangs whether or not the opponent punished them.
// A legal capture must cost >=3 even after a direct recapture. Confirm with 100k nodes per root:
// the referee prefers another move by >=100 cp and its PV starts with the material-winning reply.
import { createInterface } from 'node:readline';
import { nodeEngine } from './sf-node.mjs';
import { Position, moveFrom, moveTo, movePromo } from '../src/chess.js';
const val = [0,1,3,3,5,9,0], judge = nodeEngine();
await judge.chain;
const variations = new Map();
const receive = judge.line.bind(judge);
judge.line = s => { if (s.includes(' pv ')) {
  const pv = s.split(' pv ')[1].split(' ');
  variations.set(s.match(/ depth (\d+)/)[1] + ':' + pv[0], pv);
} receive(s); };
const gain = (p,m) => (val[p.board[moveTo(m)] & 7] || ((p.board[moveFrom(m)] & 7) === 1 && moveFrom(m)%16 !== moveTo(m)%16 ? 1 : 0)) + (movePromo(m) ? val[movePromo(m)]-1 : 0);
async function search(fen, move) {
  variations.clear();
  const [line] = await judge.go(fen,[],{nodes:100000,maxMs:1e9,searchmoves:move && [move]});
  return {...line,pv:variations.get(line.depth + ':' + line.move)};
}
for await (const line of createInterface({input:process.stdin})) {
  if (!line) continue;
  const {game,levels,moves,trace} = JSON.parse(line), p = new Position(), events = [];
  for (const [i,uci] of moves.entries()) {
    const fen=p.fen(), m=p.moveFromUci(uci), takes=gain(p,m), qb=(p.board[moveFrom(m)]&7)===5 && (p.board[moveTo(m)]&7)===3;
    p.make(m);
    if (!levels[i%2]) continue;
    const punish = new Map();
    for (const reply of p.legalMoves()) {
      const loot=gain(p,reply);
      if (loot-takes<3) continue;
      const u=p.uci(reply);
      p.make(reply);
      const back=Math.max(0,...p.legalMoves().filter(x=>moveTo(x)===moveTo(reply)).map(x=>gain(p,x)));
      p.unmake();
      if (loot-takes-back>=3) punish.set(u,loot-takes-back);
    }
    if (!punish.size) continue;
    const best=await search(fen);
    if (best.move===uci) continue;
    const chosen=await search(fen,uci), reply=chosen.pv[1];
    if (best.s-chosen.s<100 || !punish.has(reply)) continue;
    const row=trace?.[i], top=row?.lines[0];
    events.push({i,fen,uci,reply,loss:punish.get(reply),qb:qb && reply.slice(2,4)===uci.slice(2,4),source:row?.source||'human',top,shallow:row?.lines.find(x=>x.move===uci)?.s,best:best.move,score:best.s,played:chosen.s});
  }
  console.log(JSON.stringify({game,levels,events}));
}
process.exit();
