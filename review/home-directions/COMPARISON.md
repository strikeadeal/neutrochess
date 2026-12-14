# Three ways Home could work

**Outcome.** The player chose [B, Open tables](../open-tables/). The original recommendation and captures follow.

**Recommend A, the match.** In the installed example the player has to distinguish an untouched board from another start against Femi. A gives the saved position the only board, keeps the seat and turn beside Play and puts the replacement action below the other activities. With four saves, all four returns still fit above the bar. B makes more sense for a player who recognises positions faster than names. C is the strongest invitation to practise.

[A b4021c5](https://github.com/strikeadeal/neutrochess/commit/b4021c5), [B 387e4ed](https://github.com/strikeadeal/neutrochess/commit/387e4ed) and [C 24d3c40](https://github.com/strikeadeal/neutrochess/commit/24d3c40) branch from [main at 6a28919](https://github.com/strikeadeal/neutrochess/tree/6a28919). Only the study goes to main. No saved data changes.

## The phone case

| Installed | Main | A · Match | B · Tables | C · Today |
|---|---|---|---|---|
| [![Installed, untouched Femi board with other saves](../2026-12-design/IMG_8267.png)](../2026-12-design/IMG_8267.png) | [![Main, untouched Femi board with other saves](main/393-zero.jpg)](main/393-zero.jpg)<br>[End](main/393-zero-end.jpg) | [![A · Match, untouched Femi board with other saves](a/393-zero.jpg)](a/393-zero.jpg) | [![B · Tables, untouched Femi board with other saves](b/393-zero.jpg)](b/393-zero.jpg) | [![C · Today, untouched Femi board with other saves](c/393-zero.jpg)](c/393-zero.jpg) |

[IMG_8267](../2026-12-design/IMG_8267.png) is the only installed Home. The phone predates the zero-move wording fix. The same situation is staged here with Femi before move one, Dr. Ofori on rung 11, a puzzle saved and reviews due. Records, lesson counts, puzzle, date, typefaces and focus outlines can differ. [IMG_8268–8274](../../REVIEW.md#first-look-and-device-comparison) show the other screens to preserve. The single-game example below uses the position after 4…Bb4 in IMG_8273.

## What changes

| | [A · The match](https://github.com/strikeadeal/neutrochess/tree/b4021c5f59fc8c8a9f70661f0de6a043fedb1d69) | [B · Open tables](https://github.com/strikeadeal/neutrochess/tree/home-direction-b) | [C · Today](https://github.com/strikeadeal/neutrochess/tree/24d3c408f78c80971cf2271790ebc1fd60faa407) |
|---|---|---|---|
| Idea | Give the current game the stage, then scan other saves and suggestions in two short lists. | Choose between playable positions on equal terms in a gallery. | Start with the day's practice, then return to the match and other saves. |
| Best at | Recognising the right match and whose turn it is. The board gives way to a portrait on a fresh start. | Comparing several positions at once. A fifth choice spans both columns. | Seeing the actual daily position, the course step and the next challenge before deciding what to do. |
| Cost | Story, puzzles and courses use symbols in place of position previews. The match still leads after returning from a lesson. | Two Pip invitations on first launch. Two similar gold tiles when a puzzle and the daily coexist. Cards move as activities finish. | The match moves down as more practice becomes available. On return, focus goes to the first available suggestion. |
| Build risk | **Low.** Keep the existing focus target and saved region. Check long player names and the change of board size as saves arrive. | **High.** Verify VoiceOver region navigation across the grid, single-column reflow at large text and the reading order after a remote save. | **Medium.** Verify focus when Today empties and scroll stability on puzzle load. Confirm on phone that practice deserves the first swipe. |
| Earlier choices | Keeps the single primary action and separate New game. The busy comparison supports spending the board detail on one position. | Relaxes the single primary action. Four tables fit together on first launch and all four returns are visible in the busy example. The fifth choice stays exposed. | Reverses game-first priority. In the single-game capture the daily has room for a larger diagram and the match is still directly reachable. No evidence yet that this is faster for a returning player. |

All three keep the six labelled destinations, Options → Home, the two tools, set-up screens and automatic return at launch. No carousel, extra mode menu, new save key or downloaded font. New game uses the existing replacement check. The review total covers all courses, including during a saved drill. A number on a specific drill covers that course only. The saved region keeps **Last game** for a lone result, **Recent activity** for mixed results and **In progress** for live rows. The featured live match stays outside it. The two-layer transition in [rank 13](../../REVIEW.md#ranked-findings) stays constant for comparison.

**References.** In [Lichess Mobile's Boards image](https://lichess.org/mobile), each pairing sits directly against its position. A uses that proximity for a single match. B takes the simultaneous view of several games, each with its own identity. In the [Chess.com iPhone gallery](https://apps.apple.com/us/app/chess-play-learn-online/id329218549), Lessons marks the next step on the path and Puzzles puts the task on its board. C uses that sequence and gives the daily its own diagram. These are observations from publisher images. No reference assets were copied. The backgrounds are original generated illustrations packed as local WebP files. The pieces, portraits, tab symbols and type stack are NeutroChess's.

## Taps from Home

| Destination | Main | A | B | C |
|---|---:|---:|---:|---:|
| Resume game, Story, puzzle or course | 1 | 1 | 1 | 1 |
| Open untouched board or last result | 1 | 1 | 1 | 1 |
| Usual computer set-up, no moves to replace | 1 | 1 | 1 | 1 |
| Replace a game with moves, including confirmation | 2 | 2 | 2 | 2 |
| Different opponent, no live game | 3 | 3 | 3 | 3 |
| Open any mode, Records or Settings | 1 | 1 | 1 | 1 |
| Start two players with current seats, no live game | 2 | 2 | 2 | 2 |
| Daily or next puzzle, Story rung or course step when offered | 1 | 1 | 1 | 1 |
| Return from a board via Options → Home | 2 | 2 | 2 | 2 |

Counts follow the controls and handlers in each build and [the navigation tests](../../test/e2e/nav.spec.js). They count the activation, excluding scrolling and subsequent Story dialogue. A WebKit walkthrough on each build exercised all four resumes, all tabs, Records, Settings and cancelling replacement with the original moves intact. Other counts are path inspection. A new computer game before move one follows main's existing rule, which asks for confirmation only for an unfinished game with moves.

## Responsiveness

Two CPUs with `taskset -c 0,1` in Linux WebKit. This is a proxy, not A16 or ProMotion. Values in milliseconds.

| Measure | Main | A | B | C |
|---|---:|---:|---:|---:|
| Navigation to first frame ready for a Records tap · median / max | 324 / 480 | 320 / 354 | 364 / 420 | 331 / 369 |
| First Records tap answered after launch · median / max | 4 / 5 | 3 / 4 | 4 / 9 | 8 / 65 |
| Records tap answered after Options → Home · median / max | 7 / 8 | 11 / 11 | 8 / 9 | 7 / 13 |
| Mixed taps · median / p95 | 2 / 9 | 3 / 12 | 2 / 10 | 2 / 9 |
| Slide frames · median / p95 | 16 / 28 | 16 / 26 | 16 / 27 | 16 / 24 |
| Move frames · median / p95 | 16 / 19 | 16 / 19 | 16 / 18 | 16 / 18 |

Each prototype carries `tools/direction-perf.mjs`. Nine fresh contexts per build, same local server set-up and insets, sound off and service workers blocked. The first frame checks that the centre of Records is inside the safe area and receives the hit. A real Playwright tap must open Records. Response runs from click timestamp through the handler that opens it. It excludes touch recognition and animation completion. The return path starts a game and taps Options, Home and Records in succession. The last three rows use the existing `tools/polish-perf.mjs` six-round sequence including 53 taps. Small differences are too noisy to rank.

The separate first-tap and idle test in `responsive.spec.js` recorded these response / next frame pairs for Records after returning from a game. Chromium uses 4× throttling. WebKit uses the existing CI budget.

- Chromium · Main 19/87, A 19/55, B 27/82, C 21/54.
- WebKit · Main 7/52, A 6/74, B 8/51, C 8/49.

## Compare each state

Select an image for the full capture. Each row uses the same fixture across builds. End links show the bottom of scrollable content.

### First launch

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, First launch](main/393-first.jpg)](main/393-first.jpg) | [![A · Match, First launch](a/393-first.jpg)](a/393-first.jpg) | [![B · Tables, First launch](b/393-first.jpg)](b/393-first.jpg) | [![C · Today, First launch](c/393-first.jpg)](c/393-first.jpg) |

### One computer game

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, One computer game](main/393-single.jpg)](main/393-single.jpg) | [![A · Match, One computer game](a/393-single.jpg)](a/393-single.jpg) | [![B · Tables, One computer game](b/393-single.jpg)](b/393-single.jpg) | [![C · Today, One computer game](c/393-single.jpg)](c/393-single.jpg) |

### Two players

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Two players](main/393-duo.jpg)](main/393-duo.jpg) | [![A · Match, Two players](a/393-duo.jpg)](a/393-duo.jpg) | [![B · Tables, Two players](b/393-duo.jpg)](b/393-duo.jpg) | [![C · Today, Two players](c/393-duo.jpg)](c/393-duo.jpg) |

