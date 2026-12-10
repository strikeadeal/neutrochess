# Review material for the 3D redesign (not part of the app build)

Everything here was produced by the tools in `tools/`; nothing in this folder ships (`tools/build.mjs` copies only `src/`).

| What | Before (first release) | After (3D) |
|---|---|---|
| Every screen and moment from the brief, at iPhone SE (375×667), 393×852 and Pro Max (430×932) | `before/*.jpg`: Playwright WebKit stills (fine for the flat board) | `after/stills/*.jpg`: 3D as Chromium stills at device scale 2; `*-2d.jpg` = the 2D view (the first release's design), Playwright WebKit stills like `before/`, so the two compare pixel for pixel |
| The same moments, from real WebKit's compositor | — | `after/webkit-frames/*.jpg`: last video frame per moment, 1× |
| Recordings: a full move with the reply, a capture, checkmate (WebKit) | `before/393-{move,capture,checkmate}.webm` | `after/recordings/393-{move,capture,checkmate}.webm` |
| Measurements (`tools/measure.mjs`) | `before/measure-{webkit,chromium}.json` | `after/measure-{webkit,chromium}[-2d].json` |
| Complete games through the UI in WebKit (`tools/playthrough.mjs`) | — | `after/playthrough-webkit.json` |

**Why the after stills are from Chromium:** Playwright's WebKit screenshot API on Linux paints 3D-transformed layers without perspective. Its video screencast (from the real compositor) is correct, hence the WebKit frames. See VERIFICATION.md.

**Moments, by file number:**

| # | Moment | # | Moment |
|---|---|---|---|
| 01 | opponent list | 11 | promotion tray |
| 02 | game start (160 ms) | 12 | hint arrow |
| 03 | game start (settled) | 13 | reviewing the move list |
| 04 | selected piece with legal moves | 14–16 | Sage, Walnut, Slate |
| 05 | drag | 17 | flipped board |
| 06–07 | capture (mid, after) | 18 | playing Black |
| 08 | check | 19 | Options |
| 09–10 | checkmate, game-over card | | |

## Pass-and-play (`duo/`)

`tools/duo-shots.mjs`: Chromium stills at device scale 2, `{se,promax}-{3d,2d}-NN-*.jpg`. 01 Home's Two players tab, 02 the start, 03 White to move, 04 a handover (the board mid-turn), 05 Black to move, 06 check, 07 checkmate, 08 result card, 09 game report, 10 a key moment in review, 11 End the game?

## Puzzles (`puzzles/`)

`tools/puzzle-shots.mjs`: Chromium stills at device scale 2, `{se,promax}-{3d,2d}-NN-*.jpg`. 01 Home's Puzzles tab (with some progress), 02 a puzzle as it opens (after the opponent's move), 03 a right move (★ Best move, green square), 04 a wrong move (`??` Blunder, red square, before it's taken back), 05 the hints (the nudge in the bubble, the move's arrow), 06 solved (a mate in 3), 07 a move the engine accepted as good as the puzzle's (Excellent, solved). The puzzle in 02–06 is Lichess's Pkr3J (CC0); 07's is crafted.

## Home (`home/`)

`tools/home-shots.mjs`: Playwright **WebKit** stills at device scale 2 (Home is flat, so WebKit's screenshots are exact), `{se,393,promax}[-large]-NN-*.jpg`; `-large` is a 28 px root (iOS's first accessibility text size); `*-chromium.jpg` are the moments that show the 3D board, from Chromium, which keeps perspective.

