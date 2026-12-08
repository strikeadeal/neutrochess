// Reading a position or a game someone pastes (DECISIONS §26): a FEN, or one game in PGN. Strict about form, and only a
// position that can still be played is accepted. No DOM, no engine: the rules core does the checking.
import { Position, START_FEN, PAWN, KING, WHITE, FLAG_CASTLE, moveFrom, moveTo, movePromo, sqFromName } from './chess.js';

const OVER = { checkmate: 'checkmate', stalemate: 'stalemate', insufficient: 'not enough material to mate', fifty: 'the fifty-move rule', threefold: 'threefold repetition' };
const over = (st) => `It's already over there: ${OVER[st.reason]}.`;

// A FEN: { fen } (as the rules core writes it: castling rights the pieces can't have are dropped, as is an en passant
// square no pawn can take on), or { error } in words a player can act on.
export function readFen(text) {
  const f = String(text).trim().split(/\s+/);
  if (f.length < 4 || f.length > 6) return { error: 'A FEN has four to six parts, separated by spaces.' };
  const ranks = f[0].split('/');
  if (ranks.length !== 8) return { error: 'A FEN position has eight ranks, separated by "/".' };
  for (let i = 0; i < 8; i++) {
    if (!/^[pnbrqkPNBRQK1-8]+$/.test(ranks[i]) || [...ranks[i]].reduce((n, c) => n + (+c || 1), 0) !== 8) return { error: `Rank ${8 - i} doesn't describe eight squares.` };
  }
  if (!/^[wb]$/.test(f[1])) return { error: 'The side to move must be w or b.' };
  if (!/^(-|K?Q?k?q?)$/.test(f[2])) return { error: 'Castling must be "-" or some of KQkq, in that order.' };
  if (!/^(-|[a-h][36])$/.test(f[3]) || (f[3] !== '-' && f[3][1] !== (f[1] === 'w' ? '6' : '3'))) return { error: 'The en passant square doesn\'t fit the side to move.' };
  if ((f[4] && !/^\d+$/.test(f[4])) || (f[5] && !/^[1-9]\d*$/.test(f[5]))) return { error: 'The move counters must be whole numbers.' };
  const kings = (c) => f[0].split(c).length - 1;
  if (kings('K') !== 1 || kings('k') !== 1) return { error: 'Each side needs exactly one king.' };
  if (/[pP]/.test(ranks[0] + ranks[7])) return { error: 'Pawns can\'t stand on the first or last rank.' };
  for (const [side, re] of [['White', /[PNBRQK]/g], ['Black', /[pnbrqk]/g]]) {
    const all = f[0].match(re) || [];
    if (all.length > 16 || all.filter((c) => c.toLowerCase() === 'p').length > 8) return { error: `${side} has more pieces than a game can have.` };
  }
  const pos = new Position(f.join(' '));
  if (pos.isAttacked(pos.kings[pos.side ^ 1], pos.side)) return { error: 'The side that just moved is in check.' };
  const st = pos.status();
  if (st) return { error: over(st) };
  return { fen: pos.fen() };
}

// One move in SAN against the legal moves: over-specified or under-decorated SAN still finds its move (Ngf3 for Nf3,
// e8Q for e8=Q, 0-0 for O-O), and only exactly one legal move is accepted.
function sanMove(pos, tok) {
  const t = tok.replace(/[+#!?]+$/, '');
  const castle = /^(O-O|0-0)(-O|-0)?$/.exec(t);
  if (castle) return pos.legalMoves().filter((m) => (m & FLAG_CASTLE) && (moveTo(m) > moveFrom(m)) === !castle[2]);
  const s = /^([NBRQK])?([a-h])?([1-8])?[x:]?([a-h][1-8])(?:=?\(?([NBRQnbrq])\)?)?$/.exec(t);
  if (!s) return [];
  const type = s[1] ? ' PNBRQK'.indexOf(s[1]) : PAWN, to = sqFromName(s[4]), promo = s[5] ? ' pnbrqk'.indexOf(s[5].toLowerCase()) : 0;
  const file = s[2] ? s[2].charCodeAt(0) - 97 : -1, rank = s[3] ? +s[3] - 1 : -1;
  return pos.legalMoves().filter((m) => !(m & FLAG_CASTLE) && (pos.board[moveFrom(m)] & 7) === type && moveTo(m) === to && movePromo(m) === promo
    && (file < 0 || (moveFrom(m) & 7) === file) && (rank < 0 || moveFrom(m) >> 4 === rank));
}

// One game in PGN: { fen (where it starts), moves (UCI), tags }, or { error }. Comments, variations and annotation
// glyphs are skipped; a second game is refused, as is a game that's already over.
export function readPgn(text) {
  const tags = {};
  let twice = false;
  let body = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n')
    .replace(/\[(\w+)\s+"((?:[^"\\]|\\.)*)"\s*\]/g, (_, k, v) => { if (k in tags) twice = true; tags[k] = v.replace(/\\(.)/g, '$1'); return ' '; })
    .replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
  for (let before = ''; before !== body;) { before = body; body = body.replace(/\([^()]*\)/g, ' '); } // variations, innermost first
  if (twice) return { error: 'That\'s more than one game. Paste one game at a time.' };
  if (/[()[\]{}]/.test(body)) return { error: 'A bracket in the game is never closed.' };
  const tokens = body.replace(/\$\d+/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').split(/\s+/).filter(Boolean);
  let fen = START_FEN;
  if (tags.FEN) {
    const r = readFen(tags.FEN);
    if (r.error) return { error: `Its starting position: ${r.error}` };
    fen = r.fen;
  }
  const pos = new Position(fen), moves = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) {
      if (i < tokens.length - 1) return { error: 'That\'s more than one game. Paste one game at a time.' };
      break;
    }
    const found = sanMove(pos, tok);
    if (found.length !== 1) {
      const no = pos.full, who = pos.side === WHITE ? 'White' : 'Black';
      return { error: `Move ${no} for ${who}, ${tok}, ${found.length ? 'could be more than one move' : 'isn\'t a legal move there'}.` };
    }
    moves.push(pos.uci(found[0]));
    pos.make(found[0]);
  }
  if (!moves.length && !tags.FEN) return { error: 'There are no moves in that game.' };
  const st = pos.status();
  if (st) return { error: over(st) };
  return { fen, moves, tags };
}

// What a player pasted: a FEN (its first part has the ranks' slashes, which no PGN move has) or a PGN game.
export function readGame(text) {
  const t = String(text || '').trim(), first = t.split(/\s/)[0];
  if (!t) return { error: 'Paste a position (FEN) or a game (PGN).' };
  if (first.includes('/') && first !== '1/2-1/2') { const r = readFen(t); return r.error ? r : { kind: 'fen', fen: r.fen, moves: [] }; }
  const r = readPgn(t);
  return r.error ? r : { kind: 'pgn', fen: r.fen, moves: r.moves, tags: r.tags };
}
