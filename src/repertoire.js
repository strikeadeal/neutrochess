import { REPLIES } from './repertoire-data.js';

// Full moves of preparation, Lichess rating band, and relative weights against 1.e4.
// The first reply is tuned by character (especially the French and Caro-Kann, whose
// frequencies differ from the 2013 sample). All other forks use the archive counts.
export const profiles = {
  //                    e5  c5  e6  c6  d5  d6 Nf6
  1:        [1, 2, 0, [65,  4,  5,  3, 12,  6,  5]],
  2:        [2, 3, 0, [62,  4,  5,  3, 18,  5,  3]],
  3:        [3, 4, 0, [40, 25,  5,  3, 20,  3,  4]],
  4:        [4, 5, 0, [59,  6,  6, 14, 10,  3,  2]],
  5:        [5, 7, 0, [35,  9, 19, 24,  8,  3,  2]],
  '5a':     [5, 8, 0, [46, 22,  4,  3, 18,  2,  5]], // Femi: open games, the Sicilian and the Scandinavian
  '5b':     [6, 8, 0, [30,  6, 24, 30,  4,  4,  2]], // Margit: the French and the Caro-Kann
  '5c':     [6, 9, 1, [38, 30, 12, 10,  5,  3,  2]], // Joon: booked up in the main lines
  6:        [7, 9, 1, [40, 33,  8,  7,  6,  3,  3]],
  captain:  [8, 10, 1, [29, 16, 21, 22,  6,  4,  2]],
  7:        [9, 12, 2, [47, 21, 10, 13,  4,  3,  2]],
  champion: [10, 14, 2, [23, 39, 17, 12,  3,  4,  2]],
  8:        [12, 16, 2, [32, 36, 12, 14,  2,  3,  1]],
};
const defences = ['e7e5', 'c7c5', 'e7e6', 'c7c6', 'd7d5', 'd7d6', 'g8f6'];

export function openingMove(game, moves, level, random) {
  const [min, max, band, weights] = profiles[level];
  if (moves.length >= 2 * max) return null;
  // A stable cut-off across undo, reload and resume. Beyond it we never re-enter.
  let hash = 0;
  for (const c of String(game)) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  if (moves.length >= 2 * (min + hash % (max - min + 1))) return null;

  const key = moves.join('');
  const replies = REPLIES[key];
  if (!replies) return null;
  if (typeof replies === 'string') return replies;
  const choices = Object.keys(replies);
  const chances = choices.map(move => {
    if (key === 'e2e4') return weights[defences.indexOf(move)];
    if (level === 7 && key === 'e2e4e7e5g1f3') return move === 'g8f6' ? 60 : 40;
    // Smooth sparse branches with the pooled sample and one vote per curated move.
    const counts = replies[move];
    return counts[band] + 0.05 * (counts[0] + counts[1] + counts[2]) + 1;
  });
  let draw = random() * chances.reduce((sum, weight) => sum + weight, 0);
  for (const [i, chance] of chances.entries()) {
    draw -= chance;
    if (draw < 0) return choices[i];
  }
  return choices.at(-1);
}
