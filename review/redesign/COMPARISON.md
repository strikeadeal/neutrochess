# NeutroChess redesign: three directions

The study the redesign came from, kept as it was written. The player picked **A with C's opponents**, which was then [built](README.md). The captures below are of the prototypes.

A study, not a release. When it was written, nothing here was on `main` or on the phone. Each direction is a working prototype in the real app, on its own branch. The rules, engine, ratings, puzzles, courses and save formats are unchanged in all three.

| | Idea | Branch |
|---|---|---|
| **A. The board stays put** (evolution) | Home is the game, paused | `claude/redesign-a` |
| **B. Scoresheet** (departure) | The app is the paper form a game is written on | `claude/redesign-b` |
| **C. On the squares** (bold) | The app is a chessboard, and the opponents are pieces | `claude/redesign-c` |

**Recommendation: A, with C's opponents.** The reasons are [at the end](#recommendation).

## How to read the captures

- In every image, left to right: today's app, A, B, C. Tap an image to zoom.
- They were taken in Playwright **Chromium** at 393×852 pt, with 59/34 pt safe areas simulated. Playwright's WebKit isn't installed in the study's container. Each direction was also opened in WebKitGTK 2.52, where Home and a new game drew as they do in Chromium.
- The system font here is Inter, standing in for the iPhone's SF Pro. Letter widths will differ slightly on the phone.
- "Large text" is a 28 px root size, as in earlier captures.

## What today's app gets wrong

The brief's list was checked against main.

- **Three art styles: confirmed.** All three directions drop the painted scenes and flatten the pieces' shading.
- **Mode colours: confirmed.** They repeat what the title already says and disagree between Story and The Ladder. All three directions use one accent.
- **Everything is an outlined card: confirmed.** No direction outlines a card.
- **46 pt thumbnails: confirmed.** They are now 106 pt (A), 72 pt (B) and 126 pt (C). The main game's board is 393 pt in A and 200 pt in B.
- **The board's top edge moves: confirmed, and worse than listed.** Main has seven positions across eleven states, from 103.5 to 299.5 pt. Each direction has one: 143 pt (A), 59 pt (B) and 157 pt (C).
- **Not on the list: the game screen ignores the phone's text size.** Its text is set in fixed pixels on main, and the three prototypes inherit that. A and B have room under the board to fix it.

## Home

### First launch

![Home on first launch](compare/01-home-first.jpg)

### Everything in progress

![Home with everything in progress](compare/02-home-busy.jpg)

### Large text

![Home on first launch, large text](compare/large-01-home-first.jpg)

![Home with everything in progress, large text](compare/large-02-home-busy.jpg)

## Computer set-up

![Computer set-up](compare/03-computer.jpg)

## A live game

Captures, move feedback and the last move.

![A live game](compare/04-game.jpg)

### Large text

This is the same as the default size, on main and in all three directions, for the reason given above.

![A live game, large text](compare/large-04-game.jpg)

## The result after a win

![The result after a win](compare/06-result.jpg)

## A puzzle

![A puzzle, partly solved](compare/08-puzzle-solving.jpg)

## The Story ladder

The Story tab:

![The Story tab](compare/10-story.jpg)

The Ladder:

![The Ladder](compare/09-ladder.jpg)

## Recordings

Each shows Home, into the game, a move and its verdict, back to Home, choosing an opponent, then the ladder.

