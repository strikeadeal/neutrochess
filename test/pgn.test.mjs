// Reading a pasted FEN or PGN game (src/pgn.js, DECISIONS §26).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFen, readPgn, readGame } from '../src/pgn.js';
import { START_FEN } from '../src/chess.js';

test('a FEN: the start, a four-part FEN, and rights the position can\'t have are dropped', () => {
  assert.deepEqual(readFen(START_FEN), { fen: START_FEN });
  assert.equal(readFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3').fen, 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'); // no black pawn can take on e3
  assert.equal(readFen('4k3/8/8/8/8/8/8/R3K3 w KQkq - 3 40').fen, '4k3/8/8/8/8/8/8/R3K3 w Q - 3 40');
  assert.equal(readFen('rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3').fen, 'rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3');
});

test('a FEN that is malformed, impossible or finished is refused, with the reason', () => {
  const no = (fen, re) => { const r = readFen(fen); assert.ok(r.error && re.test(r.error), `${fen}: ${r.error}`); };
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1', /eight ranks/);
  no('rnbqkbnr/pppppppp/9/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', /Rank 6/);
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNX w KQkq - 0 1', /Rank 1/);
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1', /side to move/);
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w QK - 0 1', /Castling/);
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq e3 0 1', /en passant/);
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - x 1', /whole numbers/);
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKKNR w KQkq - 0 1', /one king/);
  no('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQ1BNR w kq - 0 1', /one king/);
  no('Pnbqkbnr/pppppppp/8/8/8/8/1PPPPPPP/RNBQKBNR w KQkq - 0 1', /first or last rank/);
  no('rnbqkbnr/pppppppp/8/8/8/P7/PPPPPPPP/RNBQKBNR w KQkq - 0 1', /more pieces/);
  no('4k3/8/8/8/8/8/4R3/4K3 w - - 0 1', /just moved is in check/);
  no('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', /checkmate/);
  no('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', /stalemate/);
  no('4k3/8/8/8/8/8/8/4K3 w - - 0 1', /material/);
  no('4k3/8/8/8/8/8/8/R3K3 w - - 100 80', /fifty/);
  no('a b c', /four to six/);
});

// As NeutroChess exports a game (app.js pgn()): tags, a comment, numbered moves, the result.
const OWN = `[Event "Casual game"]
[Site "NeutroChess"]
[Date "2026.12.07"]
[Round "-"]
[White "You"]
[Black "Pip (Level 1)"]
[Result "*"]
[Termination "unterminated"]

{Hints: 1, takebacks: 0} 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. O-O *
`;

test('a PGN game: NeutroChess\'s own export reads back move for move', () => {
  const r = readPgn(OWN);
  assert.equal(r.fen, START_FEN);
  assert.deepEqual(r.moves, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'e1g1']);
  assert.equal(r.tags.Black, 'Pip (Level 1)');
  assert.deepEqual(readGame(OWN), { kind: 'pgn', fen: START_FEN, moves: r.moves, tags: r.tags });
});

test('a PGN game: comments, variations, glyphs, clock comments, other spellings of moves, and a set-up position', () => {
  const lichess = `[Event "Rated blitz"]\n[White "A \\"Quote\\" B"]\n[Black "C"]\n\n1. e4 { [%clk 0:03:00] } 1... c5 $1 2. Nf3!? (2. Nc3 Nc6 (2... d6) 3. f4) 2... d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be2 e5 7. Nb3 Be7 8. 0-0 O-O 9. Nb3d2?? 1/2-1/2`;
  const r = readPgn(lichess);
  assert.equal(r.error, undefined, r.error);
  assert.equal(r.tags.White, 'A "Quote" B');
  assert.equal(r.moves.length, 17);
  assert.deepEqual(r.moves.slice(-3), ['e1g1', 'e8g8', 'b3d2']); // 0-0 and O-O, and Nb3d2, a knight over-specified
  const promo = readPgn('[SetUp "1"]\n[FEN "8/P6k/8/8/8/8/6pK/8 w - - 0 50"]\n\n50. a8Q g1=N+ 51. Kh1 *');
  assert.deepEqual(promo.moves, ['a7a8q', 'g2g1n', 'h2h1']);
  assert.equal(promo.fen, '8/P6k/8/8/8/8/6pK/8 w - - 0 50');
  const fenOnly = readPgn('[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/8/R3K3 w Q - 0 1"]\n\n*');
  assert.deepEqual(fenOnly.moves, []);
});

test('a PGN that isn\'t one playable game is refused, with the reason', () => {
  const no = (pgn, re) => { const r = readPgn(pgn); assert.ok(r.error && re.test(r.error), `${pgn}: ${r.error}`); };
  no('1. e4 e5 2. Ke3 *', /Move 2 for White, Ke3, isn't a legal move/);
  no('1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd8 4. Nf3 Nf6 5. N1e2 *', /Move 5 for White/); // N1e2 doesn't exist
  no('[FEN "4k3/8/8/8/8/8/1N3N2/4K3 w - - 0 1"]\n\n1. Nd3 *', /could be more than one move/);
  no('[FEN "8/P6k/8/8/8/8/8/7K w - - 0 1"]\n\n1. a8 *', /isn't a legal move/); // a promotion names its piece
  no(OWN + '\n' + OWN, /more than one game/);
  no('1. e4 e5 1-0 1. d4 d5 *', /more than one game/);
  no('1. f3 e5 2. g4 Qh4# 0-1', /checkmate/);
  no('1. e4 (1. d4 *', /bracket/);
  no('[FEN "8/8/8/8/8/8/8/8 w - - 0 1"]\n\n*', /starting position: Each side needs exactly one king/);
  no('[Event "?"]\n\n*', /no moves/);
  assert.match(readGame('  ').error, /Paste a position/);
  assert.equal(readGame('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -').kind, 'fen');
  assert.match(readGame('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w').error, /four to six/);
  assert.match(readGame('rnbqkbnr/pppp').error, /four to six/); // half typed: still read as a FEN
  assert.match(readGame('1/2-1/2').error, /no moves/);
});
