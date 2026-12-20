// Reproduce the rejected first fit on the first 120 games.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accuracy } from '../src/review.js';
import { decisions } from '../src/rating.js';

const games = process.argv.slice(2).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(s => JSON.parse(s))).sort((a, b) => a.i - b.i).slice(0, 120);
assert.deepEqual(games.map(g => g.i), Array.from({ length: 120 }, (_, i) => i));
assert.equal(new Set(games.map(g => g.id)).size, games.length);
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const rows = games.flatMap(g => {
  const acc = accuracy(g.evals, true);
  return g.elo.flatMap((rating, side) => {
    const losses = decisions(g, side);
    if (losses.length < 12) return [];
    return [{ game: g.i, side, rating, accuracy: acc[side], loss: mean(losses.map(cp => Math.log1p(Math.min(cp, 60)))),
      cp: mean(losses.map(l => Math.min(l, 400))), clipped: mean(losses.map(l => Math.min(l, 60))), errors: mean(losses.map(l => +(l >= 60))), length: g.moves.length }];
  });
});
// 20 fit, 10 width and 10 test games per band. Both sides stay together.
const train = rows.filter(r => r.game < 60);
const width = rows.filter(r => r.game >= 60 && r.game < 90);
const test = rows.filter(r => r.game >= 90);
const round = x => Math.round(x / 50) * 50;
function fit(data, key) {
  const y = mean(data.map(r => r.rating));
  if (key === 'constant') return { intercept: round(y), slope: 0 };
  const x = mean(data.map(r => r[key]));
  const b = mean(data.map(r => (r[key] - x) * (r.rating - y))) / mean(data.map(r => (r[key] - x) ** 2));
  return { intercept: Math.round(y - b * x), slope: Math.round(b * 100) / 100 };
}
function residual(r, key, { intercept, slope }) {
  const centre = Math.max(800, Math.min(2300, round(intercept + slope * (r[key] ?? 0))));
  return centre - r.rating;
}
function summary(errors, radius) {
  return { n: errors.length, mae: Math.round(mean(errors.map(Math.abs))), bias: Math.round(mean(errors)),
    covered: errors.filter(e => Math.abs(e) <= radius).length };
}
for (const key of ['constant', 'accuracy', 'length', 'errors', 'cp', 'clipped', 'loss']) {
  const model = fit(train, key);
  const cv = train.map(r => residual(r, key, fit(train.filter(t => r.game !== t.game), key)));
  const error = r => residual(r, key, model);
  const sorted = width.map(r => Math.abs(error(r))).sort((a, b) => a - b);
  const radius = Math.ceil(sorted[Math.ceil(sorted.length * .75) - 1] / 50) * 50;
  console.log(key, model, 'leave-one-game-out MAE', Math.round(mean(cv.map(Math.abs))), 'radius', radius,
    'width sample', summary(width.map(error), radius), 'test', summary(test.map(error), radius));
  if (key !== 'loss') continue;
  for (let band = 0; band < 3; band++) {
    console.log('test band', band, summary(test.filter(r => r.game % 3 === band).map(error), radius));
  }
}
console.log('eligible sides / games represented', [train, width, test].map(s => [s.length, new Set(s.map(r => r.game)).size]));
console.log('IDs by band, in split order');
for (let band = 0; band < 3; band++) console.log(games.filter(g => g.i % 3 === band).map(g => g.id).join(' '));
