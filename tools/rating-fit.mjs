// node tools/rating-fit.mjs scores*.jsonl
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { START_FEN } from '../src/chess.js';
import { accuracy } from '../src/review.js';
import { comparisonGroup, decisions, gameRating } from '../src/rating.js';

const games = process.argv.slice(2).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(s => JSON.parse(s))).sort((a, b) => a.i - b.i);
assert.deepEqual(games.map(g => g.i), Array.from({ length: 210 }, (_, i) => i));
assert.equal(new Set(games.map(g => g.id)).size, games.length);

const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const rows = games.flatMap(g => {
  const acc = accuracy(g.evals, true);
  return g.elo.flatMap((rating, side) => {
    const losses = decisions(g, side);
    if (losses.length < 12) return [];
    return [{ game: g.i, side, rating, accuracy: acc[side], group: comparisonGroup(losses),
      count: Math.min(30, losses.length), loss: mean(losses.map(cp => Math.min(60, cp))) }];
  });
});

// The first experiment's fit, width and test games all belong to development now.
const train = rows.filter(r => r.game < 120), test = rows.filter(r => r.game >= 120);
// Development check for the relative weights of count and mean loss.
function cov(a, b) {
  const ma = mean(train.map(r => r[a])), mb = mean(train.map(r => r[b]));
  return mean(train.map(r => (r[a] - ma) * (r[b] - mb)));
}
const cross = cov('count', 'loss');
const determinant = cov('count', 'count') * cov('loss', 'loss') - cross ** 2;
function coefficient(a, b) {
  return (cov(a, 'rating') * cov(b, b) - cov(b, 'rating') * cross) / determinant;
}
console.log('development slopes for count and loss', coefficient('count', 'loss'), coefficient('loss', 'count'));
const groups = [0, 1, 2];
const bands = groups.map(group => {
  const ratings = train.filter(r => r.group === group).map(r => r.rating).sort((a, b) => a - b);
  const quantile = p => {
    const at = p * (ratings.length - 1), lo = Math.floor(at);
    return ratings[lo] + (at - lo) * (ratings[lo + 1] - ratings[lo]);
  };
  const range = [50 * Math.floor(quantile(.1) / 50), 50 * Math.ceil(quantile(.9) / 50)];
  console.log('fit', group, ratings.length, 'sides', range);
  return range;
});

// Compare midpoint error with a constant and least squares on accuracy alone.
const y = mean(train.map(r => r.rating)), x = mean(train.map(r => r.accuracy));
const slope = cov('accuracy', 'rating') / cov('accuracy', 'accuracy');
const mae = predict => Math.round(mean(test.map(r => Math.abs(predict(r) - r.rating))));
console.log('test MAE, training mean', mae(() => y), 'accuracy', mae(r => y + slope * (r.accuracy - x)));
function report(name, data) {
  const errors = data.map(r => mean(bands[r.group]) - r.rating);
  const covered = data.filter(r => {
    const [low, high] = bands[r.group];
    return low <= r.rating && r.rating <= high;
  });
  console.log(name, 'covered', covered.length, 'of', data.length, 'MAE', Math.round(mean(errors.map(Math.abs))),
    'bias', Math.round(mean(errors)), 'mean width', Math.round(mean(data.map(r => bands[r.group][1] - bands[r.group][0]))));
}
report('test', test);
for (const k of groups) {
  report('comparison group ' + k, test.filter(r => r.group === k));
  report('rating band ' + k, test.filter(r => r.game % 3 === k));
}
console.log('eligible sides / games represented', [train, test].map(s => [s.length, new Set(s.map(r => r.game)).size]));
console.log('IDs by rating band, in split order');
for (const k of groups) console.log(games.filter(g => g.i % 3 === k).map(g => g.id).join(' '));

// Verify exactly what the app would show, including abstentions.
for (const g of games) {
  const actual = gameRating({ fen: START_FEN, moves: g.moves }, g).ranges ?? [null, null];
  for (const side of [0, 1]) {
    const r = rows.find(row => row.game === g.i && row.side === side);
    assert.deepEqual(actual[side], r ? bands[r.group] : null);
  }
}
