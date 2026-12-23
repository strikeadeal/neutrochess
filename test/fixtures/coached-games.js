// Made-up histories of games with the coach, for the habits tests and captures. The moves are legal and her words are what
// explain.js says about them; only the games are invented.
import { Position, START_FEN } from '../../src/chess.js';
import { explain } from '../../src/explain.js';

const DAY = 86400000;
const CLEAN = 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6a5 b3c2 c7c5 d2d4 d8c7'.split(' ');
// Black's slips: the ply, the move, its label, the scores around it, and the engine's lines before and after.
const SLIPS = {
  queen: { moves: 'e2e4 e7e5 g1f3 d8h4 f3h4 g8f6 b1c3 f8c5 d2d3 d7d6 c1g5 e8g8 h4f5 c8f5 e4f5 b8c6 d1f3 c6d4 f3d1 h7h6 g5h4 a7a6'.split(' '), ply: 4, kind: 'blunder', before: -30, now: 1000, best: ['b8c6', 'f1b5', 'a7a6'], reply: ['f3h4', 'g8f6', 'h4f3'] },
  fork: { moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 h7h6 g5f7 d8e7 f7h8 d7d5 e4d5 c6d4 e1g1 c8f5 d2d3 e8c8 c2c3 d4c2 d1c2 g7g5'.split(' '), ply: 8, kind: 'blunder', before: 0, now: 420, best: ['d7d5', 'e4d5', 'c6a5', 'c4b5', 'c7c6'], reply: ['g5f7', 'd8e7', 'f7h8', 'd7d5', 'e4d5'] },
};
// A finished game n days ago: clean, or with one of the slips; focus: what she was coaching you on.
export function coachedGame(daysAgo, slip = null, focus = null, now = Date.now()) {
  const x = SLIPS[slip], moves = x?.moves ?? CLEAN, p = new Position(START_FEN), said = {}, id = `made-up-${daysAgo}`;
  moves.forEach((uci, i) => {
    const m = p.moveFromUci(uci), k = i + 1;
    if (p.side) {
      said[k] = { ply: k, fen: p.fen(), uci, san: p.san(m), kind: 'good', before: 0, now: 0 };
      if (x?.ply === k) Object.assign(said[k], { kind: x.kind, before: x.before, now: x.now }, explain(p, { move: uci, ...x }));
    }
    p.make(m);
  });
  const endedAt = now - daysAgo * DAY;
  return [id, { at: endedAt, g: { id, mode: 'coach', opp: 'bea', plays: 'marco', color: 'b', chose: 'b', fen: START_FEN, moves, result: { result: '1-0', reason: 'resign' }, hints: 0, undos: 0, startedAt: endedAt - 1e6, endedAt, feedback: true, hi: '', said, slips: [], stop: null, focus: focus && { group: focus, habit: 'loose', in: 3, of: 10 } } }];
}
// newest first: each entry a slip or null, or [slip, focus]
export const histories = {
  none: [],
  few: ['queen', null],
  weak: [null, 'queen', null, 'fork', 'queen', null, null, 'queen', null, 'queen'],
  eased: [[null, 'loose'], [null, 'loose'], [null, 'loose'], [null, 'loose'], [null, 'loose'], 'queen', null, 'queen', 'queen', 'queen', null],
};
export const coachHistory = (name, now) => ({ games: Object.fromEntries(histories[name].map((x, i) => coachedGame(i + 1, ...[x].flat(), ...(Array.isArray(x) ? [] : [null]), now))) });
