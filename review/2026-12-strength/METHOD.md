# How the opponents' strength was measured

## Written before any result was read

*24 December 2026. This section was fixed before the first match or judged position. Anything changed later is under [Changes after the results](#changes-after-the-results).*

**What "plays at 1100" means here.** Over many games, the opponent scores 50% against people rated 1100. The scale is **Lichess rapid**. The app's own game report already gives the player a Lichess rapid range ([DECISIONS](../../DECISIONS.md#game-rating)), so a label on any other scale would disagree with the number shown after the game. It is also the only scale with open data to measure on. Chess.com rapid is given beside it, converted from published tables.

**What counts as too strong.** An opponent is stronger than its label when both hold:

1. two independent methods each put it more than 150 points above the label, and
2. the lower end of the combined range, the uncertainty of the scale included, is above the label.

A gap of 150 points means the opponent scores 70% where the label promises 50%. That is about what a player can feel in ten games. Too weak is the same the other way.

**What would show #108 caused it.** Tomasz after #108 is more than 50 points above Tomasz before it, with a 95% interval clear of zero, against opponents that play like people. A 50-point shift is 7% in score. If the interval includes zero, the answer is "not shown", with the largest shift the data allow.

**The methods.**

- **A. Games against bots that people have rated.** [maia1](https://lichess.org/@/maia1), [maia5](https://lichess.org/@/maia5) and [maia9](https://lichess.org/@/maia9) are networks trained to predict the moves of Lichess players rated 1100, 1500 and 1900. They have played hundreds of thousands of rated rapid games on Lichess, nearly all against people, so their ratings are earned from people. The same networks are played here, as those accounts play them: the likeliest move, no search. Before use, the copy here must reproduce the moves of the accounts' real games.
- **B. Mistakes in people's positions.** The opponent moves in every position of real games from eight rating bands, and a referee scores its move and the person's. The rating where people lose as much as it does is its error-equivalent rating. This doesn't use any game result.
- **The control for B.** maia1 is put through B as if it were an opponent. Its rating is known, so B's error shows. If B misses maia1 by more than 100 points, its raw reading isn't used as a rating without saying so.
- **C. Games against simulated people.** Maia-2 (rapid) gives the chance that a person of a given rating plays each move. Drawing moves from it gives an imitation of an ordinary player, slips included. How strong the imitation really is comes from its games against maia1, 5 and 9, not from its name.

A and C both use games, but against different models. Only B is free of game results. A and B are the two independent methods in the rule above.

**Intervals** are 95%. Match intervals come from the variance of single games. Mistake rates are resampled by game, so moves in one game aren't treated as independent.

**The referee** is Debian's Stockfish 16. The opponents use Stockfish 19, so the referee may forgive them moves another judge wouldn't. To size that, the same moves are judged again by an engine from outside the family.

**What each opponent gets.** Tomasz: everything, on every build that changed him. Priya, Femi and Aiko: A, B and C, before and after #108. The rest: A, plus B where people of the label's rating exist. The ladder is replayed for every step.

## Changes after the results

- **The rating scale, checked twice more.** Stockfish's own scale (`UCI_Elo`) was added for three opponents and the three networks, because the first labels came from it ([§12](../../DECISIONS-HISTORY.md)). Tomasz's original anchor of ten games was replayed over 200.
- **The control for B, and a second reading.** B puts maia1 within 3 points of its rating, so it passes the test above. maia5 and maia9 were put through it too, and it reads them 109 and 126 points high. So each opponent also gets a second figure: the raw reading set on a line through those three. The raw reading is independent of A. The second one shares A's three ratings, though not its games.
- **What "loses as much" means.** The average loss per move is the headline, because it uses every move. Counting only mistakes of 15 or 30 points gives wider answers, in [RESULTS.txt](RESULTS.txt).
- **C counts for less than planned.** Maia-2's simulated people are weaker than the rating they are given, and more so the higher it is: 1000, 1300, 1500 and 1700 play at about 1170, 1350, 1380 and 1440. Drawing a move at random at every turn adds slips a person wouldn't make. Their strength is measured here, so C still works as a cross-check, but it isn't independent of A.
- **The very weak and the very strong.** Pip, Rosa and Marco score under 10% against maia1, so their ratings come mostly from simulated people of 1000. Emil scores over 99% against all three networks, so his rating is only loosely held. Neutro wasn't measured, because nothing with a human rating comes near him.
- **The range in the review's table** covers the 95% intervals of the fit of A and C and of B's second figure, plus 50 points either way for the networks' ratings.
- **The second referee** judged 60 games in three bands, not everything.
- **Fewer bands for the strong.** Ines, Dr. Ofori and Emil were judged from 1400 up, and Margit, Joon and Aiko from 1200, because lower positions say little about them.
- **Settings for the brief.** Seven single changes to Tomasz were tried, then two sets for Tomasz to Joon. The first left uneven steps, and the second is in the brief. These are starting points for a build, not a finished tuning.

## The players

- **Opponents:** the shipped `src/engine.js` through `tools/sf-node.mjs`, each with its style and repertoire, from the starting position, colours alternating. `@babd7f6` is the build before #108, `@c0c7023` the one before Tomasz's tunnel vision learnt to see a recapture (§39), and `@101ea79` the last with the house engine.
- **maia1, maia5, maia9:** the published networks, in someone else's [conversion to ONNX](https://huggingface.co/cstr/maia-chess-onnx-opset15), likeliest move. [maia-check.py](maia-check.py) compares them with the accounts' own games in the January 2025 database. From move 9 they choose the account's move 89%, 93% and 97% of the time ([output](maia-check.txt)). In most games they match every move, and the rest bunch in some games, as if those accounts ran a different set-up then.
- **Their ratings.** maia1 1510, maia5 1620, maia9 1715. Each is the middle of its January 2025 rating in the database and its December 2026 profile, from 694,000, 250,000 and 234,000 rapid games. The two dates differ by 30 to 70 points, and the scale itself drifts, so every rating here carries **about ±50 points** that no number of games removes.
- **Simulated people:** Maia-2 0.11.0 (rapid), one move drawn from its chances for that rating against that rating.
- **People:** the same January 2025 file, bands and filters as the [21 December review](../2026-12-opponents/METHOD.md#the-games). 120 games a band, 115 in 400–599.

## Chess.com

No open data links the two sites, so the conversion is second-hand. Two published tables were used: one that copies ChessGoals' survey ([PeekChess](https://peekchess.com/compare/lichess-to-chess-com-rating)) and lucb3's, which matched the quality of moves in 75,000 games across both sites ([Chesstriage](https://chesstriage.com/chess-rating-percentiles/)). For Lichess rapid 1500 they say about 1100 and 1180. Where both apply they differ by about 80 to 130 points. The range given is the spread between them. ChessGoals' own site refused an automated visit, so its table wasn't checked at the source.

## Limits

- **maia1, 5 and 9 aren't people.** Their ratings were earned from people, but they play one style and never have a bad day. An opponent that suits or troubles that style is misjudged. B and the second referee are the check on that.
- **No clock.** The Lichess ratings come from games with one. A person without a clock probably plays better than their rapid rating, by an amount not measured here. So the app's opponents will feel a little weaker than these figures to someone who takes their time.
- **Chance.** Several games run at once from one stream of random numbers, so a rerun lands inside the intervals, not on the same digits.
- **No person played.** No games of the player's own were supplied.

## Reproduction

`sh review/2026-12-strength/reproduce.sh <dir>` prints [RESULTS.txt](RESULTS.txt) from the results kept here. With `FULL=1` it plays and judges everything again. [labels.mjs](labels.mjs) checks the name, rating and setting on screen in every mode, against a build served on port 4175.