### Four activities in progress

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Four activities in progress](main/393-all.jpg)](main/393-all.jpg)<br>[End](main/393-all-end.jpg) | [![A · Match, Four activities in progress](a/393-all.jpg)](a/393-all.jpg)<br>[End](a/393-all-end.jpg) | [![B · Tables, Four activities in progress](b/393-all.jpg)](b/393-all.jpg) | [![C · Today, Four activities in progress](c/393-all.jpg)](c/393-all.jpg) |

### A finished game

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, A finished game](main/393-finished.jpg)](main/393-finished.jpg) | [![A · Match, A finished game](a/393-finished.jpg)](a/393-finished.jpg) | [![B · Tables, A finished game](b/393-finished.jpg)](b/393-finished.jpg) | [![C · Today, A finished game](c/393-finished.jpg)](c/393-finished.jpg) |

### A result beside live saves

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, A result beside live saves](main/393-mixed.jpg)](main/393-mixed.jpg)<br>[End](main/393-mixed-end.jpg) | [![A · Match, A result beside live saves](a/393-mixed.jpg)](a/393-mixed.jpg) | [![B · Tables, A result beside live saves](b/393-mixed.jpg)](b/393-mixed.jpg) | [![C · Today, A result beside live saves](c/393-mixed.jpg)](c/393-mixed.jpg) |

