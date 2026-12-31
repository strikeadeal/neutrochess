// Endings (DECISIONS.md#endings): seven endings played out against the engine, and what Bea says when a won one stands still.
// Plain functions and text. No DOM and no engine: test/endings.test.mjs plays every lesson through.
import { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, WHITE, VALUE, moveFrom, moveTo } from './chess.js';

// goal: 'mate' (checkmate), 'queen' (promote and keep it: a rook or more ahead with them to have replied) or 'hold' (a draw).
// fens: Learn's position, then the drill's. You play the side to move. ask: what to do. tips: the method, one piece of advice
// for the board as it stands, the first whose test passes. end: what to remember.
const at = (p, side, type) => { for (let s = 0; s < 120; s++) if (!(s & 0x88) && p.board[s] === (side << 3 | type)) return s; return -1; };
const gap = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));
const onEdge = (s) => [0, 7].includes(s & 7) || [0, 7].includes(s >> 4);
const kings = (p, me) => [at(p, me, KING), at(p, me ^ 1, KING)];
const rankOf = (s, side) => (side === WHITE ? (s >> 4) + 1 : 8 - (s >> 4)); // from your side of the board
const always = () => true;

export const endings = {
  id: 'endings', kind: 'ending', name: 'Endings', topic: 'Seven endings, played to the end',
  about: 'Finish the games you’re winning, and save one you’re not. Each ending is played out against the engine, which defends as well as it can. If a move lets the result slip, it goes back and you try again.',
  lines: [
    {
      id: 'rooks', name: 'Two rooks', goal: 'mate', fens: ['8/8/8/4k3/8/8/1K6/R6R w - - 0 1', 'r6r/1k6/8/8/3K4/8/8/8 b - - 0 1'],
      ask: 'Give checkmate with two rooks.',
      tips: [
        [(p, me) => onEdge(kings(p, me)[1]), 'The king is on the edge. Keep one rook guarding the line beside it, and check along the edge with the other.'],
        [always, 'One rook guards a rank. The other checks on the next one, and the king has to step back. If it comes near a rook, move that rook to the far side.'],
      ],
      end: 'One rook guards a line while the other checks on the next. When the king comes near a rook, move that rook to the far side.',
    },
    {
      id: 'queen', name: 'King and queen', goal: 'mate', fens: ['8/8/8/4k3/8/8/8/3QK3 w - - 0 1', 'k7/7q/8/8/3K4/8/8/8 b - - 0 1'],
      ask: 'Give checkmate with your king and queen.',
      tips: [
        [(p, me) => { const [k, t] = kings(p, me); return onEdge(t) && gap(k, t) <= 2; }, 'Your king is close enough. Look for a check your king protects, with no square left to run to.'],
        [(p, me) => onEdge(kings(p, me)[1]), 'The king is on the edge. Keep it there with the queen and walk your king over. Always leave it a square to move to, or it’s stalemate.'],
        [always, 'Put your queen a knight’s move from the king. When the king steps, step the same way, and its box shrinks to the edge.'],
      ],
      end: 'Queen a knight’s move away, follow the king to the edge, then bring your own king up. Always leave a square, or it’s stalemate.',
    },
    {
      id: 'rook', name: 'King and rook', goal: 'mate', fens: ['8/8/8/4k3/8/8/8/R3K3 w - - 0 1', 'r2k4/8/8/8/3K4/8/8/8 b - - 0 1'],
      ask: 'Give checkmate with your king and rook.',
      tips: [
        [(p, me) => { const [k, t] = kings(p, me); return gap(k, t) === 2 && ((k & 7) === (t & 7) || k >> 4 === t >> 4); }, 'The kings stand face to face. A check from the side now drives the king back a line. On the edge, it’s mate.'],
        [(p, me) => { const [k, t] = kings(p, me); return gap(k, t) > 3; }, 'Fence the king in with your rook. Then bring your own king up: the rook can’t do it alone.'],
        [always, 'Keep the fence up. Bring your king up to face theirs, two squares away. If your rook is ready, wait with it until they step in front of you.'],
      ],
      end: 'Fence the king in with the rook, walk your king up to face it, and check from the side when the kings stand face to face.',
    },
    {
      id: 'lead', name: 'King before pawn', goal: 'queen', fens: ['4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', '4k3/3p4/8/8/8/8/8/4K3 b - - 0 1'],
      ask: 'Queen your pawn and keep the queen.',
      tips: [
        [(p, me) => { const [k] = kings(p, me), s = at(p, me, PAWN); return s >= 0 && rankOf(k, me) >= 6 && rankOf(k, me) > rankOf(s, me); }, 'Your king is far enough up the board. Now it can clear the way, and the pawn can follow.'],
        [always, 'King first. Walk it in front of your pawn, and push only when the king can’t get further.'],
      ],
      end: 'The king leads and the pawn follows. Pushing the pawn first lets the other king stand in front of it.',
    },
    {
      id: 'spare', name: 'Save a pawn move', goal: 'queen', fens: ['8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', '8/3p4/8/3k4/8/3K4/8/8 b - - 0 1'],
      ask: 'Queen your pawn and keep the queen.',
      tips: [
        [(p, me) => { const [k, t] = kings(p, me); return (k & 7) === (t & 7) && gap(k, t) === 2; }, 'The kings stand face to face, and whoever has to move gives way. It’s your move: is there a pawn move to spare, or a way round?'],
        [always, 'Get your king in front of the pawn, face to face with theirs, with them to move. Then they have to let you past.'],
      ],
      end: 'When the kings stand face to face, the side to move gives way. A spare pawn move makes it their turn.',
    },
    {
      id: 'hold', name: 'Hold the draw', goal: 'hold', fens: ['8/4k3/8/3KP3/8/8/8/8 b - - 0 1', '8/8/8/8/3pk3/8/3K4/8 w - - 0 1'],
      ask: 'You’re a pawn down. Stop it queening.',
      tips: [
        [always, 'Stay in front of the pawn. If you have to step back, step straight back. When their king comes forward, step in front of it.'],
      ],
      end: 'Stay in front of the pawn, step straight back when you must, and meet their king face to face.',
    },
    {
      id: 'bridge', name: 'Rook and pawn', goal: 'queen', fens: ['1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', '5r2/7R/8/8/8/8/6p1/4K1k1 b - - 0 1'],
      ask: 'Your king is stuck in front of the pawn. Get it out, and queen.',
      tips: [
        [(p, me) => { const r = at(p, me, ROOK); return r >= 0 && rankOf(r, me) === 4; }, 'Your rook is on the fourth rank. Bring your king out and down towards it, and let the rook block the checks.'],
        [(p, me) => { const [k, t] = kings(p, me), r = at(p, me, ROOK); return r >= 0 && Math.abs((k & 7) - (t & 7)) >= 3; }, 'Their king is far enough away. Put your rook on the fourth rank before your king comes out: it will block the checks later.'],
        [always, 'First check their king one file further away. Then your rook goes to the fourth rank, and your king can come out.'],
      ],
      end: 'Check the king away, put your rook on the fourth rank, bring your king out, and block the last check with the rook.',
    },
  ],
};
export const tipOf = (l, p, me) => l.tips.find(([on]) => on(p, me))[1];

