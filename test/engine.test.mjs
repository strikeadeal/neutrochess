// The engine (DECISIONS §33): Stockfish over UCI, run here in Node from the same WASM build the app ships.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { OPPONENTS, STORY_CAST } from '../src/opponents.js';
import { Position, START_FEN } from '../src/chess.js';
import { Engine, LEVELS, HINT, ANALYSE, PUZZLE, seedRandom, levelOf, MATE, MATE_BOUND } from '../src/engine.js';
import { nodeEngine } from '../tools/sf-node.mjs';

// Node limits decide, so a busy test machine gets the same answers; the time caps are for a slow phone.
HINT.maxMs = ANALYSE.maxMs = PUZZLE.maxMs = 1e9;

const e = nodeEngine();
let n = 0;
const ask = (fen, opts, moves = []) => e.request({ game: `t${++n}`, fen, moves, opts });

test('finds mate in one', async () => {
  assert.equal((await ask('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { hint: true })).move, 'a1a8');
  assert.equal((await ask('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', { hint: true })).move, 'h5f7');
});

test('finds mate in two and three, and scores them on the review\'s scale', async () => {
  const m2 = await ask('2k5/8/1K6/8/8/8/8/3R4 w - - 0 1', { analyse: true });
  assert.equal(m2.score, MATE - 3, 'mate in 2 moves is 3 plies');
  const m3 = await ask('r1b1kb1r/pppp1ppp/5q2/4n3/3KP3/2N3PN/PPP4P/R1BQ1B1R b kq - 0 1', { hint: true });
  assert.ok(m3.score > MATE_BOUND);
  const mated = await ask('2k5/8/1K6/8/8/8/8/3R4 w - - 0 1', { analyse: true }, ['d1d7', 'c8b8']);
  assert.equal(mated.score, MATE - 1);
});

test('takes a hanging queen and does not hang its own', async () => {
  assert.equal((await ask('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', { hint: true })).move, 'd2d5');
  assert.notEqual((await ask('4k3/8/8/8/8/2n5/8/Q3K3 w - - 0 1', { hint: true })).move, 'a1b2', 'does not walk into the knight fork square');
});

test('no move when the game is over', async () => {
  for (const opts of [{ level: 1 }, { hint: true }, { analyse: true }]) assert.equal((await ask('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', opts)).move, null);
});

test('the review gets the best move, its score and the second-best score', async () => {
  const r = await ask('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', { analyse: true });
  assert.equal(r.move, 'd2d5');
  assert.ok(r.score > 400 && r.second < r.score - 300, `${r.score} then ${r.second}`);
  assert.equal(r.book, false);
  assert.equal((await ask(START_FEN, { analyse: true }, ['e2e4', 'e7e5'])).book, true);
});

test('judge: each move\'s score for the mover, side by side (a mate is MATE - 1, a stalemate 0)', async () => {
  const [mate, slow] = (await ask('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { judge: ['a1a8', 'a1a7'] })).scores;
  assert.equal(mate, MATE - 1);
  assert.ok(Math.abs(slow) < MATE_BOUND);
  const [stalemate, win] = (await ask('k7/8/1Q6/8/8/8/8/6K1 w - - 0 1', { judge: ['b6c7', 'b6c6'] })).scores;
  assert.equal(stalemate, 0);
  assert.ok(win > 1000);
});

test('stop: the search in progress is dropped, and the next request is answered', async () => {
  const slow = ask(START_FEN, { level: 8 }, ['a2a3']); // outside the repertoire
  setTimeout(() => e.stop(), 50);
  const t0 = Date.now();
  await assert.rejects(slow, (x) => x === 'cancelled');
  assert.ok(Date.now() - t0 < 1000, `stopped in ${Date.now() - t0} ms`);
  assert.equal((await ask('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { hint: true })).move, 'a1a8');
});

test('the same request gives the same move on any machine: searches are limited by nodes and depth, not time', async () => {
  const other = nodeEngine(), moves = ['e2e4', 'c7c5', 'g1f3', 'a7a6'];
  for (const level of [6, 7]) { // limited by depth, and by nodes, with time caps far away
    seedRandom(5); const a = await e.request({ game: 'same', fen: START_FEN, moves, opts: { level } });
    seedRandom(5); const b = await other.request({ game: 'same', fen: START_FEN, moves, opts: { level } });
    assert.deepEqual([a.move, a.score, a.nodes], [b.move, b.score, b.nodes], `level ${level}`);
  }
});

// A full game, start to finish, at every level against a random mover. Level 3+ must win.
// The eleven: levels 1-8, and the three added between Tomasz (5) and Aiko (6), named so the numbers stay put.
for (const [k, lvl] of [1, 2, 3, 4, 5, '5a', '5b', '5c', 6, 7, 8].entries()) {
  test(`level ${lvl} plays a complete game`, { timeout: 600000 }, async () => {
    const n = typeof lvl === 'number' ? lvl : 50 + k; // the seeds levels 1-8 always had
    seedRandom(n * 101);
    if (lvl === 8) LEVELS[7] = { ...LEVELS[7], nodes: 100000 }; // the full budget is slow and proves nothing more here
    let s = n * 7919;
    const rand = (k) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % k; };
    const pos = new Position(START_FEN), moves = [];
    let st = null;
    for (let ply = 0; ply < 1200 && !(st = pos.status()); ply++) {
      let m;
      if (ply % 2 === 0) {
        const r = await e.request({ game: `full${lvl}`, fen: START_FEN, moves, opts: { level: lvl } });
        m = pos.moveFromUci(r.move);
        assert.ok(m, `engine move ${r.move} is legal`);
      } else {
        const legal = pos.legalMoves();
        m = legal[rand(legal.length)];
      }
      moves.push(pos.uci(m)); pos.make(m);
    }
    assert.ok(st, 'game reached a result');
    if (n >= 3) assert.equal(st.result, '1-0', `level ${lvl} beats a random mover (${st.reason})`);
  });
}

// ---------- Reading Stockfish's lines (DECISIONS §39) ----------
// Stockfish prints a batch of info lines (one per MultiPV slot) at the end of each iteration, and one more when a node
// limit stops it mid-iteration. That last batch mixes depths, and the line it was searching can carry a bound
// (a fail-low prints the window's edge, not the move's score), or, below that slot, a stale bound printed as exact.
// A scripted Stockfish: answers uci/isready, and every `go` with these info lines and bestmove.
function scripted(info, best) {
  const e = new Engine((c) => queueMicrotask(() => {
    if (c === 'uci') e.line('uciok');
    else if (c === 'isready') e.line('readyok');
    else if (c.startsWith('go')) { for (const l of info) e.line(l); e.line(`bestmove ${best}`); }
  }));
  return e;
}
// White to move; Qxg4 takes a bishop the h5 pawn defends, and loses the queen for it.
const QXB = 'rn1qkbnr/ppp2pp1/3p4/4p2p/4P1b1/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 12';
const info = (d, k, s, pv, bound = '') => `info depth ${d} seldepth ${d + 3} multipv ${k} score ${s}${bound ? ' ' + bound : ''} nodes ${d * 400} nps 300000 time ${d} pv ${pv}`;
const complete7 = [info(7, 1, 'cp 30', 'g1f3 b8c6'), info(7, 2, 'cp 25', 'd2d4 e5d4'), info(7, 3, 'cp -640', 'd1g4 h5g4')];
const stopped = { // the batch printed when the node limit stops depth 8
  bound: [info(8, 1, 'cp 32', 'g1f3 b8c6'), info(8, 2, 'cp 15', 'd1g4 h5g4', 'upperbound'), info(7, 3, 'cp 25', 'd2d4 e5d4')],
  hidden: [info(8, 1, 'cp 32', 'g1f3 b8c6'), info(8, 2, 'cp 28', 'd2d4 e5d4'), info(8, 3, 'cp 15', 'd1g4 h5g4')],
};

test('a node-limited search answers with its last complete iteration, not the batch a stop printed', async () => {
  for (const [kind, last] of Object.entries(stopped)) {
    const l = await scripted([...complete7, ...last], 'g1f3').go(QXB, [], { multipv: 3, nodes: 3500 });
    assert.deepEqual(l.map((x) => [x.move, x.s, x.depth]), [['g1f3', 30, 7], ['d2d4', 25, 7], ['d1g4', -640, 7]], kind);
  }
});

test('after 3 s, the batches Stockfish prints after each line are left out too', async () => {
  const partial = [info(8, 1, 'cp 32', 'g1f3'), info(7, 2, 'cp 25', 'd2d4'), info(7, 3, 'cp -640', 'd1g4')]; // after line 1 of depth 8
  const l = await scripted([...complete7, ...partial, ...stopped.bound], 'g1f3').go(QXB, [], { multipv: 3, nodes: 6000 });
  assert.deepEqual(l.map((x) => [x.move, x.s, x.depth]), [['g1f3', 30, 7], ['d2d4', 25, 7], ['d1g4', -640, 7]]);
});

test('the review reads Stockfish\'s last batch, as it always has (§39)', async () => {
  const r = await scripted([...complete7.slice(0, 2), info(8, 1, 'cp 64', 'g1f3 b8c6', 'upperbound'), info(8, 2, 'cp 63', 'd2d4 e5d4')], 'g1f3')
    .request({ game: 'r', fen: QXB, moves: [], opts: { analyse: true } });
  assert.deepEqual([r.move, r.score, r.second, r.depth], ['g1f3', 64, 63, 8]);
});

test('a depth-limited search that reached its depth answers with that iteration', async () => {
  const done = [info(8, 1, 'cp 32', 'g1f3'), info(8, 2, 'cp 20', 'd2d4'), info(8, 3, 'cp -700', 'd1g4')];
  const l = await scripted([...complete7, ...done], 'g1f3').go(QXB, [], { multipv: 3, depth: 8 });
  assert.deepEqual(l.map((x) => [x.move, x.s, x.depth]), [['g1f3', 32, 8], ['d2d4', 20, 8], ['d1g4', -700, 8]]);
});

test('levels choose from scores that are scores: never the queen for a bishop a stop made look fine', async () => {
  for (const level of [7, 'captain', 'champion']) for (const [kind, last] of Object.entries(stopped)) {
    const e = scripted([...complete7, ...last], 'g1f3'), L = levelOf(level), { blunder } = L;
    L.blunder = 0; // the search's choice alone (tunnel vision has its own test)
    seedRandom(3);
    let qxb = 0;
    for (let i = 0; i < 300; i++) if ((await e.request({ game: 'p', fen: QXB, moves: [], opts: { level } })).move === 'd1g4') qxb++;
    L.blunder = blunder;
    assert.equal(qxb, 0, `${level}, ${kind}`);
  }
});

test('Neutro plays Stockfish\'s best move, from the iteration the limit cut short', async () => {
  const l = await scripted([info(7, 1, 'cp 30', 'g1f3 b8c6'), info(8, 1, 'cp 45', 'd2d4 e5d4')], 'd2d4').request({ game: 'n', fen: QXB, moves: [], opts: { level: 8 } });
  assert.equal(l.move, 'd2d4');
});

// ---------- The queen for a bishop (DECISIONS §39) ----------
// The pattern players reported. Tunnel vision's 1-ply look took a defended bishop with the queen 74-100% of the times
// it fired at these levels. From Aiko up, no setting may give the queen for it, over many tries.
test('from Tomasz up, no level takes a defended bishop with its queen', { timeout: 600000 }, async () => {
  seedRandom(39);
  for (const level of [5, '5a', '5b', '5c', 6, 'captain', 7, 'champion']) {
    let qxb = 0;
    for (let i = 0; i < 400; i++) if ((await ask(QXB, { level })).move === 'd1g4') qxb++;
    assert.equal(qxb, 0, `level ${level} played Qxg4 ${qxb} times in 400`);
  }
});

// ---------- The example games (test/fixtures/blunders/, DECISIONS §39) ----------
// Games from the blunder runs before §39, each with the move a level lost a minor piece or more on and why (its PGN's
// Ply, Blunder and Cause tags). Where the cause was tunnel vision, the level as it is now never plays that move there,
// even with its tunnel vision, if it has any left, firing on every try.
// The other causes depend on the search that game's hash table led to, which a fresh engine doesn't repeat: the tests
// above cover them with scripted batches.
const FIXTURES = new URL('./fixtures/blunders/', import.meta.url);
for (const name of readdirSync(FIXTURES).filter((f) => f.endsWith('.pgn'))) {
  const text = readFileSync(new URL(name, FIXTURES), 'utf8'), tag = (k) => text.match(new RegExp(`\\[${k} "([^"]*)"\\]`))[1];
  if (tag('Cause') !== 'tunnel') continue;
  test(`${name}: ${tag('Cause')}, never again`, async () => {
    const level = /^\d+$/.test(tag('Level')) ? +tag('Level') : tag('Level'), o = [...OPPONENTS, ...STORY_CAST].find((x) => x.level === level);
    const pos = new Position(), moves = [];
    for (const san of text.slice(text.indexOf('\n\n')).replace(/\{[^}]*\}/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/).slice(0, +tag('Ply'))) {
      const m = pos.moveFromSan(san); moves.push(pos.uci(m)); pos.make(m);
    }
    seedRandom(+tag('Ply'));
    const L = levelOf(level), chance = L.blunder;
    if (chance) L.blunder = 1; // a level that still has tunnel vision gets it on every try
    try {
      for (let i = 0; i < 200; i++) {
        const r = await e.request({ game: `${name}${i % 3}`, fen: START_FEN, moves, opts: { level, style: o.style } });
        assert.notEqual(r.move, tag('Blunder'), `try ${i + 1}`);
      }
    } finally { L.blunder = chance; }
  });
}

test('Margit, Joon, and from Aiko up: a level never plays a move its own search scored 1.5 pawns below its best', async () => {
  for (const level of ['5b', '5c', 6, 'captain', 7, 'champion']) {
    const L = levelOf(level), d = L.depth || 7, batch = [info(d, 1, 'cp 30', 'g1f3 b8c6'), info(d, 2, 'cp 25', 'd2d4 e5d4'), info(d, 3, 'cp -130', 'd1g4 h5g4')];
    const e = scripted(L.depth ? batch : [...batch, info(d + 1, 1, 'cp 31', 'g1f3 b8c6')], 'g1f3');
    seedRandom(4);
    let picks = 0;
    for (let i = 0; i < 300; i++) if ((await e.request({ game: 'm', fen: QXB, moves: [], opts: { level } })).move === 'd1g4') picks++;
    assert.equal(picks, 0, `level ${level}`);
  }
});

// ---------- What a person sees first (21 December review, ranks 1, 3 and 8) ----------
// The review's own positions, 200 tries each. On main with these seeds: Kxg6 66, a lesser piece 127 and a2 24.
const tries = async (id, fen, moves = []) => {
  const o = [...OPPONENTS, ...STORY_CAST].find((x) => x.id === id), n = {};
  seedRandom(21);
  for (let i = 0; i < 200; i++) { const { move } = await e.request({ game: id + i, fen, moves, opts: { level: o.level, style: o.style } }); n[move] = (n[move] || 0) + 1; }
  return n;
};
test('Priya takes back: a knight taken on g6 is retaken at least 150 times in 200 (rank 1)', async () => {
  const n = await tries('priya', '8/1b4pk/2nB2np/P5R1/8/8/PP1R1PPP/6K1 w - - 0 28', ['g5g6']);
  assert.ok(n.h7g6 >= 150, `Kxg6 ${n.h7g6}`);
});
test('Femi promotes to a queen, never a lesser piece (rank 8)', async () => {
  const n = await tries('femi', '2k2r2/pp1nP2p/8/2p4p/6p1/6P1/PP4K1/8 w - - 0 39');
  assert.deepEqual(Object.keys(n).filter((u) => /[rbn]$/.test(u)), []);
  assert.ok(n.e7f8q >= 150, `exf8=Q ${n.e7f8q}`);
});
test('a lesser piece only when it mates and a queen does not, or a queen is stalemate (rank 8)', async () => {
  const offered = async (fen) => { let go = ''; const x = new Engine((c) => queueMicrotask(() => {
    if (c === 'uci') x.line('uciok'); else if (c === 'isready') x.line('readyok');
    else if (c.startsWith('go')) { go = c; x.line(info(3, 1, 'cp 0', new Position(fen).uci(new Position(fen).legalMoves()[0]))); x.line('bestmove 0000'); }
  })); const L = levelOf(5), { blunder } = L; L.blunder = 0; await x.request({ game: 'u', fen, moves: [], opts: { level: 5 } }); L.blunder = blunder; return go.split('searchmoves ')[1]?.split(' ') || 'all'; };
  assert.deepEqual((await offered('8/P6k/8/8/8/8/8/K7 w - - 0 1')).filter((u) => u.startsWith('a7')), ['a7a8q']);
  assert.equal(await offered('8/5P1k/5K2/8/8/8/8/8 w - - 0 1'), 'all', 'f8=Q is stalemate: f8=R is there to find');
  assert.deepEqual((await offered('6nr/5Ppk/7p/8/8/8/8/K7 w - - 0 1')).filter((u) => u.startsWith('f7f8')).sort(), ['f7f8n', 'f7f8q'], 'f8=N is mate');
});
test('Marco pushes the pawn nobody can stop (rank 3)', async () => {
  const n = await tries('marco', '5k2/8/8/3p1p1p/2nP1P1P/p4K1P/8/8 b - - 0 58');
  assert.ok(n.a3a2 >= 60, `a2 ${n.a3a2}`);
});
test('Aiko mates in one more often than not, whatever her style leans to (rank 3)', async () => {
  const n = await tries('aiko', '6k1/6p1/2b2n1P/pp6/PP6/4b3/5rp1/3K4 b - - 0 51'); // g1=Q#; Bf3+ and Rd2+ mate later
  assert.ok(n.g2g1q >= 100 && n.g2g1q <= 190, `g1=Q# ${n.g2g1q}`);
});
test('a won game is not thrown away by pushing into stalemate (rank 3)', async () => {
  const n = await tries('aiko', '8/5P1k/5K2/8/8/8/8/8 w - - 0 1'); // f8=Q is stalemate, f8=R wins
  assert.ok(!n.f7f8q, `f8=Q ${n.f7f8q}`);
});

// ---------- A quiet move has a reason (21 December review, ranks 2 and 10; DECISIONS.md#reasons) ----------
// On main with these seeds: Bxc4 71 and O-O 50.
test('Tomasz takes the pawn on offer, and Priya castles when she can (ranks 2 and 10)', async () => {
  const c4 = await tries('tomasz', 'r1bq1rk1/pp1nbppp/2p1pn2/8/2pP4/P1N1PN2/1PQ2PPP/R1B1KB1R w KQ - 0 9'); // the review's game 27: he played Ne5
  assert.ok(c4.f1c4 >= 150, `Bxc4 ${c4.f1c4}`);
  const castle = await tries('priya', 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5');
  assert.ok(castle.e1g1 >= 80, `O-O ${castle.e1g1}`);
});
// ---------- A habit you can see (21 December review, rank 7; DECISIONS.md#style-habits) ----------
// Before the habits, with these seeds: Bxc6 39, a pawn at the castled king 13, Rxd8 111.
test('Rosa swaps, Marco throws pawns at a castled king, and Dr. Ofori swaps when ahead (rank 7)', async () => {
  const rosa = await tries('rosa', 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4');
  assert.ok(rosa.b5c6 >= 150, `Bxc6 ${rosa.b5c6}`);
  const marco = await tries('marco', 'r2q1rk1/pp2bppp/2n1bn2/2pp4/3P1B2/2PBPN2/PP1NQPPP/2KR3R w - - 0 11');
  const pawns = (marco.g2g3 || 0) + (marco.g2g4 || 0) + (marco.h2h3 || 0) + (marco.h2h4 || 0);
  assert.ok(pawns >= 50, `g- and h-pawns ${pawns}`);
  const ofori = await tries('ofori', '3r1rk1/pp3pp1/2n1b2p/2p5/4P3/2N1BN2/PPP2PPP/3R1RK1 w - - 0 16');
  assert.ok(ofori.d1d8 >= 170, `Rxd8 ${ofori.d1d8}`);
  assert.equal((await tries('ofori', 'r4rk1/pp1q1ppp/2n5/8/3Q4/2P2N2/PP3PPP/R3R1K1 b - - 0 18')).c6d4, 200, 'not when a queen is there to win: Nxd4, never Qxd4');
});
test('nobody has tunnel vision when well ahead, however often it comes otherwise (rank 2)', async () => {
  for (const [fen, some] of [['4k3/8/8/8/8/8/3QK3/8 w - - 0 1', false], ['4k3/3p4/8/8/8/8/3P4/4K3 w - - 0 1', true]]) {
    let n = 0;
    for (let i = 0; i < 40; i++) n += !!(await e.request({ game: 'ahead' + i, fen, moves: [], opts: { level: 3 } })).blunder;
    assert.equal(n > 0, some, fen);
  }
});
