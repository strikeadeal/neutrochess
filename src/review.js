// Post-game review: which moves swung the game (DECISIONS §18). Pure; the scores come from the engine worker.
export const MATE = 31000, MATE_BOUND = 30000; // as in engine.js (the main thread never loads the engine)
export const BLUNDER = 0.3, MISTAKE = 0.2; // drop in the mover's win chance, on a -1..1 scale
export const MATE_IN = 3; // a forced mate this short, let go or walked into, is marked even when the game was decided
export const HOPELESS = 1500; // centipawns: further behind than this, walking into mate is no longer news

// Win chance for the side to move, -1..1, from a centipawn score (Lichess's curve). A forced mate is ±1.
export const winChance = (s) => (Math.abs(s) > MATE_BOUND ? Math.sign(s) : 2 / (1 + Math.exp(-0.00368208 * s)) - 1);

// One move. before: the best score for the mover before it; after: the best score for the opponent after it
// (both side-to-move, as the engine returns them); played and best are UCI. Returns 'blunder', 'mistake',
// 'missed' (let a short mate go), 'mated' (walked into one) or null. The mate marks matter in decided games,
// where the win chance barely moves (Lichess marks these too).
export function judge(before, after, played, best) {
  if (played === best) return null;
  const drop = winChance(before) + winChance(after);
  if (drop >= BLUNDER) return 'blunder';
  if (mateIn(before) && mateIn(before) <= MATE_IN && after >= -MATE_BOUND) return 'missed';
  if (mateIn(after) && mateIn(after) <= MATE_IN && before > -HOPELESS) return 'mated';
  return drop >= MISTAKE ? 'mistake' : null;
}

// Mate in N for a score, or 0.
export const mateIn = (s) => (s > MATE_BOUND ? (MATE - s + 1) >> 1 : 0);
