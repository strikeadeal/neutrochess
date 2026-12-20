# Comparing a game's moves with Lichess rapid

## Inputs

The first 4 MiB of the [January 2025 Lichess standard rated archive](https://database.lichess.org/standard/lichess_db_standard_rated_2025-01.pgn.zst) (CC0), retrieved 20 December 2026. Compressed prefix SHA-256 `66e99a773dbc78cc492607d65d11796288998fffd137f72f154c9e285d373577`. The PGN stays outside the repository. [Coach scores](scores.jsonl.gz) contain the moves, IDs, pre-game ratings and analysis without names or clocks. [Fit output](fit.txt) lists the exact IDs in selection order within each band.

Take the first 70 eligible games in each band, both players in the same band. Require Rated Rapid game, Normal termination, no BOT title, at least 32 plies and legal replay without continuing past an app ending. Skip both players in later selections. Keep both colours together. The first 40 games per band are development data. The last 30 per band are fresh test games.

| Lichess rapid | Games | Plies |
|---|---:|---:|
| 800–1299 | 70 | 4537 |
| 1300–1799 | 70 | 5080 |
| 1800–2299 | 70 | 5577 |

Each game starts with fresh hash state. Score in order using the shipped Stockfish 19 lite through `tools/sf-node.mjs`, 100,000 nodes and two lines where legal. As in the review unit tests, lift the wall clock guard for reproducibility. Use exact scores for checkmate and rule draws. Resignations and agreed draws still need a final search.

## Reproduction

Run from the repository root. The first three commands check the fit and displayed ranges offline. The remaining commands regenerate the scores. A truncated frame warning from zstd at the end of the prefix is expected.

```sh
gzip -dc review/game-rating/scores.jsonl.gz > ../rapid.jsonl
node tools/rating-first-fit.mjs ../rapid.jsonl
node tools/rating-fit.mjs ../rapid.jsonl
curl -fL -r 0-4194303 https://database.lichess.org/standard/lichess_db_standard_rated_2025-01.pgn.zst -o ../games.zst
sha256sum ../games.zst
zstd -dc ../games.zst > ../games.pgn
node tools/rating-games.mjs ../games.pgn > ../fresh.jsonl
node tools/rating-fit.mjs ../fresh.jsonl
```

For two workers, run the scorer with arguments `../games.pgn 0 2` and `../games.pgn 1 2` in parallel to separate files. Pass both files to the fit. [Example](example.json) is the first training game with the terminal null moves used by history, without ratings. The screenshot and browser tests replay these moves as a saved game against Aiko to check the order for a player with Black. Both sides in the source game were human.

## Method

Only positions within 400 centipawns of equal before the move, with a second line and outside the review's Book category, count. Require 12 such moves per side independently. Sum the before and after side-to-move scores to measure the mover's loss. Ignore gains and count a match to the coach's best as zero.

**First attempt, rejected.** On the first 40 games per band, use 20 to fit a straight line to the mean of log(1 + loss capped at 60 cp), 10 to set a radius from the 75th percentile of absolute errors and 10 to test it. The cap limits the influence of one blunder. Training comparisons explored log scales and caps. The [first fit](first-fit.txt) gave a leave-one-game-out mean absolute error of 247 points against 302 for accuracy. But the test error was 308 against 280 for accuracy alone and 294 for the training mean. A radius of 450 covered 38 of 49 test ratings but just 6 of 14 in the lowest band.

**Second attempt.** Treat all 120 games from the first experiment as development data. Explore the number of close choices, their share, length, mean loss, accuracy, error and best-move rates, book count, evaluation and second-line gap. More sustained close play helped in combination with small losses. Count up to 30 eligible decisions to limit the effect of long games. Subtract the average centipawn loss, with each loss capped at 60. The equal weighting approximates a development fit that gave each extra decision 17.9 rating points and each cp lost −13.8. This score also reflects what the opponent allowed. It can favour long quiet games.

Split at −10 and 5, round cut-offs near the development thirds. Use the 10th and 90th percentiles of the actual ratings within each group, interpolated between sorted observations and rounded outwards to 50. The groups have 56, 82 and 49 sides. Their overlapping ranges are 950–1850, 1150–2050 and 1450–2100. Freeze the groups and ranges before evaluating on the additional 90 games. The fit checks the app’s actual output for every side including abstentions. Coverage includes both endpoints. Mean absolute error and bias (prediction minus rating) use the undisplayed midpoint. Compare with the development mean and a line fitted to accuracy on the same eligible sides.

## Held-out results

The app gave 134 comparisons across 72 of the 90 fresh games. It withheld 46 sides, including both sides in 18 games. Of 134 eligible ratings, 106 fell inside the range (79%). The mean width was 855 points. Mean absolute midpoint error was 272 points against 277 for accuracy alone and 299 for the training mean. Five points on this sample does not establish superiority over accuracy.

| Recorded rapid rating | Covered | Mean absolute error | Bias |
|---|---:|---:|---:|
| 800–1299 | 23/32 | 348 | +348 |
| 1300–1799 | 47/48 | 123 | −35 |
| 1800–2299 | 36/54 | 359 | −359 |

The lowest group of displayed ranges covered 38/53, the middle 47/57 and the highest 21/24. A midpoint would systematically overstate low ratings and understate high ones. Keep the full range visible, with the empirical count and a warning about the extremes.

## Limits

The bands are deliberately balanced by game before filtering. This small sample from one day has similar-rated opponents, includes potential provisional ratings and excludes time forfeits. A person's rating before playing is only a proxy for how they played on that day. The sides of one game are correlated. Coverage describes this sample, with no guarantee for a particular rating, a rematch, casual phone play or a computer. No evidence here distinguishes performance outside the sampled scale. Older checks may use a different budget and the live coach may hit its time cap. Those scores are reused unchanged.
