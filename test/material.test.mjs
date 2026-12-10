// Regressions from the seeded Aiko–Ofori games in fixtures/aiko-*.pgn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine, seedRandom } from '../src/engine.js';
import { nodeEngine } from '../tools/sf-node.mjs';

test('a bound or an unfinished MultiPV iteration cannot replace a complete set of scores', async () => {
  const e = new Engine(command => queueMicrotask(() => {
    if (command === 'uci') e.line('uciok');
    if (command === 'isready') e.line('readyok');
    if (!command.startsWith('go ')) return;
    for (const [depth,slot,score,move] of [
      [4,1,'20','e2e4'],[4,2,'15','d2d4'],
      [5,1,'80 lowerbound','g2g4'],[5,2,'40','e2e4'],
      [6,1,'90','g1f3'],[5,2,'80','b2b4'],
      [7,1,'10','c2c4'],[7,2,'5 upperbound','a2a4'],
    ]) e.line(`info depth ${depth} multipv ${slot} score cp ${score} nodes 100 pv ${move}`);
    e.line('bestmove c2c4');
  }));
  await e.chain;
  const lines = await e.go('startpos',[],{depth:7,multipv:2});
  assert.deepEqual(lines.map(x=>[x.depth,x.move,x.s]),[[4,'e2e4',20],[4,'d2d4',15]]);
});

test('Aiko and the stronger weakened opponents decline the defended bishop', async () => {
  const fen='r3bk2/p5pB/3q1b1p/2ppn2Q/2P4P/4P1P1/PBP3K1/4R3 w - - 3 26';
  const e=nodeEngine();
  seedRandom(17);
  for (const level of [6,'captain',7,'champion']) {
    for (let n=0;n<128;n++) {
      const r=await e.request({game:n,fen,moves:[],opts:{level}});
      assert.notEqual(r.move,'h5e8',String(level));
    }
  }
});