- `before/` (the previous release): 01 first launch, 02 the Computer tab with records, 03 scrolled to the end, 04 Two players, 05 Puzzles, 06 a game in progress, 07 Home over it, 08 a puzzle in progress, 09 Home over it, 10 Options. Its large-text stills are identical to normal text: the old Home ignored text size.
- `after/` (DECISIONS §23): 01 first launch, 02 Computer (returning player, with records), 03 scrolled to the end, 04 Two players, 05 Puzzles, 06 Records, 07 Settings, 08 a game in progress, 09 Home over it (the game's card), 10 a puzzle in progress, 11 Home over it (both cards), 12 Options, 13 Options scrolled, 14 Records over the game, 15 the 2D view's Home, 16 the 2D view's Settings, 17 Home with a game and a puzzle in progress on Computer in 2D (the state in the first iPhone screenshots after release), 18 the 2D Options sheet. Regenerated after the visual fixes at the end of DECISIONS §23, so these show the current design. Since then Home's header has a third button, **Story** (DECISIONS §24): see `story/*-01-home-story-button.jpg`. With wider fonts than an iPhone's, such as WebKit's on Linux, the knight beside the name now gives way at SE width so the header stays on one line.

## Story (`story/`)

`tools/story-shots.mjs`: Chromium stills at device scale 2, `{se,393,promax}-NN-*.jpg`. Progress and games are seeded in storage. Where a game would have to be played out to reach a moment (07, 08, 13, 14), the result is set with the test hook (`__nc.endStory`), so the board behind those cards is not a real mate. The 3D board needs Chromium for its stills, as above.

01 Home with the Story button, 02 the ladder (six rungs climbed, Ines next), 03 an introduction (Ines's first words), 04 the challenge (rung, rating, colour, club rules), 05 a game in progress, 06 a loss (by resignation), 07 a win, 08 what follows a first win (her words, then the next rung's introduction), 09 the boss's arrival, 10 Neutro's words, 11 the boss challenge, 12 the boss game, 13 the finale, 14 the finale (Emil), 15 the completed ladder, 16 Records with the Story section.

`run-through.txt`: the log of `tools/story-run.mjs`, the full story by touch on the built app under /neutrochess/, offline, in Chromium (see VERIFICATION.md).

## Courses (`courses/`)

`tools/course-shots.mjs`: Chromium stills at 393×852 (iPhone 14 Pro), device scale 2, with its insets (`?debugsafe=59,34`). Progress is seeded in storage (two Italian lines and one Caro-Kann line learnt); every line is played through the UI.

01 Home's Puzzles tab with the Opening courses card, 02 the course list, 03 a course (the Italian, one line due), 04 Learn (Caro-Kann, Classical, after three of your moves), 05 a drill (the Italian's …d6 line), 06 a mistake (d3, not the line's d4), 07 the help after a second miss (the move drawn, its note), 08 a completed line (Clean), 09 the progress it made (Next, back to the course). 10 the Scotch Gambit, 11 Learn before 6.Bxf7+ (the f7 trick), 12 the King's Indian (from Black's side), 13 Learn before 10…f5. 02 and 10–13 were regenerated for DECISIONS §35, so 02 shows six courses on Home's Courses tab; 01 and 03–09 are from §32's build.

## Getting around Home (`nav/`)

`tools/nav-shots.mjs` (DECISIONS §34): Chromium stills at 393×852 (iPhone 14 Pro), device scale 2, with its insets (`?debugsafe=59,34`), at the default text size and with large text (`393-large-*`, iOS's first accessibility size, 28 pt). `before/` is the build before §34, reached through its own controls (Story by the header button, Courses by Puzzles → Opening courses); `after/` is this one. A returning player is seeded (records, puzzle progress, six Story rungs climbed, one course line due); 03, 04 and 12 add games in progress.

01 first launch, 02 no game in progress, 03 everything in progress at once (a game, a Story game, a puzzle, a course drill), 04 the same scrolled to the end, 05 Computer, 06 Computer scrolled, 07 Two players, 08 Puzzles, 09 Puzzles scrolled, 10 Story (before: the ladder screen; after: Home's Story tab), 11 Courses (before: the Courses screen over Puzzles; after: Home's Courses tab), 12 one game in progress.

The earlier sets (`home/`, `story/*-01-home-story-button.jpg`, `courses/*-01-*`) show Home as it was before §34.

## Femi, Margit and Joon (`opponents/`)

`tools/module-shots.mjs --only=-added --out=review/opponents` (DECISIONS.md#added): Chromium stills at 393×852 (iPhone 14 Pro), device scale 2, with its insets (`?debugsafe=59,34`), at the default text size and with large text (`393-large-*`, 28 pt). The returning player from `modules/` (records, six rungs climbed on the thirteen-rung ladder, so Margit is next).

05 Computer with all eleven (Aiko chosen); 12–14 Computer with Femi, Margit and Joon chosen (each portrait and nameplate); 15 the Story tab (the long tables: the three plates around yours); 16 The Ladder, opened at your rung; 17 The Ladder scrolled to the front room; 18 a new rung's story card (Margit's introduction); 19 the Story tab for a player who had climbed past them before they joined (Aiko next; Femi, Margit and Joon open and marked New in the strip and on the ladder); 20 that player's one-time card, *Three new plates*.