// Whether a move kept what the lesson is about. score: the engine's, for the side to move after it. Wins scored 377 or more
// and draws 81 or less on every position measured, so the line between them isn't fine (DECISIONS.md#endings).
export const KEEP = 200;
export const kept = (goal, score) => (goal === 'hold' ? score < KEEP : score <= -KEEP);
const worth = (p, side) => [PAWN, KNIGHT, BISHOP, ROOK, QUEEN].reduce((a, t) => a + p.count[side << 3 | t] * VALUE[t], 0);
// The lesson's end, with you to move or the game over: true (done), false (gone) or null (play on).
export function finished(goal, p, me) {
  const st = p.status();
  if (st) return st.result === '1/2-1/2' ? goal === 'hold' : goal !== 'hold' && p.side !== me;
  return goal === 'queen' && p.side === me && worth(p, me) - worth(p, me ^ 1) >= VALUE[ROOK] ? true : null;
}
// The attacker's move while you hold: every choice is a draw to the engine, so it would only shuffle. Its king tries somewhere
// new beside or ahead of the pawn, and after two tries the pawn goes on, never to a square where it's lost.
export function attack(p, seen = []) {
  const me = p.side, pawn = at(p, me, PAWN), foe = at(p, me ^ 1, KING), king = at(p, me, KING);
  const ms = p.legalMoves(), key = () => p.fen().split(' ')[0];
  const safe = (k, s) => gap(k, s) === 1 || gap(foe, s) > gap(k, s); // guarded, or the king gets back in time
  const push = ms.find((m) => moveFrom(m) === pawn && safe(king, moveTo(m)));
  const fresh = (m) => { p.make(m); const k = key(); p.unmake(); return !seen.includes(k); };
  const steps = ms.filter((m) => moveFrom(m) === king && safe(moveTo(m), pawn) && rankOf(moveTo(m), me) >= rankOf(pawn, me));
  const near = (m) => gap(moveTo(m), foe) * 8 + gap(moveTo(m), pawn);
  const step = steps.filter(fresh).sort((a, b) => near(a) - near(b))[0];
  return (p.half < 4 && step) || push || step || steps[0] || ms.find((m) => moveFrom(m) === king && safe(moveTo(m), pawn)) || ms[0];
}

