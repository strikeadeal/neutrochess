# Home, second redesign (DECISIONS.md §24): screenshots and self-review

Nothing here ships (`tools/build.mjs` copies only `src/`).

## What's here

- **`before/`** is §23's Home (the commit before this work). **`after/`** is this redesign. Both come from `tools/home-shots.mjs`, the same states with the same seeds, at device scale 2.
  - File names: `{se,393,promax}[-large]-NN-state[-chromium].jpg`. The phones are SE (375×667), 393×852 and Pro Max (430×932).
  - `-large` is a 28 px root, iOS's first accessibility text size.
  - Every still is from Playwright's **WebKit** except `-chromium`. Those are the moments with the 3D board on screen, which Playwright's WebKit flattens (VERIFICATION.md).
- **`compare/`** has §23, §24 and the matching reference side by side, at 393×852, the references' size, with normal and large text. Other sizes: `node tools/home-compare.mjs --only=se-` (or no `--only` for all).
- **The references are not in the repository:** they're another company's app and this repository is public. The third panel names the reference. `node tools/home-compare.mjs --refs=DIR --only=393-` fills it from a local folder into `compare-refs/` (git-ignored). The owner has the three-way sheets.
- **Other files:**
  - **`mock.jpg`:** the static mock-ups made before the build.
  - **`portraits.jpg`:** the portrait style test, and the final eight at every size they're shown.

**States, by number** (§23 has no equivalent for 02, 07, 18 and 22; `compare/` shows its closest state instead):

| # | State | # | State |
|---|---|---|---|
| 01 | first launch: the Play hub | 12 | Records, nothing played |
| 02 | the hub, returning player | 13 | Settings |
| 03 | Computer, Marco chosen, with records | 14 | a game in progress (the board) |
| 04 | Computer, scrolled to the end | 15 | a puzzle in progress (the board) |
| 05-1…8 | Computer with each opponent chosen | 16–17 | in-game Options (and scrolled) |
| 06 | Computer with a game in progress (Options → Home) | 18 | the hub with a game in progress |
| 07 | the options sheet | 19 | launch after a finished game (Play and Last game) |
| 08 | Two players | 20 | 2D: hub with a game and a puzzle in progress |
| 09 | Puzzles | 21 | 2D: in-game Options with both in progress |
| 10 | Puzzles with a puzzle in progress | 22 | 2D: Computer with a game in progress |
| 11 | Records | | |

## Self-review against the references

My judgement, screen by screen, from these stills next to the five reference screenshots at the same size. "Matches" means the structure and finish the brief asked for, not the look.

### Play hub (reference 5; states 01, 02, 18, 20)

- **Matches:**
  - A hero, one dominant button under it, ways to play as large rows with illustrated icons, and a tab bar.
  - Our main button says what it starts ("Play Pip · Level 1 · you play White", "Continue game · You v Marco · Move 4 · Your move"), which theirs ("Start Game") doesn't.
  - The hero is the strongest thing in this redesign: the opponent at your own board, with the game's ray-traced pieces. It changes with your board and your opponent.
- **Short:**
  - **The row icons are composites,** not one crafted icon each: three small faces, two pawns, the puzzle glyph. They're the weakest illustrations on the screen.
  - **The hero is much bigger than the reference's.** Their hero is a small emblem; ours takes about a third of a 393×852 screen. I chose that for identity. On a Pro Max there's empty space under the two rows, which the reference fills with features NeutroChess doesn't have.

### Opponent choice (reference 3; states 03, 04, 05-*)

- **Matches:**
  - The chosen opponent large at the top with their line in a speech bubble, name, level and rating, record and style.
  - Portraits grouped by level (Getting started, Club level, Strong), a rosette on the beaten, and a ring and brass name plate on the chosen one.
  - Three iconic colour buttons, the options sheet, and one big Play. No padlocks.
- **Short, and the biggest gap overall:**
  - **The portraits.** The reference's characters are painted, three-quarter, with varied poses. Ours are flat vector: front-facing with a tilt, one shade and one highlight per shape. They're consistent and each has a personality (Marco shouting the charge, Aiko's sideways look). But at the header size they read as good clip art rather than characters, and the eight share one face construction. I chose the simpler style on purpose (the brief allows it) because I couldn't draw painted characters consistently by hand.
  - **Only 3 of the 8 portraits are on the first screen** at 393×852, plus the chosen one in the header. The rest scroll, as in the reference, but §23 showed all eight at once. Large tiles were the trade for portraits you can actually see.
  - **With large text,** the dock (Options, colours, Play) takes about half the screen. The grid starts under it: the first screen shows only the chosen opponent and the tops of two tiles. Everything is reachable and nothing clips, but it's not a good first view.

### Game in progress (reference 4; state 06)

- **Matches:** **Continue game** is the brass button and **New game** the quiet one, as in the reference. Ours are side by side (stacked with large text), theirs stacked.
- **Short:** nothing I'd change. An SE wrapped "Continue game" onto two lines; fixed during this review, and the stills show the fix.

### Options sheet (reference 2; state 07)

- **Matches:** a titled sheet with Done, labelled switches with a line each, and its own Play. It has three switches against their six, because NeutroChess has three of those settings.
- **Short:** nothing significant. With large text the three rows wrap to two lines each and the sheet grows, but stays clear of the top.

### Two players (no reference; state 08)

- **Clean and consistent:** the two kings on the board strip, names, head-to-head, Turn the board, colour, Play.
- **Short:** the board strip with two kings is a reuse of the hub's stage, not art of its own. Found during this review: switching from Computer to Two players opened it scrolled to the bottom (the two share one scroller), so the names were off screen. Fixed; it now opens at the top, and a test checks it.

### Puzzles (reference 1; states 09, 10)

- **Matches:**
  - A place: a lawn laid out as a board, a numbered path with solved tiles ticked and a flag every 10, and a coach with a line chosen from your progress.
  - The rating large with the streak, a bar to the next flag, Today as a calendar tile, and one big Solve puzzles.
- **Short:**
  - **The world is much plainer than the reference's.** Theirs is a dense illustrated set (furniture, lamps, statues, depth and lighting). Ours is a lawn, two lamps, hedges and two of the game's pieces. It reads as a place, but a sparse one, and it never changes as you progress.
  - **The coach is a small head-and-shoulders** at the bottom of the world, not the reference's prominent presenter.

### Records, Settings, in-game Options (no reference; states 11–13, 16–17, 21)

- **Records:** portraits, W/D/L, the puzzle card and the head-to-head; the empty state has Pip with a line. Settings is one card of rows.
- **Short:** both are plain lists, done neatly but not illustrated. In-game Options is the game screen's sheet with the Home and Records buttons and the row for the other thing in progress.

### Across every screen

- **The type works:** Nunito 900 for titles and buttons gives the rounded, heavy voice the references have, without being their face.
- **The brass buttons look physical** in stills, but I haven't felt the press on a phone.
- **Spacing is consistent.** The dock and tab bar make the bottom third of every set-up screen busy on an SE, and with large text that's the main cost.

### What I'd do next, in order

1. **Redraw the portraits** at a higher bar: three-quarter heads with more individual construction, keeping the flat palette. They're the main thing between this and the references.
2. **Give the puzzle world more set pieces** that appear as you pass flags. Nothing locks; it just fills in.
3. **Compact the dock at large text:** Options as an icon button beside the colours, so the grid starts on the first screen.
