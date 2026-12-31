// The coach's reasons (DECISIONS.md#coach-reasons): each kind with a near miss where it must say less.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position } from '../src/chess.js';
import { MATE } from '../src/review.js';
import { explain, neutral, HABITS } from '../src/explain.js';

// A move and its lines in plain notation: what the coach says. prev: the move played just before it, from `fen`.
function say(fen, move, { kind = 'blunder', before = 0, now = 400, best = '', reply = '', alt = null, prev } = {}) {
  const pos = new Position(fen), uci = (p, sans) => { // a line as the engine would give it
    const q = new Position(p.fen()), out = [];
    for (const s of sans.split(' ').filter(Boolean)) {
      const m = q.legalMoves().find((x) => q.san(x).replace(/[+#]/, '') === s.replace(/[+#]/, ''));
      assert.ok(m, `${s} in ${q.fen()}`);
      out.push(q.uci(m)); q.make(m);
    }
    return out;
  };
  if (prev) pos.make(pos.moveFromUci(uci(pos, prev)[0]));
  const [u] = uci(pos, move), at = pos.fen(), then = new Position(at);
  then.make(then.moveFromUci(u));
  const r = explain(pos, { move: u, kind, before, now, best: uci(pos, best), reply: uci(then, reply), alt: alt && { score: alt.score, pv: uci(pos, alt.line) } });
  assert.equal(pos.fen(), at, 'the board is put back');
  if (r) {
    assert.ok(r.why && !/undefined|null|NaN/.test(r.why + r.hint + r.better), r.why);
    if (r.habit) assert.ok(HABITS[r.habit], r.habit);
    const q = r.line.after ? then : new Position(at); // the moves that show it can be played
    for (const m of r.line.moves) { const x = q.moveFromUci(m); assert.ok(x, `${m} in ${q.fen()}`); q.make(x); }
  }
  return r;
}

const why = (...a) => say(...a).why;

test('a piece that can be taken', () => {
  const r = say('4k3/8/8/3p4/8/8/3N4/4K3 w - - 0 1', 'Ne4', { reply: 'dxe4 Ke2', best: 'Nf3' });
  assert.deepEqual([r.sort, r.how, r.habit, r.why], ['reason', 'take', 'loose', 'My pawn can take your knight on e4 for nothing.']);
  // Guarded, it's a trade, and the price is named.
  assert.equal(why('4k3/8/8/3p4/8/3P4/3N4/4K3 w - - 0 1', 'Ne4', { reply: 'dxe4 dxe4 Kd7', best: 'Nf3' }), 'My pawn can take your knight on e4, and all you get back is a pawn.');
  // It took something first.
  const t = say('4k3/3p4/2n5/8/8/8/8/2R1K3 w - - 0 1', 'Rxc6', { best: 'Rc3', reply: 'dxc6 Kd2' });
  assert.deepEqual([t.habit, t.why], ['trade', 'You take a knight, but then my pawn takes your rook.']);
  // Near miss: Rxd5 looks free, but Re1 is mate then. The engine's line leaves the knight alone, so nothing is claimed.
  assert.ok(!/take/.test(why('4r1k1/5ppp/5n2/8/8/8/5PPP/3R2K1 b - - 0 1', 'Nd5', { kind: 'inaccuracy', now: 60, reply: 'g3 Nf6', best: 'h6' })));
  // The engine's own line comes out no better in material: true, but only a fact.
  const pawn = say('3r4/6kp/1p6/p5p1/3p4/7P/PP2B3/2R2K2 b - - 1 29', 'b5', { kind: 'inaccuracy', before: -359, now: 455, best: 'd3 Rc7+ Kf6 Bd1 h5 Rc6+ Ke5 Bxh5 a4', reply: 'Bxb5 h5 Ke2 Rb8 a4 Kf6 Rf1+ Ke5' });
  assert.deepEqual([pawn.sort, pawn.why], ['fact', 'My bishop can take your pawn on b5 for nothing.']);
  assert.ok(!/take/.test(why('6k1/5ppp/8/8/8/2r5/3R1PPP/6K1 b - - 0 1', 'Rc2', { kind: 'inaccuracy', now: 60, reply: 'g3 Kf8', best: 'h6' })), 'Rxc2 was legal, and the line does not play it');
});

test('what the move had to do with it: a guard moved, a line opened, a threat not seen', () => {
  const guard = say('4k3/8/8/2b5/3B4/5N2/8/4K3 w - - 0 1', 'Ng5', { best: 'Bxc5 Kf7', reply: 'Bxd4 Kd2' });
  assert.deepEqual([guard.habit, guard.why], ['guard', 'Your knight was guarding your bishop on d4. Now my bishop can take it for nothing.']);
  const opened = say('4k3/4r3/8/8/4N3/8/4Q3/6K1 w - - 0 1', 'Ng3', { now: 700, best: 'Qh5+', reply: 'Rxe2 Nxe2' });
  assert.equal(opened.habit, 'opened');
  assert.match(opened.why, /^Your knight was in the way of my rook\. Now it can take your queen on e2, and all you get back is a rook\.$/);
  const last = say('4k3/8/8/2p5/8/3B4/7P/4K3 b - - 0 1', 'h3', { prev: 'c4', best: 'Bxc4', reply: 'cxd3 Kd2 Kd7 Kxd3' });
  assert.deepEqual([last.habit, last.why], ['threat', 'After my last move, your bishop on d3 was open to capture, and it still is: my pawn can take it for nothing.']);
  const old = say('4k3/8/8/4n3/5P2/8/8/6K1 b - - 0 1', 'Kf8', { best: 'Nc4', reply: 'fxe5' });
  assert.match(old.why, /^Your knight on e5 was already open to capture, and it still is: my pawn can take it for nothing\.$/);
  assert.equal(old.better, 'Nc4 was better: it gets your knight out of danger.');
});

test('a guard pinned to its king is no guard', () => {
  const pinned = say('4k3/3n4/8/1B2p3/8/5N2/8/4K3 w - - 0 1', 'Kd2', { kind: 'miss', best: 'Nxe5 Ke7', reply: 'Kd8' });
  assert.equal(pinned.why, 'You could have taken my pawn on e5 with Nxe5 for nothing. My knight on d7 looks like a guard, but it’s pinned to my king.');
  // Near miss: with the king off the diagonal the knight does guard.
  assert.ok(!/e5/.test(why('5k2/3n4/8/1B2p3/8/5N2/8/4K3 w - - 0 1', 'Kd2', { kind: 'inaccuracy', now: 60, best: 'Ba4', reply: 'Ke7' })));
});

test('fork', () => {
  assert.equal(why('r3k3/8/8/3N4/8/8/8/4K3 w q - 0 1', 'Kd2', { kind: 'miss', best: 'Nc7+ Kd7 Nxa8', reply: 'Kd7' }), 'You had Nc7+: your knight attacks my king and my rook on a8 at once, and nothing can take it.');
  assert.equal(why('4k3/8/8/8/3n4/8/P7/R3K3 w - - 0 1', 'a3', { best: 'Kd2', reply: 'Nc2+ Kd2 Nxa1' }), 'That doesn’t stop Nc2+: my knight attacks your king and your rook on a1 at once, and nothing can take it.');
  // Near miss: the knight hits both again, but a bishop takes it. The line gives the knight up for nothing, and no fork is named.
  const loses = say('r3k3/8/3b4/3N4/8/8/8/4K3 w q - 0 1', 'Nc7+', { best: 'Kd2', reply: 'Bxc7 Kd2' });
  assert.ok(!/at once/.test(loses.why + loses.better));
  assert.equal(loses.why, 'My bishop can take your knight on c7 for nothing.');
});

test('pin, skewer, and a piece held to its king', () => {
  assert.equal(why('4k3/8/8/8/2n5/8/5PPP/3R2K1 b - - 0 1', 'Ne5', { best: 'Ke7', reply: 'Re1 Kd7 Rxe5' }), 'That allows Re1: it pins your knight on e5 to your king, and I can take it next.');
  // Near miss: a pawn guards the knight, the line doesn't win it, and the pin isn't mentioned.
  assert.ok(!/pin/.test(why('4k3/8/3p4/8/2n5/8/5PPP/3R2K1 b - - 0 1', 'Ne5', { kind: 'inaccuracy', now: 60, best: 'Ke7', reply: 'Re1 Kd7 f4 Nc4' })));
  assert.equal(why('r7/8/3k4/8/8/8/6PP/5BK1 b - - 0 1', 'Kd5', { best: 'Kc5', reply: 'Bc4+ Kxc4', kind: 'inaccuracy', now: -300 }).includes('falls'), false, 'the slider is simply taken');
  assert.equal(why('r7/8/4k3/8/8/8/6PP/5BK1 b - - 0 1', 'Kd5', { best: 'Kf6', reply: 'g4 Ke6 Bg2 Ra2', kind: 'inaccuracy', now: 60 }).includes('falls'), false);
  assert.equal(why('r7/8/4k3/8/8/8/7P/5BK1 b - - 0 1', 'Kd5', { best: 'Kf6', reply: 'Bg2+ Ke6 Bxa8' }), 'That allows Bg2+: it checks your king, and when the king moves, your rook on a8 falls.');
  assert.equal(why('r1b1rk2/6p1/p2Q3p/1pppnP2/q7/2PB3P/PP3P2/R3K2R b KQ - 5 23', 'Re7', { best: 'Kg8 Qxd5+ Kh8 O-O Nxd3 Qxd3', before: 584, now: -426, kind: 'inaccuracy', reply: 'f6 Nxd3+ Kd2 Qf4+ Qxf4 Nxf4 fxe7+ Ke8 a4' }), 'That allows f6: it attacks your rook on e7, which is pinned to your king and can’t move.');
});

test('trapped, uncovered, guard taken, two loose at once', () => {
  assert.equal(why('5k1N/7p/8/8/8/8/8/4K3 w - - 0 1', 'Kd2', { best: 'Ng6+', reply: 'Kg7 Ke2 Kxh8' }), 'That allows Kg7: your knight on h8 is attacked and has no safe square to go to.');
  // Near miss: without the pawn on h7 the knight gets out through g6.
  assert.ok(!/safe square/.test(why('5k1N/8/8/8/8/8/8/4K3 w - - 0 1', 'Kd2', { kind: 'inaccuracy', now: 60, best: 'Ng6+', reply: 'Kg7 Ke2 Kf6' })));
  assert.equal(why('5bk1/7p/8/8/8/8/4N3/4R1K1 b - - 0 1', 'Be7', { best: 'Bc5+', reply: 'Nc3 h6 Rxe7' }), 'That allows Nc3: it opens the way for my rook on e1 to take your bishop on e7.');
  // Near miss: the knight steps off the queen's file, but a pawn still stands on it.
  const shut = say('r1bqkb1r/1ppp1pp1/p1n2n1p/8/2BNP3/2N5/PPP2PPP/R1BQ1RK1 b kq - 0 7', 'Bc5', { before: 60, now: 300, best: 'Ne5', reply: 'Nxc6 dxc6 Qxd8+ Kxd8' });
  assert.ok(!/opens the way|guarded/.test(shut.why), shut.why);
  assert.equal(why('6k1/1p3ppp/2n5/1B2p3/8/5N2/8/6K1 b - - 0 1', 'h6', { best: 'f6', now: 120, reply: 'Bxc6 bxc6 Nxe5' }), 'That doesn’t stop Bxc6: it takes the knight that guarded your pawn on e5, and that falls next.');
  const two = say('r1b2rk1/ppp2ppp/2n5/2b5/4p2q/1P5P/P1PPBPP1/1RBQ1RK1 b - - 1 13', 'Qg5', { before: 751, now: -76, best: 'Bxh3 d4 Nxd4 Be3 Nxe2+ Qxe2', reply: 'd4 Qe7 dxc5 Rd8 Qe1 Qxc5 c4 Qd6' });
  assert.equal(two.why, 'That allows d4: it leaves both your queen on g5 and your bishop on c5 open to capture.');
});

test('a guard that can’t afford to take back', () => {
  const r = say('2r1qrk1/ppp2pp1/5n1p/5R2/3P4/2B2Q2/PPP3PP/R6K b - - 11 22', 'Qe4', { before: -72, now: 548, best: 'Qe7 Qxb7', reply: 'Rxf6 Qxf3 Rxf3 Ra8 Kg1' });
  assert.equal(r.why, 'That allows Rxf6: it takes your knight on f6. That looks guarded, but if you take back, I take your queen on e4.');
  // Near miss: the engine doesn't take back here either, but nothing on the board shows why, so it isn't said.
  const pawn = say('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'f3', { kind: 'mistake', before: 65, now: 65, best: 'exd5 c6 dxc6 Nxc6 Bc4', reply: 'e5 d4 dxe4 dxe5' });
  assert.equal(pawn.sort, 'fact');
  assert.ok(!/looks guarded/.test(pawn.why), pawn.why);
  // Taken en passant, the pawn isn't on the square it would be taken back on, so that isn't said of it (found by the unseen games: soeJ8zOl, 16...c5).
  const ep = say('r2qr1k1/1pp2ppb/p4n1p/3P2P1/2PQp3/2N1B2P/PPP2P2/2KR3R b - - 0 16', 'c5', { kind: 'mistake', best: 'hxg5 Bxg5', reply: 'dxc6 Qxd4 Rxd4 hxg5 cxb7 Rab8' });
  assert.doesNotMatch(ep.why, /on c6|looks guarded/);
});

test('a short run of moves is told; a long one is only a fact', () => {
  const r = say('rnbqkb1r/ppp2ppp/8/4p3/4n3/N7/PPP2PPP/R1BQKBNR w KQkq - 0 6', 'Ke2', { before: -162, now: 721, best: 'Qxd8+ Kxd8 Nc4', reply: 'Qxd1+ Kxd1 Nxf2+ Ke1 Nxh1 Be3' });
  assert.deepEqual([r.sort, r.why], ['reason', 'That allows Qxd1+: after Kxd1, Nxf2+, Ke1, Nxh1, I’ve won a rook and a pawn.']);
  assert.equal(why('2qrr1k1/pp1b2pp/5p2/8/3Q1B2/1P3P2/P5PP/2R2RK1 b - - 3 22', 'Qa8', { before: 6, now: 445, best: 'Bc6 Qb4', reply: 'Bc7 Bb5 Bxd8 Bxf1 Bxf6 gxf6 Rxf1 Qd8 Qxa7' }), 'That allows Bc7: it attacks your rook on d8, and the engine finds no good way for you to save it. The engine sees more trouble after that.');
  const slow = say('rnb1k1nr/pppp1ppp/1q6/2b1N1B1/4P3/3P4/PPP2PPP/RN1QKB1R b KQkq - 0 5', 'f6', { before: 220, now: 437, best: 'Bxf2+ Ke2 Qxb2', reply: 'Qh5+ g6 Nxg6 Bxf2+ Kd1 hxg6 Qxh8 Kf7 Qh7+' });
  assert.equal(slow.sort, 'fact');
  assert.match(slow.why, /^It takes a few moves to show, but the engine’s line starts Qh5\+ and wins me /);
  assert.equal(why('5rk1/8/7p/p2Q4/1p3P2/6PP/P4q2/7K b - - 0 50', 'Kg7', { before: 609, now: -50, best: 'Rf7 Qd8+ Kg7', reply: 'Qe5+ Kf7 Qd5+ Ke7 Qe5+ Kd7' }), 'That lets me check you again and again: Qe5+, Qd5+, Qe5+.');
});

test('mate: named only when the line ends in it', () => {
  assert.equal(why('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h3', { kind: 'miss', before: MATE - 1, now: -300, best: 'Rd8#', reply: 'h6' }), 'You had checkmate with Rd8.');
  assert.equal(why('r5k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1', 'Ra2', { now: MATE - 1, best: 'h6', reply: 'Rd8#' }), 'That allows Rd8, checkmate.');
  assert.equal(why('6k1/5ppp/8/8/8/8/3R1PPP/3R2K1 b - - 0 1', 'Kh8', { now: MATE - 1, best: 'h6', reply: 'Rd8#' }), 'That allows Rd8, checkmate.');
  // The line stops short of the mate the score promises: a forced mate, but no count of moves that can't be shown.
  const long = say('r5k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1', 'Ra2', { now: MATE - 15, best: 'h6', reply: 'Rd7' });
  assert.equal(long.why, 'That gives me a forced mate, though a long one, starting with Rd7.');
  // Near miss: a check on the back rank with somewhere to go is not mate, and mate isn't mentioned.
  assert.ok(!/mate/.test(why('r5k1/5pp1/7p/8/8/8/5PPP/3R2K1 b - - 0 1', 'Ra2', { kind: 'inaccuracy', now: 60, best: 'Ra4', reply: 'Rd8+ Kh7' })));
});

test('a won game let go as a draw', () => {
  const dead = say('7k/8/5K2/8/8/8/6Q1/8 w - - 0 1', 'Qg6', { before: 5000, now: 0, best: 'Qg7#' });
  assert.deepEqual([dead.habit, dead.why], ['stalemate', 'That’s stalemate: I’m not in check and I have no legal move, so it’s a draw.']);
  const f = '8/pp3pk1/6p1/1N5r/5bb1/3B4/PPPP1PP1/RNB2RK1 w - - 4 23', o = { kind: 'miss', before: 1067, now: 0, best: 'f3 Bd7' };
  assert.equal(why(f, 'Nxa7', { ...o, reply: 'Bh2+ Kh1 Be5+ Kg1' }), 'That lets me keep checking, starting with Bh2+, and the best you can get is a draw.');
  // Near misses: a check or two that doesn't come round again, and a line that comes round with the score not level.
  assert.ok(!/draw/.test(why(f, 'Nxa7', { ...o, reply: 'Bh2+ Kh1' })));
  assert.ok(!/draw/.test(why(f, 'Nxa7', { ...o, now: -300, reply: 'Bh2+ Kh1 Be5+ Kg1' })));
});

test('pawns that get through', () => {
  const r = say('8/1P6/8/8/8/6k1/8/6K1 w - - 0 1', 'Kf1', { kind: 'miss', before: 900, now: 0, best: 'b8=Q+ Kf3 Qb3+ Ke4', reply: 'Kf3' });
  assert.deepEqual([r.habit, r.why], ['push', 'You had b8=Q+: your pawn promotes.']);
  assert.equal(why('8/1P6/8/8/8/6k1/8/6K1 w - - 0 1', 'Kf1', { kind: 'miss', before: 900, now: 0, best: 'b8=R Kf3', reply: 'Kf3' }), 'You had b8=R: your pawn promotes.', 'no queen is promised');
  assert.equal(why('8/8/1P6/8/8/6k1/8/6K1 w - - 0 1', 'Kf1', { kind: 'miss', before: 900, now: 0, best: 'b7 Kf3 b8=Q Ke4', reply: 'Kf3' }), 'You had b7: your pawn gets through and promotes on b8.');
});

test('facts are kept apart from reasons, and no reason is admitted', () => {
  const open = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1';
  const big = say(open, 'Ng1', { kind: 'mistake', before: 30, now: 150, best: 'Bb5 a6', reply: 'Nf6 Nc3' });
  assert.equal(big.sort, 'none');
  assert.match(big.why, /^The engine prefers Bb5 by about 2 pawns, but I can’t point to one clear reason\./);
  const small = say(open, 'Ng1', { kind: 'inaccuracy', before: 30, now: 60, best: 'Bb5 a6', reply: 'Nf6 Nc3' });
  assert.deepEqual([small.sort, small.why], ['fact', 'Bb5 was better: it brings out a new piece. You have three knights and bishops still at home.']);
  const fact = (how, ...a) => { const r = say(...a); assert.deepEqual([r.sort, r.how], ['fact', how], r.why); };
  const slip = { kind: 'inaccuracy', now: 60 };
  fact('centre', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'g4', { ...slip, best: 'e4', reply: 'd5' });
  fact('castle', '4k3/p7/8/8/8/8/P7/4K2R w K - 0 1', 'Rh2', { ...slip, best: 'O-O', reply: 'Ke7' });
  fact('castle-lost', '3qk3/p7/8/8/8/8/P7/3QK2R w K - 0 1', 'Ke2', { ...slip, best: 'Qb3', reply: 'Qe7+ Kf1' });
  fact('tempo', 'r2qkbnr/pb1pppp1/1pn4p/2p5/2B1P3/2N2N2/PPPP1PPP/R1BQR1K1 b kq - 3 6', 'Nf6', { ...slip, best: 'e6 d4', reply: 'e5 Ng8 d4 cxd4 Nxd4' });
  fact('other-way', 'r4rk1/1p3pp1/p2p3p/4p1q1/P3P3/2Nn1QPb/1PPR1P1P/3R2K1 w - - 0 25', 'Rxd3', { now: 252, best: 'Qxd3 Kh8', reply: 'Bg4 Qg2 Bxd1 Rxd1' });
  fact('push', '6k1/5ppp/2B5/4P3/P1p2P2/r5P1/2K4P/8 b - - 2 36', 'Ra2+', { ...slip, best: 'c3 f5', reply: 'Kc3 f6' });
  fact('king', '4r3/6kp/8/4pp2/2B5/1P1P2KP/P4PP1/8 w - - 0 27', 'f3', { ...slip, best: 'Kf3 Ra8', reply: 'f4+ Kh4' });
  fact('file', 'rnbq1rk1/pp3p1p/3b1np1/8/2B5/2N1B3/PPPQNPPP/R4RK1 w - - 0 14', 'Bg5', { ...slip, best: 'Rad1 a6', reply: 'Be7 Nd4' });
  fact('attack', 'r1b1k1nN/p5pp/2p2n2/2b1p3/2p1P3/2N5/PPP1KPPP/R1B4R w q - 1 12', 'Rd1', { ...slip, best: 'Be3 Bxe3 Kxe3', reply: 'Bd4 f3' });
  fact('shield', '3r2k1/5ppp/8/8/8/8/5PPP/1Q1R2K1 w - - 0 1', 'g4', { ...slip, best: 'Rc1', reply: 'Rd4 Re1' });
});

test('praise for what earns it, and silence for the rest', () => {
  const good = { kind: 'best', before: 300, now: -300 };
  const free = '4k3/8/8/8/3n4/8/8/B3K3 w - - 0 1';
  assert.equal(why(free, 'Bxd4', { ...good, best: 'Bxd4 Ke7', reply: 'Ke7' }), 'Well spotted: my knight on d4 was there for nothing.');
  assert.equal(say(free, 'Bxd4', { ...good, kind: 'good', best: 'Bxd4 Ke7', reply: 'Ke7' }), null, 'nothing for a move labelled good');
  assert.equal(say(free, 'Bxd4', { ...good, before: 1200, best: 'Bxd4 Ke7', reply: 'Ke7' }), null, 'nor when the game is won already');
  assert.equal(say('4k3/8/8/8/8/8/8/B3K3 w - - 0 1', 'Kd2', { ...good, best: 'Kd2 Ke7', reply: 'Ke7' }), null, 'a quiet good move passes without a word');
  assert.equal(say('4k3/8/8/2b5/3P4/8/8/B3K3 b - - 0 1', 'Bxd4', { ...good, prev: 'Bxd4', best: 'Bxd4 Ke7', reply: 'Ke7' }), null, 'taking back speaks for itself');
  // The capture this king move comes to was there without it: no credit for it.
  assert.equal(say('4k3/1b6/8/3N4/8/8/8/6K1 b - - 0 1', 'Kf7', { ...good, best: 'Kf7 Kf2 Bxd5', reply: 'Kf2 Bxd5' }), null);
  assert.equal(why('4k3/8/8/3p4/4N3/8/8/4K3 w - - 0 1', 'Nc3', { ...good, best: 'Nc3 Ke7', reply: 'Ke7' }), 'Good: my pawn was attacking your knight, and now it’s safe.');
  assert.equal(why('4k3/8/8/3p4/4N3/8/3P4/4K3 w - - 0 1', 'Nc3', { ...good, kind: 'great', best: 'Nc3 Ke7', reply: 'Ke7', alt: { score: -300, line: 'd3 dxe4 dxe4 Kd7' } }), 'You found the one that works. The next best, d3, loses a knight for a pawn.');
  assert.equal(why('4k3/8/8/3p4/4N3/8/3P4/4K3 w - - 0 1', 'Nc3', { ...good, kind: 'great', best: 'Nc3 Ke7', reply: 'Ke7', alt: { score: -300, line: 'd3' } }), 'You found the one that works. Every other move was a mistake or worse.');
  assert.equal(why('r1r5/1b1p1pk1/pqn1p1p1/1p1nP1N1/8/P2Q4/1P1B1PPP/1BR2RK1 w - - 7 22', 'Nxf7', { ...good, kind: 'brilliant', best: 'Nxf7 Nce7', reply: 'Nce7 Rxc8 Rxc8 Nd6' }), 'You offered your knight, and the engine agrees it works.');
  assert.equal(say('6k1/5ppp/8/8/8/3Q4/8/3R2K1 w - - 0 1', 'Qd8#', { ...good, best: 'Qd8#' }), null, 'mate needs no comment');
});

test('the measured sets: the committed results are what she says today, and every slip gets an answer', async () => {
  const { comment } = await import('../tools/explain-set.mjs'), { readFileSync } = await import('node:fs');
  const read = (f) => JSON.parse(readFileSync(new URL(`../review/coach/${f}.json`, import.meta.url), 'utf8'));
  for (const set of ['tuning', 'held-out']) {
    const rows = read(set), results = read(`${set}-results`);
    assert.equal(rows.length, 150);
    rows.forEach((r, i) => {
      const s = comment(r), w = results[i];
      assert.deepEqual([r.id, s?.sort ?? 'quiet', s?.why ?? '', s?.better ?? ''], [w.id, w.sort, w.why, w.better], r.id);
      if (['inaccuracy', 'mistake', 'miss', 'blunder'].includes(r.kind)) assert.ok(s.why && HABITS[s.habit], r.id);
    });
  }
});

// 29 December rank 2: a review names the sides. The side that moved owns "the" pieces, the other side is always named.
test('in a review nobody is "I" or "you"', async () => {
  assert.equal(neutral('My pawn can take your bishop on c4 for nothing.', 0), 'Black’s pawn can take the bishop on c4 for nothing.');
  assert.equal(neutral('My pawn can take your bishop on c4 for nothing.', 1), 'White’s pawn can take the bishop on c4 for nothing.');
  assert.equal(neutral('You take a knight, but then my pawn takes your rook.', 1), 'Black takes a knight, but then White’s pawn takes the rook.');
  assert.equal(neutral('I’d just taken on e5, and you could have taken back with Nxe5.', 0), 'Black had just taken on e5, and White could have taken back with Nxe5.');
  assert.equal(neutral('That’s stalemate: I’m not in check and I have no legal move, so it’s a draw.', 0), 'That’s stalemate: Black is not in check and Black has no legal move, so it’s a draw.');
  assert.equal(neutral('Your knight was in the way of my rook. Now it can take your queen on e2, and all you get back is a rook.', 0), 'The knight was in the way of Black’s rook. Now it can take the queen on e2, and all White gets back is a rook.');
  assert.equal(neutral('That lets me keep checking, starting with Qe1+, and the best you can get is a draw.', 0), 'That lets Black keep checking, starting with Qe1+, and the best White can get is a draw.');
  // Every reason in the measured sets, for both sides: no "I" or "you" is left, the grammar holds, and the squares are the same.
  const { comment } = await import('../tools/explain-set.mjs'), { readFileSync } = await import('node:fs');
  let n = 0;
  for (const set of ['tuning', 'held-out']) for (const r of JSON.parse(readFileSync(new URL(`../review/coach/${set}.json`, import.meta.url), 'utf8'))) {
    const s = comment(r);
    if (s?.sort !== 'reason') continue;
    const t = neutral(s.why, r.side === 'w' ? 0 : 1), at = (x) => x.match(/[a-h][1-8]/g);
    n++;
    assert.ok(!/\b(I|me|my|mine|you|your|yours)\b/i.test(t), t);
    assert.ok(!/\b(White|Black) (take|have|come|get|give|win|are|am)\b/.test(t), t);
    assert.deepEqual(at(t), at(s.why), t);
  }
  assert.ok(n > 60, `${n} reasons`);
});

test('a mate whose line stops short of it: a short one isn’t called long, and the line is the start of that mate', () => {
  const at = 'r1b2knr/ppN2ppp/5b2/4B3/2q1P3/5Q2/PPP2PPP/3R1RK1 w - - 0 14', M = (n) => MATE - 2 * n + 1; // mate in n for the side to move
  const short = say(at, 'Bxf6', { kind: 'miss', before: M(3), now: 775, best: 'Qa3+', reply: 'gxf6' });
  assert.deepEqual([short.why, short.line.after, short.line.moves], ['You had a forced mate in 3, starting with Qa3+.', false, ['f3a3']]);
  const long = say(at, 'Bxf6', { kind: 'miss', before: M(7), now: 775, best: 'Qa3+ Qb4 Qxb4+', reply: 'gxf6' });
  assert.deepEqual([long.why, long.line.moves], ['You had a forced mate, though a long one, starting with Qa3+.', ['f3a3', 'c4b4', 'a3b4']]);
  const let7 = say('r1b2knr/ppN1bppp/8/4B3/2q1P3/5Q2/PPP2PPP/3R1RK1 b - - 0 13', 'Bf6', { before: 0, now: M(7), best: 'Bg5', reply: 'Qa3+ Qb4 Qxb4+' });
  assert.deepEqual([let7.why, let7.line.after, let7.line.moves, let7.arrows], ['That gives me a forced mate, though a long one, starting with Qa3+.', true, ['f3a3', 'c4b4', 'a3b4'], [[0x20 + 5, 0x20]]]);
});