// ---- Bea in a won ending (DECISIONS.md#endings)
const bare = (p, side) => !worth(p, side);
// How to finish when they have only a king, or '' if nothing is left that can: said by the side that is losing.
export function method(p, me) {
  const n = (t) => p.count[me << 3 | t];
  if (!bare(p, me ^ 1)) return '';
  if (n(QUEEN) + n(ROOK) > 1) return 'one piece guards a line, the other checks on the next, and my king has to step back to the edge.';
  if (n(QUEEN)) return 'follow my king to the edge with your queen, bring your own king up, then mate. Leave me a square until then, or it’s stalemate.';
  if (n(ROOK)) return 'fence my king in with your rook, bring your king up to face mine, then check from the side.';
  return n(PAWN) ? 'walk your king in front of your pawn, then push it.' : '';
}
export const alone = (p, me) => bare(p, me ^ 1);
// What she says when a win stands still: nothing taken and no pawn moved for a while, then the fifty-move rule coming up.
// p: the position after your move. score: for you. said: the level already said since the last capture or pawn move.
// Returns { level, text } or null. The counts are the rule's own; that you're winning is the material or the engine's score.
export function standing(p, me, score, said = 0) {
  const n = (t) => p.count[me << 3 | t], majors = n(QUEEN) + n(ROOK), only = bare(p, me ^ 1);
  if (only ? !(majors || n(PAWN)) : score < 400) return null;
  const since = (p.half + 1) >> 1, left = (100 - p.half) >> 1;
  const level = left < 1 ? 0 : left <= 5 ? 4 : left <= 10 ? 3 : left <= 20 ? 2 : since >= (only && (n(QUEEN) || majors > 1) ? 10 : 16) ? 1 : 0;
  if (level <= said) return null;
  const how = method(p, me), plan = how ? ` ${how[0].toUpperCase()}${how.slice(1)}` : n(PAWN) ? ' Push a pawn or trade a piece.' : ' Trade a piece, or win one.';
  return { level, text: (level === 1 ? `You’re winning, but that’s ${since} moves with nothing taken and no pawn moved.` : `${left} move${left === 1 ? '' : 's'} left: the game is a draw unless something is taken or a pawn moves.`) + plan };
}
// Mirror a position left to right, so a drill isn't always the same picture. No castling or en passant in these.
export const mirrored = (fen) => { const [b, ...rest] = fen.split(' '); return [b.split('/').map((r) => [...r].reverse().join('')).join('/'), ...rest].join(' '); };
