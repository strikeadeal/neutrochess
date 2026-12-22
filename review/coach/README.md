# What the coach says, measured

Evidence for [DECISIONS → The coach](../../DECISIONS.md#coach): the moves her reasons were measured on, what she says of each, and how they were checked. Reasons come from `src/explain.js`; the counts below are from the version committed with this file.

## The two sets of 150

| File | Holds |
|---|---|
| `tuning.json` | 150 moves used while the reasons were written |
| `held-out.json` | 150 moves from other games, scored once the rules were settled |
| `tuning-results.json`, `held-out-results.json` | What she says of each: `sort` is `reason` (proven), `fact` (true, but not the whole reason), `none` (she says it isn't clear-cut) or `quiet` (a good move with nothing worth saying) |

The moves come from people's games on Lichess, rated 400 to 2,150 (the games of the 21 December review, `review/2026-12-opponents/scored.tar.xz`). Each set has 50 from the opening, 50 from the middlegame and 50 from the endgame, half by White and half by Black, spread over the rating bands. Two in three are inaccuracies, mistakes, missed chances or blunders. `tools/explain-set.mjs pick` chose them by a fixed seed (1 and 2). Scores and lines are from the app's own engine at its own budget (100,000 nodes, 1.5 s).

| Set | | Moves | Specific reason | A true fact | Not clear-cut | Quiet | False |
|---|---|---:|---:|---:|---:|---:|---:|
| Tuning | Inaccuracies | 30 | 11 | 12 | 7 | | 0 |
| | Mistakes | 24 | 8 | 12 | 4 | | 0 |
| | Missed chances | 24 | 16 | 2 | 6 | | 0 |
| | Blunders | 24 | 15 | 6 | 3 | | 0 |
| | Good moves | 48 | 4 | | | 44 | 0 |
| Held out | Inaccuracies | 30 | 8 | 14 | 8 | | 0 |
| | Mistakes | 24 | 5 | 9 | 10 | | 0 |
| | Missed chances | 24 | 10 | 9 | 5 | | 0 |
| | Blunders | 24 | 12 | 8 | 4 | | 0 |
| | Good moves | 48 | 4 | | | 44 | 0 |

So 35 of the 102 errors in the held-out set get a specific reason, 40 a true but weaker fact, and 27 an honest "I can't point to one clear reason".

**Who read them.** Every comment in both sets was read against its position by an AI, not by a titled player. None was judged false. One in the held-out set was corrected afterwards: 34...Ree8 in Dt450JW5 was told "Rae8 was better: it puts a rook on the open e-file", when a rook already stood there. It now says the reason isn't clear-cut.

## Every move of 716 games

Zero in 150 only shows the true rate is probably under 2%. So `tools/explain-check.py` replays every sentence with [python-chess](https://python-chess.readthedocs.io/), separately from the app's own rules code: is the piece there, can it be taken, does the fork attack both, does the line end in mate? It reads the words, not the data behind them.

| Games | Comments | Board checks | False when first run | False now | Nothing the board can test |
|---|---:|---:|---:|---:|---:|
| 240 used for tuning | 4,247 | 8,789 | | 0 | 300 |
| 240 held out | 4,452 | 9,343 | 2 | 0 | 270 |
| 236 never looked at until the end | 5,825 | 11,891 | 2 | 0 | 536 |

The last row is the fairest estimate of what is still unknown: 2 false comments in 5,826, both about one capture (soeJ8zOl, 16...c5 17.dxc6 en passant, "it takes your pawn on c6", when it stood on c5). That is fixed, with a test, and changed no other comment in the three groups. A fault nobody has met yet is still possible.

Stockfish 16 at 300,000 nodes was also asked about 4,454 comments. It doubted 87: 65 over whether the move was a slip at all or the named one better, where two engines may differ, and 22 over the move she named. Those 22 were read, and each says something true of the board.

## Again

```
node tools/explain-set.mjs run review/coach/held-out.json          # the counts
node --test test/explain.test.mjs                                  # includes: the committed results are what the app says today
node tools/explain-set.mjs all games.jsonl claims.jsonl            # every comment in analysed games
python3 tools/explain-check.py claims.jsonl --nodes 0              # and each checked on the board (needs python-chess)
```
