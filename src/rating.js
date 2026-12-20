// Game report only. Both calibration and the phone use side-to-move scores.
// Standard start, so array indices 0 and 1 are White and Black respectively.
import { START_FEN } from './chess.js';
import { winChance, INACCURACY } from './review.js';

export function decisions({ moves, evals, best, second, book }, side) {
  const losses = [];
  for (let i = side; i < moves.length; i += 2) {
    const before = evals[i], after = evals[i + 1];
    if (Math.abs(before) > 400 || second[i] == null) continue;
    if (book[i + 1] && winChance(before) + winChance(after) < INACCURACY) continue;
    // Don't charge a best move for a change in search horizon.
    losses.push(moves[i] === best[i] ? 0 : Math.max(0, before + after));
  }
  return losses;
}

// Capped length rewards sustained play while the game is still close.
// A single blunder (even mate) contributes at most 60 cp to the sum.
export function comparisonGroup(losses) {
  const mean = losses.reduce((sum, cp) => sum + Math.min(cp, 60), 0) / losses.length;
  const score = Math.min(losses.length, 30) - mean;
  return score < -10 ? 0 : score < 5 ? 1 : 2;
}

const RANGES = [[950, 1850], [1150, 2050], [1450, 2100]];

// Fitted on rated Lichess rapid games. See review/game-rating/ for errors,
// coverage and the limits of applying a human comparison to computer play.
export function gameRating(game, scores) {
  if (game.from || game.fen !== START_FEN) return { reason: 'No estimate from a set position.' };
  if (game.hints || game.undos || game.evalBar || game.feedback) return { reason: 'No estimate for games with help.' };
  const short = { reason: 'Too few close decisions to estimate playing strength.' };
  if (game.moves.length < 32 || scores.evals.length !== game.moves.length + 1) return short;
  const review = { ...scores, moves: game.moves };
  const ranges = [0, 1].map(side => {
    const losses = decisions(review, side);
    if (losses.length < 12) return null;
    return RANGES[comparisonGroup(losses)];
  });
  return ranges.some(Boolean) ? { ranges } : short;
}
