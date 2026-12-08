import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN, FLAG_EP, moveTo, sqFromName } from '../src/chess.js';

// Standard perft results (Chess Programming Wiki "Perft Results").
const PERFT = [
  [START_FEN, [20, 400, 8902, 197281, 4865609]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862, 4085603]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238, 674624]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467, 422333]],
  ['r2q1rk1/pP1p2pp/Q4n2/bbp1p3/Np6/1B3NBn/pPPP1PPP/R3K2R b KQ - 0 1', [6, 264, 9467, 422333]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379, 2103487]],
  ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890, 3894594]],
];

for (const [fen, counts] of PERFT) {
  test(`perft ${fen}`, () => {
    const pos = new Position(fen);
    counts.forEach((want, d) => assert.equal(pos.perft(d + 1), want, `depth ${d + 1}`));
    assert.equal(pos.fen(), new Position(fen).fen(), 'position restored after perft');
  });
}

const play = (pos, ...sans) => {
  for (const s of sans) {
    const m = pos.moveFromSan(s);
    assert.ok(m, `illegal move ${s} in ${pos.fen()}`);
    pos.make(m);
  }
  return pos;
};
const ucis = (pos) => pos.legalMoves().map((m) => pos.uci(m));

test('castling: not through an attacked square', () => {
  const pos = new Position('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1'); // f1 attacked
  assert.ok(!ucis(pos).includes('e1g1'));
  assert.ok(ucis(pos).includes('e1c1'));
});

test('castling: not out of check', () => {
  const pos = new Position('4k3/8/8/8/8/8/4r3/R3K2R w KQ - 0 1');
  assert.ok(pos.inCheck());
  assert.ok(!ucis(pos).includes('e1g1') && !ucis(pos).includes('e1c1'));
});

test('castling: not into check, but queenside allowed with b1 attacked', () => {
  const pos = new Position('1r2k1r1/8/8/8/8/8/8/R3K2R w KQ - 0 1'); // g1 and b1 attacked
  assert.ok(!ucis(pos).includes('e1g1'));
  assert.ok(ucis(pos).includes('e1c1'));
});

test('castling: blocked, rights lost after king or rook moves or rook captured', () => {
  assert.ok(!ucis(new Position('r3k2r/8/8/8/8/8/8/RN2K1NR w KQkq - 0 1')).some((u) => u === 'e1g1' || u === 'e1c1'));
  const pos = new Position('r3k2r/8/8/8/8/8/6B1/R3K2R w KQkq - 0 1');
  play(pos, 'Bxa8');
  assert.equal(pos.fen().split(' ')[2], 'KQk', 'captured rook loses that right');
  play(pos, 'Kd8', 'Rh2', 'Ke8');
  assert.equal(pos.fen().split(' ')[2], 'Q', 'king and rook moves lose rights, returning does not restore them');
  const san = new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1').san(new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1').moveFromUci('e1c1'));
  assert.equal(san, 'O-O-O');
});

test('castling moves the rook and is undone exactly', () => {
  const pos = new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const before = pos.fen();
  pos.make(pos.moveFromUci('e1g1'));
  assert.equal(pos.fen(), 'r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1');
  pos.make(pos.moveFromUci('e8c8'));
  assert.equal(pos.fen(), '2kr3r/8/8/8/8/8/8/R4RK1 w - - 2 2');
  pos.unmake(); pos.unmake();
  assert.equal(pos.fen(), before);
});

test('en passant: capture, removal and only available immediately', () => {
  const pos = play(new Position(), 'e4', 'a6', 'e5', 'd5');
  assert.equal(pos.fen().split(' ')[3], 'd6');
  const m = pos.moveFromSan('exd6');
  assert.ok(m & FLAG_EP);
  pos.make(m);
  assert.equal(pos.fen(), 'rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3');
  pos.unmake();
  play(pos, 'Nf3', 'Nf6');
  assert.ok(!ucis(pos).includes('e5d6'), 'ep expires after one move');
});

test('en passant: illegal when it exposes the king (horizontal pin)', () => {
  const pos = new Position('8/8/8/8/k2Pp2Q/8/8/3K4 b - d3 0 1');
  assert.ok(!ucis(pos).includes('e4d3'));
  assert.equal(pos.fen().split(' ')[3], '-', 'ep square dropped when no legal ep capture');
  const ok = new Position('8/8/8/8/k2Pp3/8/8/3K4 b - d3 0 1');
  assert.ok(ucis(ok).includes('e4d3'));
});