| Today | A | B | C |
|---|---|---|---|
| [Today](https://github.com/strikeadeal/neutrochess/blob/19eeb1e1830f8965a614c5bbe73584374235ddfa/review/redesign/main/walk.gif) | [A](https://github.com/strikeadeal/neutrochess/blob/19eeb1e1830f8965a614c5bbe73584374235ddfa/review/redesign/a/walk.gif) | [B](https://github.com/strikeadeal/neutrochess/blob/19eeb1e1830f8965a614c5bbe73584374235ddfa/review/redesign/b/walk.gif) | [C](https://github.com/strikeadeal/neutrochess/blob/19eeb1e1830f8965a614c5bbe73584374235ddfa/review/redesign/c/walk.gif) |

GIFs drop frames, so judge smoothness from [the timings](#checks), not from these.

## A. The board stays put

**Idea.** Home is the game, paused. The board is in the same place and at the same size on Home and in play, so Continue only changes what's around it. Everything else in progress sits in a row of boards underneath. One accent, brass, marks what to press and whose turn it is.

**Strengths**

- Home and the game become one app.
- The result sheet starts at the board's bottom edge, so the final position stays in view.
- It is the calmest of the three during a long game. Nothing competes with the board.
- It is the closest to what the phone has now, so there is the least to relearn.

**Costs**

- With everything in progress, Course, Daily puzzle and New game need a sideways swipe first. Main shows them all at once.
- Import a position slides partly under the Play button.
- It has the least personality of the three. Dark navy with a gold accent is a familiar look.
- Portraits and pieces are still two styles, though quieter ones.
- 108 course notes are too long for their space: 48 of the 54 lines' closing summaries and 60 move notes.

**Build risk: low.** The main layouts are done and most screens inherit them. Course notes and smaller phone sizes are the real work left.

## B. Scoresheet

**Idea.** Clubs record a game on a printed form, and the app becomes that form: light paper, ink blue, a red pen for mistakes and a yellow highlighter for the current move. The moves are the main object after the board, in two columns with the row numbers already printed.

**Strengths**

- It has the best move list: four full moves at 18 px in 44 pt rows. Main shows about two.
- It is the easiest to read in daylight.
- The result is written as it would be on a scoresheet, and the ladder shows where "You" stand.
- It has a clear identity without illustration.
- It has the most room under the board, and every course note fits.

**Costs**

- It is bright at night. A dark version would be a second design.
- Duotone portraits lose each character's colours.
- Tabs and game actions are words only, so they are slower to spot at a glance.
- On Slate, navy pieces and blue squares share a hue. Their measured contrast is about the same as today's black pieces (2.5:1 against 2.6:1), and a white outline helps.

**Build risk: medium.** Every sheet, chart and badge drawn for a dark background needs redrawing for a light one, and the iPhone's status text stays white, so a dark strip must stay at the top.

## C. On the squares

**Idea.** The interface is a chessboard, eight squares wide. Every control is a square or a run of squares, and amber means what it means on the board: this one. The opponents are pawns with the same faces, hair, glasses and caps. The saved board colour now recolours the whole app.

![C on Walnut and Slate](compare/c-board-colours.jpg)

**Strengths**

- It can't be mistaken for another chess app.
- Pieces and people share one drawing style, which is the full answer to the clashing art.
- Home shows all six things in progress at once, with the largest thumbnails.
- The board colour setting does something worth choosing.

**Costs**

- It is the loudest. The chequer beside the board competes with it during a game.
- Equal squares give weak order: only amber says what comes first.
- The strips above and below the board share its colours, so its edge rests on a 2 pt line.
- Mini boards on dark squares are low in contrast.
- Long titles and large text strain fixed squares. 107 course notes are too long for their space.

**Build risk: high.** Text-heavy screens (Records, Settings, course notes, lessons) don't fit a grid of squares, and need their own answer before the idea holds everywhere.

## Checks

| | Today | A | B | C |
|---|---|---|---|---|
| Unit tests | 212 of 212 | 212 of 212 | 212 of 212 | 212 of 212 |
| Download, gzipped | 2.13 MB | 1.99 MB | 2.00 MB | 2.00 MB |
| Tap response, median / 95th percentile | 17.4–17.5 / 22 ms | 17.4–17.6 / 22–23 ms | 17.4–17.5 / 23–24 ms | 17.5–17.6 / 22 ms |
| Longest frame while a move animates | 17.5 ms | 17.6 ms | 17.6 ms | 17.5 ms |
| Positions of the board's top edge | 7 | 1 | 1 | 1 |
| Browser tests, before any are updated | not run here | 307 of 382 | 300 of 382 | 304 of 382 |
| Course notes that don't fit | 0 | 108 | 0 | 107 |

- Timings are from Chromium on Linux, held to two CPUs, two runs each: a proxy, not A16 or ProMotion. 120 Hz isn't tested.
- Contrast and 44 pt targets were measured on the ten captured screens at both text sizes. The faults found were fixed: A's shortest moves were 34 pt wide, and C's "Best" was 4.27:1.
- Most browser-test failures pin the old look on purpose: tile wording ("Continue vs Marco"), five mode colours, the painted scenes and the shape of a capture target. A wording mismatch stops a test early, so whatever follows it in that test is unchecked. The failures that touch taps, saves, contrast, large text, notes and complete flows were read one by one, and the real faults are fixed or listed here. The rest are sorted by name only.
- The checks that open a save from an older release, and the ones that make an older release refuse a newer save, all pass in A and B. C fails one, on wording.
- Offline: each direction was opened with the network off, started a game and got the computer's reply.
- Only 393×852 was designed. In A and C, Bea's panel fails its fit checks at smaller phone sizes, including Safari's own 390×664 window. All three fail them in landscape.
- Not tested: VoiceOver, a real iPhone, and updating a current save on the phone. Main's saves were opened in each prototype by the captures, with no format change.

## What was studied

- **Lichess Mobile.** Its [release post](https://lichess.org/@/Lichess/blog/mobile-app-official-release/wiwu6goO) puts ongoing games in a carousel on Home and aims for a plainer, more consistent look. A's row of boards comes from here. The page refused automated reading, so this rests on its search summary.
- **NYT Games.** Its redesign made one hub for every game and [cut five tabs to three](https://techcrunch.com/?p=2675705). That supports Home as the hub. This also rests on search summaries.
- **Good Sudoku.** [MacStories' review](https://www.macstories.net/reviews/game-day-good-sudoku/) credits "a focused and clear look" with the teaching built into the play screen. That supports putting feedback next to the moves, under the board.
- **Paper scoresheets**, for B: "the official record of a chess game and its results" ([Google Arts & Culture](https://artsandculture.google.com/story/rwWB25FEXNwL9w)).

PR #20 was read as a warning. It added effects (raised amber buttons, big cartoon busts, rounded type) over the same layout. These directions remove effects and change the layout.

## Recommendation

**Build A, and take C's opponents.**

- A fixes what gets in the way most: the board that moves, Home that feels like another app, and thumbnails too small to read. It does so without adding anything to look at during a game.
- A's weak points are personality and its last two art styles. C's opponents answer both, because they are drawn with the pieces' own line.
- The mix was tried in Computer, Story and a game. It works, but dark hair fades into the navy disc, so the disc needs to be lighter.

![A, A with C's opponents, and C](compare/mix-computer.jpg)

Four things to fix in A if it is chosen:

- Bring Course, Daily puzzle and New game back within reach without a swipe.
- Give course notes the room they need.
- Let the game screen follow the phone's text size.
- Make "See the board" grow with large text, which none of the three does.

Choose C instead if the app should be unmistakable and a busier play screen is an acceptable price. Choose B if most play is in daylight or the move list matters most.
