// The opponents' ratings on Chess.com rapid: node review/2026-12-strength/fixes/chesscom.mjs
// The measured Lichess rapid ratings (REVIEW.md, FIXES.txt) through two published tables, read on 24 December 2026, each a list of
// [Lichess rapid, Chess.com rapid]. The label is the middle of the two, to the nearest 50. * is past the end of a table.
import { OPPONENTS, STORY_CAST, ratingText } from '../../../src/opponents.js';
const MEASURED = { pip: 732, rosa: 902, marco: 1032, priya: 1251, tomasz: 1421, femi: 1587, margit: 1732, joon: 1896, aiko: 2053, ines: 2195, ofori: 2302, emil: 2527 };
// ChessGoals, July 2026, players with ratings on both sites, as copied by https://peekchess.com/compare/lichess-to-chess-com-rating
const GOALS = [[1290, 815], [1360, 905], [1425, 995], [1490, 1085], [1555, 1170], [1615, 1255], [1680, 1340], [1740, 1420], [1795, 1500], [1850, 1580], [1905, 1655], [1960, 1730], [2015, 1800], [2065, 1870],
  [2115, 1935], [2165, 1995], [2215, 2055], [2260, 2110], [2310, 2165], [2355, 2215], [2400, 2260], [2445, 2300], [2490, 2340], [2530, 2375], [2575, 2405], [2615, 2430]];
// lucb3, April 2025, move quality in 75,000 ten-minute games on both sites, as given by https://chesstriage.com/chess-rating-percentiles/
const LUCB3 = [[1165, 800], [1352, 1000], [1518, 1200], [1726, 1500], [1938, 1800], [2100, 2000]];
const read = (T, x) => {
  const i = Math.max(1, T.findIndex(([l]) => x <= l)) || 1, k = x > T.at(-1)[0] ? T.length - 1 : i, [a, b] = T[k - 1], [c, d] = T[k];
  return [b + (x - a) * (d - b) / (c - a), x < T[0][0] || x > T.at(-1)[0] ? '*' : ''];
};
let wrong = 0;
for (const [id, x] of Object.entries(MEASURED)) {
  const o = [...OPPONENTS, ...STORY_CAST].find((p) => p.id === id), [g, l] = [read(GOALS, x), read(LUCB3, x)], mid = (g[0] + l[0]) / 2, label = 50 * Math.round(mid / 50);
  if (label !== o.rating) wrong++;
  console.log(`${o.name}: Lichess ${x} | ChessGoals ${Math.round(g[0])}${g[1]} | lucb3 ${Math.round(l[0])}${l[1]} | middle ${Math.round(mid)} | label ${label}${label === o.rating ? '' : `, but the app says ${ratingText(o, '')}`}`);
}
process.exit(wrong ? 1 : 0);