test('ep square only recorded when a legal capture exists', () => {
  const pos = play(new Position(), 'e4');
  assert.equal(pos.fen().split(' ')[3], '-');
});

test('promotion to every piece, with capture-promotions and SAN', () => {
  const pos = new Position('1n5k/P7/8/8/8/8/8/7K w - - 0 1');
  const sans = pos.legalMoves().map((m) => pos.san(m)).sort();
  for (const s of ['a8=Q', 'a8=R', 'a8=B', 'a8=N', 'axb8=Q', 'axb8=R', 'axb8=B', 'axb8=N']) assert.ok(sans.includes(s) || sans.includes(s + '+'), s);
  for (const [u, fenPiece] of [['a7a8q', 'Q'], ['a7a8r', 'R'], ['a7a8b', 'B'], ['a7a8n', 'N']]) {
    const m = pos.moveFromUci(u);
    pos.make(m);
    assert.equal(pos.fen().split(' ')[0].split('/')[0], fenPiece + 'n5k');
    pos.unmake();
  }
  assert.equal(pos.fen(), '1n5k/P7/8/8/8/8/8/7K w - - 0 1');
  // Black promotes too
  const b = new Position('7k/8/8/8/8/8/p7/7K b - - 0 1');
  b.make(b.moveFromUci('a2a1n'));
  assert.equal(b.fen(), '7k/8/8/8/8/8/8/n6K w - - 0 2');
});

test('check, checkmate and SAN suffixes', () => {
  const pos = play(new Position(), 'f3', 'e5', 'g4');
  assert.equal(pos.san(pos.moveFromUci('d8h4')), 'Qh4#');
  play(pos, 'Qh4#');
  assert.ok(pos.inCheck());
  assert.deepEqual(pos.status(), { result: '0-1', reason: 'checkmate' });
  const chk = play(new Position(), 'e4', 'f5');
  assert.equal(chk.san(chk.moveFromUci('d1h5')), 'Qh5+');
});

