# How the opponents were reviewed

## What counts as out of character

Written after the first 29 hand-played games had finished, before any bulk result was read. The rule and the measures haven't changed since. What was added or dropped later is listed under [Changes after the results](#changes-after-the-results).

**The yardstick is real players of the same rating.** Lichess rated rapid games, both players inside the band. A bot is compared with the band that holds its label. A behaviour is out of character when both hold:

1. the bot's 95% interval and the band's don't overlap, and
2. the bot's rate falls outside the range of every band within 200 points of its label.

Pip (200) has no band, because Lichess starts at 400. Pip and Rosa are both set against 400–599 and the result is called an extrapolation for Pip.

**What is measured, and the notes it comes from:**

| Measure | Definition | Why |
|---|---|---|
| Takes back | The reply captures on the square where a piece worth 3 or more was just taken, when captures on that square win at least 3 | Priya's king left a rook on g6 after it took her queen. Rosa, Marco and Aiko also failed to take back |
| Takes a free piece | The move captures something that captures on its square win 3 or more for, when one exists | "Punishes loose pieces" |
| How a piece is lost | A move after which captures on one square lose 3 or more, sorted into: *put there* (the piece moved onto the square), *left there* (it was already attacked) and *uncovered* | Rosa kept putting pieces in front of pawns. A person usually forgets one |
| Mate in one | Played when available, and what was played instead | Lead 1 |
| Moves back | A quiet move that puts the piece back where it stood before its last move | Marco's king and knight, Aiko's rook f8 and h8 |
| Finishes the game | From a position won by 5 pawns or more: moves until mate or resignation, and how the advantage changes | Marco up a knight |
| Pushes the winner | A passed pawn that nobody can stop, and whether it is pushed | Marco's a-pawn |
| Castles | By move 10, 15 and ever | Openings |
| After the repertoire | Quality and shape of the first four engine moves against moves 5–12 of people | Priya's 5...Be7 |
| Mistakes against difficulty | Chance of a mistake by the gap between the best move and the second | Lead 2 |
| Mistakes after mistakes | Chance of a mistake after your own mistake over the chance after a good move | Lead 2 |
| Swing between games | Spread of a player's average loss from game to game, less the part explained by the number of moves | Lead 7 |
| Time to reply | The bot's delay against people's clocks, by kind of move | Lead 3 |
| How games end | Mate, resignation, draw, by rating | Lead 4 |
| Character | Trades, checks, king-side pressure, pawns given up, castling, by bot against its neighbours | Lead 5 |

A mistake is a move that loses 15 points or more of winning chance out of 100. That is the app's own blunder threshold (0.3 on the −1 to 1 `winChance` scale in `src/review.js`). Values are 1, 3, 3, 5 and 9.

**Two measures from an outside model of human moves**, added at the same time, also before any bulk result. [Maia-2](https://pypi.org/project/maia2/) (rapid, 23 million parameters) predicts the move a Lichess player of a given rating makes in a position. Its lowest group is everyone under 1100, so for Pip to Priya it says "a player under 1100" and no finer. People in the 400–599 and 600–799 bands are scored by the same model as a control.

| Measure | Definition |
|---|---|
| Ignores the obvious | Maia gives one move 90% or more, and something else is played |
| Out of nowhere | Maia gives the move played less than 0.5% |

## Changes after the results

- **The same positions, added.** Against themselves the opponents reach long, lopsided games that people don't. So each opponent also moved in every position of its band's games from ply 16 (`opponent-review.mjs same`), beside the person's own move. Where both exist, the ranking uses this comparison. Its positions are people's, so it can't show how a game drifts.
- **Two checks, added:** the referee's cost of not taking back, and the seam after the repertoire by Maia-2.
- **Promotions, added.** Bulk games showed it. It wasn't noticed in play.
- **Moves back, dropped.** Over the first 30 moves the opponents undo a move no more often than people (for example Priya 3.2%, people 2.9%). The higher rate over whole games comes from their length.
- **Mate in one, reversed.** On people's positions the opponents mate as often as people or more. See lead 1 in [REVIEW.md](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#leads).

## The games

- **By hand:** 46 games through the real app (built from aea88a9) in Playwright Chromium at 393×852 with `tools/play-by-hand.mjs`. All thirteen opponents. The reviewer is an AI, not a player of any rating, chose its own moves and used no engine. Moves were often queued several at a time, so many losses are the reviewer's own hung pieces. That suits careless play and says nothing about Elo. Notes were written before any engine looked at the position. [PLAYLOG.md](PLAYLOG.md) lists the games and [by-hand.pgn](by-hand.pgn) has the notes in place, word for word, two of them later corrected in the next note.
- **In bulk:** the shipped `engine.js`, Stockfish 19 lite, styles and repertoire through `sf-node.mjs`, a separate engine for each side, a new game id each game, seed 1. 400 games each, Emil 230 and Neutro 4 because of their search length.
- **People:** the first 400 MiB of [Lichess's January 2025 rated games](https://database.lichess.org/) (CC0). Rapid, both players in the band, nobody twice in a band, no bots. 400 games per band, except 400–599, where the file holds only 115.
- **Referee:** Debian's Stockfish 16 at 30,000 nodes, two lines. A different version and network from the app's engine, as in §39, but the same family.
- **Human model:** Maia-2 0.11.0, rapid, on the first 80 games of each comparison.

## Reproduction

`sh review/2026-12-opponents/reproduce.sh <empty dir>` downloads, plays, scores and prints [RESULTS.txt](RESULTS.txt). Every step was run, but one at a time, not as a single run from an empty folder. The single positions and the scratch copy at the end of RESULTS.txt are separate commands. [scored.tar.xz](scored.tar.xz) holds the referee's scores, so `judge` and `report` can be rerun without replaying anything. Single positions: `node tools/opponent-review.mjs ask priya 200 "<fen>"`.

The clamp and the head start were tried in a scratch copy of the repository with [scratch-engine.patch](scratch-engine.patch), never in the app. Their output is at the end of [RESULTS.txt](RESULTS.txt).

- **`CLAMP=100000`** lifts the 1,500 limit in `softmaxPick`: `opponent-review.mjs bots aiko 60`.
- **`EYE=300`** adds 300 to a move that takes back on the square just captured on, takes 300 off a promotion to anything but a queen, and skips tunnel vision when a piece was just taken: `opponent-review.mjs same priya` on the first 150 games of 800–999.

## Limits

- Lichess starts at 400, so nothing here checks Pip (200) against people of that strength. Only 115 games check Rosa.
- A Lichess rapid rating isn't a FIDE rating. [DECISIONS.md](../../DECISIONS.md#engine-and-opponent-strength) notes that it runs higher at club level, so people in a band are probably a little weaker than the label suggests.
- People play on a clock against someone. The app has neither. Times are compared by their shape, not their length.
- Intervals are 95% Wilson and treat moves as independent. Moves in one game aren't, so the true intervals are somewhat wider.
- Maia-2 can't tell an 800 from a 1100, and a strong engine move that people miss also counts as out of nowhere.
- WebKit, the installed iPhone and human testers: not tested.