### Puzzle load failure and retry

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Puzzle load failure and retry](main/393-failure.jpg)](main/393-failure.jpg) | [![A · Match, Puzzle load failure and retry](a/393-failure.jpg)](a/393-failure.jpg) | [![B · Tables, Puzzle load failure and retry](b/393-failure.jpg)](b/393-failure.jpg) | [![C · Today, Puzzle load failure and retry](c/393-failure.jpg)](c/393-failure.jpg) |

### Daily done and reviews due

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Daily done and reviews due](main/393-next.jpg)](main/393-next.jpg) | [![A · Match, Daily done and reviews due](a/393-next.jpg)](a/393-next.jpg) | [![B · Tables, Daily done and reviews due](b/393-next.jpg)](b/393-next.jpg) | [![C · Today, Daily done and reviews due](c/393-next.jpg)](c/393-next.jpg) |

### Imported position before a move

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Imported position before a move](main/393-import.jpg)](main/393-import.jpg) | [![A · Match, Imported position before a move](a/393-import.jpg)](a/393-import.jpg) | [![B · Tables, Imported position before a move](b/393-import.jpg)](b/393-import.jpg) | [![C · Today, Imported position before a move](c/393-import.jpg)](c/393-import.jpg) |

### Only Story in progress

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Only Story in progress](main/393-story.jpg)](main/393-story.jpg) | [![A · Match, Only Story in progress](a/393-story.jpg)](a/393-story.jpg) | [![B · Tables, Only Story in progress](b/393-story.jpg)](b/393-story.jpg) | [![C · Today, Only Story in progress](c/393-story.jpg)](c/393-story.jpg) |

### Only a puzzle in progress

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Only a puzzle in progress](main/393-puzzle.jpg)](main/393-puzzle.jpg) | [![A · Match, Only a puzzle in progress](a/393-puzzle.jpg)](a/393-puzzle.jpg) | [![B · Tables, Only a puzzle in progress](b/393-puzzle.jpg)](b/393-puzzle.jpg) | [![C · Today, Only a puzzle in progress](c/393-puzzle.jpg)](c/393-puzzle.jpg) |

### Only a drill in progress

| Main | A · Match | B · Tables | C · Today |
|---|---|---|---|
| [![Main, Only a drill in progress](main/393-course.jpg)](main/393-course.jpg) | [![A · Match, Only a drill in progress](a/393-course.jpg)](a/393-course.jpg) | [![B · Tables, Only a drill in progress](b/393-course.jpg)](b/393-course.jpg) | [![C · Today, Only a drill in progress](c/393-course.jpg)](c/393-course.jpg) |

## Reproduce

Use any prototype branch's `tools/design-fix-shots.mjs --rank=home` with Node, setting `BASE_URL` to each served build and `--out` to its own directory. Run in UTC for the completed daily fixture. The study uses Playwright WebKit at 393×852, scale 2, default text and `?debugsafe=59,34`. Saved scenarios start with test data in a fresh browser context. Live boards return through Options → Home. Failure blocks puzzles.txt and taps Daily puzzle. The dates and daily diagram change over time.

Linux WebKit cannot establish installed safe-area behaviour, actual iOS text metrics, VoiceOver speech, thumb comfort, first-touch feel or 60/120 Hz motion. The 28 px layout probe is a stress check. The installed phone is still needed before choosing final spacing.