test('stalemate', () => {
  assert.deepEqual(new Position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').status(), { result: '1/2-1/2', reason: 'stalemate' });
});

test('threefold repetition', () => {
  const pos = play(new Position(), 'Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1');
  assert.equal(pos.status(), null);
  play(pos, 'Ng8');
  assert.deepEqual(pos.status(), { result: '1/2-1/2', reason: 'threefold' });
});

test('threefold: same placement with different castling rights is a different position', () => {
  const pos = play(new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'Ke2', 'Ke7', 'Ke1', 'Ke8', 'Ke2', 'Ke7', 'Ke1', 'Ke8');
  assert.equal(pos.status(), null); // first occurrence had castling rights
  play(pos, 'Ke2', 'Ke7', 'Ke1', 'Ke8');
  assert.deepEqual(pos.status(), { result: '1/2-1/2', reason: 'threefold' });
});

test('fifty-move rule, and mate on the 100th half-move wins', () => {
  const pos = new Position('7k/8/8/8/8/8/8/R5K1 w - - 99 80');
  play(pos, 'Kf2');
  assert.deepEqual(pos.status(), { result: '1/2-1/2', reason: 'fifty' });
  const mate = new Position('7k/8/6K1/8/8/8/8/R7 w - - 99 80');
  play(mate, 'Ra8#');
  assert.deepEqual(mate.status(), { result: '1-0', reason: 'checkmate' });
  const reset = new Position('7k/8/8/8/8/8/P7/R5K1 w - - 99 80');
  play(reset, 'a3');
  assert.equal(reset.status(), null, 'pawn move resets the clock');
});

test('insufficient material', () => {
  const ins = (fen) => new Position(fen).insufficient();
  assert.ok(ins('8/8/8/4k3/8/8/8/4K3 w - - 0 1'));
  assert.ok(ins('8/8/8/4k3/8/8/8/2B1K3 w - - 0 1'));
  assert.ok(ins('8/8/8/4k3/8/8/8/1N2K3 w - - 0 1'));
  assert.ok(ins('8/8/3b4/4k3/8/8/8/2B1K3 w - - 0 1'), 'same-colour bishops (c1, d6)');
  assert.ok(ins('8/8/3b4/4k3/8/8/8/B1B1K3 w - - 0 1'), 'several bishops, one colour');
  assert.ok(!ins('8/8/2b5/4k3/8/8/8/2B1K3 w - - 0 1'), 'opposite-colour bishops (c1, c6)');
  assert.ok(!ins('8/8/8/4k3/8/8/8/1NN1K3 w - - 0 1'));
  assert.ok(!ins('8/8/8/4k3/8/8/4P3/4K3 w - - 0 1'));
  assert.ok(!ins('8/8/8/4k3/8/8/8/1N1BK3 w - - 0 1'));
  assert.deepEqual(new Position('8/8/8/4k3/8/8/8/4K3 w - - 0 1').status(), { result: '1/2-1/2', reason: 'insufficient' });
});

test('make/unmake keeps the incremental hash identical to a fresh hash', () => {
  const pos = new Position('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  let s = 12345;
  const rand = (n) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s % n; };
  const start = pos.fen();
  for (let game = 0; game < 30; game++) {
    let made = 0;
    for (let ply = 0; ply < 60; ply++) {
      const moves = pos.legalMoves();
      if (!moves.length) break;
      pos.make(moves[rand(moves.length)]); made++;
      const lo = pos.hlo, hi = pos.hhi;
      pos.computeHash();
      assert.equal(pos.hlo, lo); assert.equal(pos.hhi, hi);
      assert.equal(new Position(pos.fen()).hlo, lo, 'FEN round-trip hash');
    }
    while (made--) pos.unmake();
    assert.equal(pos.fen(), start);
  }
});

test('FEN round trip and bad FEN rejected', () => {
  for (const [fen] of PERFT) assert.equal(new Position(fen).fen(), fen);
  assert.throws(() => new Position('8/8/8/8/8/8/8/8 w - - 0 1'));
  assert.throws(() => new Position('garbage'));
});

test('square helpers', () => {
  assert.equal(moveTo(new Position().moveFromUci('e2e4')), sqFromName('e4'));
});

// Saying why (DECISIONS §29): a move the piece makes by its own rules but only into check, and nothing else.
test('wouldBeInCheck: in check, pinned, onto an attacked square, and not for moves the piece can\'t make', () => {
  const at = (fen) => new Position(fen), s = sqFromName;
  const check = at('4r1k1/8/8/8/8/8/8/1N2K3 w - - 0 1'); // the rook on e8 checks the king on e1
  assert.ok(check.inCheck());
  assert.equal(check.wouldBeInCheck(s('b1'), s('c3')), true); // a knight move that doesn't block
  assert.equal(check.wouldBeInCheck(s('e1'), s('e2')), true); // still on the file
  assert.equal(check.wouldBeInCheck(s('e1'), s('d1')), false); // legal
  assert.equal(check.wouldBeInCheck(s('b1'), s('b3')), false); // not a knight move at all
  const pin = at('4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1');
  assert.ok(!pin.inCheck());
  assert.equal(pin.wouldBeInCheck(s('e2'), s('c3')), true);
  assert.equal(pin.wouldBeInCheck(s('e1'), s('d2')), false);
  const rank = at('6k1/8/8/8/8/8/r7/4K3 w - - 0 1'); // the rook holds the second rank
  assert.equal(rank.wouldBeInCheck(s('e1'), s('e2')), true);
  assert.equal(rank.wouldBeInCheck(s('e1'), s('f1')), false);
  assert.equal(rank.wouldBeInCheck(s('e1'), s('e3')), false); // two squares: not a king move
  // exd6 e.p. would take both pawns off the fifth rank. The rules core keeps an en passant square only when the capture
  // is legal (epCapturable), so this one isn't a move at all, and nothing is claimed.
  const ep = at('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1');
  assert.equal(ep.wouldBeInCheck(s('e5'), s('d6')), false);
  assert.equal(ep.wouldBeInCheck(s('e5'), s('e6')), false);
  const promo = at('3k4/4P3/8/8/8/8/8/r3K3 w - - 0 1'); // e8 would promote, but the rook on a1 checks the king
  assert.equal(promo.wouldBeInCheck(s('e7'), s('e8')), true); // all four promotions leave the king in check
  const castle = at('4k3/4r3/8/8/8/8/8/4K2R w K - 0 1'); // castling out of check: a different rule, not claimed
  assert.equal(castle.wouldBeInCheck(s('e1'), s('g1')), false);
  const fen = check.fen();
  check.wouldBeInCheck(s('b1'), s('c3'));
  assert.equal(check.fen(), fen); // the position is left as it was
});
