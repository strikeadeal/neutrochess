// Puzzle supply by theme and rating (REVIEW.md 18 December rank 8): how many puzzles in src/puzzles.txt lie within
// 75 (Next's first window), 150 and 300 points of what Normal aims at for a player at each rating. Every one is unseen
// for a new player; pickPuzzle doubles its window once the nearer ones are seen. Prints a Markdown table.
//   node tools/puzzle-supply.mjs [rating ...]
import { readFileSync } from 'node:fs';
import { parseSet, inTheme, PRACTICE, DIFFICULTY } from '../src/puzzle.js';

const list = parseSet(readFileSync(new URL('../src/puzzles.txt', import.meta.url), 'utf8'));
const ratings = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [600, 800, 1000, 1200, 1400, 1600, 1800, 2000];
console.log(`${list.length} puzzles. Within ±75 / ±150 / ±300 of the Normal target (your rating ${DIFFICULTY.normal < 0 ? "−" : "+"} ${Math.abs(DIFFICULTY.normal)}):\n`);
console.log(`| Theme | ${ratings.join(' | ')} |\n|---|${ratings.map(() => '---:').join('|')}|`);
for (const theme of ['any', ...Object.keys(PRACTICE)]) {
  const pool = list.filter((p) => inTheme(p, theme));
  const cell = (r) => [75, 150, 300].map((w) => pool.filter((p) => Math.abs(p.rating - (r + DIFFICULTY.normal)) <= w).length).join(' / ');
  console.log(`| ${theme === 'any' ? 'Any theme' : PRACTICE[theme][0]} | ${ratings.map(cell).join(' | ')} |`);
}
