# Three redesign options for NeutroChess

Read [`REVIEW.md`](REVIEW.md) first. It diagnoses what makes the current app read as machine-made, and what PR #20 did and didn't fix.

Each option runs in the real app on its own prototype branch. Nothing has changed on `main`.

| Option | Branch | In one line |
|---|---|---|
| **A · Club Room** | `claude/redesign-option-a` | Evolves today's app into a proper chess club. Walnut and gilt signwriting, repainted portraits, a book face. Same navigation. |
| **B · Park Table** | `claude/redesign-option-b` | Chess outdoors in daylight. A granite table, park-sign green, Overpass. **The board comes first**, and Home is a sheet over it. |
| **C · Poster** | `claude/redesign-option-c` | The bold departure. A printed sports poster: ultramarine, paper and lemon, Archivo expanded, opponents as printed tiles. **Home is a feed of cards that each start their own game.** |

**How to view:**

- **Screens:**
  - `compare/NN-*.jpg` holds every key screen with the current design, A, B and C side by side. The iPhone SE is on top and the Pro Max below. `20`/`21` are at large text, SE only.
  - `compare/strip-*.jpg` shows each design's key screens in one row.
- **Recordings:** `shots/*/se-recording.mp4` shows starting a game and making three moves on the SE, in real WebKit, at the same pace for each design.
- **Assets:** `samples/*-assets.jpg`.
- **How they were made:**
  - Stills are the last frame of WebKit's own screencast at device scale 2. WebKit's screenshot API flattens the 3D board (see VERIFICATION.md).
  - The capture tools are `capture.mjs`, `compare.sh` and `samples.mjs`.

**At a glance (SE): current, then A, B, C**

![Current](compare/strip-current.jpg)
![A · Club Room](compare/strip-a.jpg)
![B · Park Table](compare/strip-b.jpg)
![C · Poster](compare/strip-c.jpg)

**Every screen, side by side:**

| | | |
|---|---|---|
| [01 Home, first launch](compare/01-home-first-launch.jpg) | [02 Home, game and puzzle in progress](compare/02-home-in-progress.jpg) | [03 Choosing an opponent](compare/03-choose-opponent.jpg) |
| [04 Story ladder](compare/04-story-ladder.jpg) | [05 Story moment](compare/05-story-moment.jpg) | [06 Boss game](compare/06-story-boss-game.jpg) |
| [07 Two players set-up](compare/07-two-players.jpg) | [08 Puzzles home](compare/08-puzzles-home.jpg) | [09 Puzzle in play](compare/09-puzzle-in-play.jpg) |
| [10 Game, 3D](compare/10-game-3d.jpg) | [11 Game, 2D](compare/11-game-2d.jpg) | [12 Check](compare/12-check.jpg) |
| [13 Checkmate](compare/13-checkmate.jpg) | [14 Result card](compare/14-result-card.jpg) | [15 Review, key moment](compare/15-review-key-moment.jpg) |
| [16 Game report](compare/16-game-report.jpg) | [17 Records](compare/17-records.jpg) | [18 Settings](compare/18-settings.jpg) |
| [19 Options sheet](compare/19-options-sheet.jpg) | [20 Large text: choosing an opponent](compare/20-large-text-opponent.jpg) | [21 Large text: game](compare/21-large-text-game.jpg) |

---

## A · Club Room (evolves the current identity)

![Game, result card, ladder: current beside A](compare/14-result-card.jpg)

**What it is.** The same warm room, finished like the club's own furniture:

- **Materials:** dark walnut panels, gilt signwriting for headings and levels, and one brass action per screen.
- **Type:** names and numbers set in a book face (Newsreader).
- **Portraits:** all ten are repainted. Each person gets their own head shape and expression, light from the upper left, and a glow in their own colour.
- **Ladder:** it becomes the club's honours board, with three rooms under gilt headings, rung names in capitals and the next rung on a brass plate.
- **Result card:** the result and Rematch now lead it.
- **Tall phones:** the space goes to the people (bigger portraits, a greeting line) and the board sits lower, nearer your thumb.

Navigation is §23's, unchanged.

**Navigation and tap counts.** These are the same as today, because nothing moves. On tall phones only, a "club ladder" line on Home names the next rung (2 taps to play it, the same as the Story button).

**Assets and how they're made.** See [`samples/a-assets.jpg`](samples/a-assets.jpg).

- **Portraits:**
  - SVG drawn in code (`src/portraits.js`, 18 KB). It has a face table per person (head shape, brows, eyes, mouth) and the hair and accessories from `opponents.js`.
  - **Illustration risk: medium.** They are clearly better than today's template faces and consistent at 36–160 px. They are still vector code, not an illustrator's hand.
  - To pass as studio work at the 160 px story size, budget an illustrator pass on the same construction: about 3–5 days for ten faces, delivered as SVG so nothing else changes.
- **Walnut panel:** ray-traced by the existing `tools/render-assets.mjs`, as a new part (8.7 KB WebP).
- **Board and pieces:** unchanged (§15).
- **Type:** Newsreader (OFL). Three static instances subset to the app's characters: 40 KB.

**Trade-offs and risks:**

| | |
|---|---|
| Readability | No change to the board or pieces. Text contrast is 7.6:1 or better (gilt on walnut 8.4, dim text 7.6) |
| Accessibility | Same structure and labels as today. Large text reflows as now (`compare/20`). No new motion |
| Performance | Walnut is a background image on about ten kinds of panel. It is decoded once, with no animation. It's the only option that adds image paint on scroll (Home, sheets); expected fine on SE-class phones, not measured on a device |
| Size | **≈ +58 KB** over the wire (fonts and panel +49 KB, text +9 KB gzipped) |
| §11 | Nothing gets harder: same screens, same status bar, same safe-area handling |
| Biggest risk | It's still dark-and-gold. Players who find today's app "machine-made" may see this as the same app done better rather than a new one. The diagnosis says the base palette was part of why PR #20 didn't land |
| Effort | Lowest: about 5–8 developer days, plus the optional illustrator pass |

**What building it touches:**

- `styles.css` (fold `option.css` in and retire the lacquer tokens), `index.html` (greeting line, ladder line) and `app.js` (`renderPlate`, `renderHome`).
- Portraits move out of `opponents.js`.
- `board3d.js` and `look.js` (camera anchor), and `render-assets.mjs` (the panel part).
- DECISIONS §23/§24 notes and the review stills.
- e2e selectors are unchanged.

[Recording (SE)](shots/a/se-recording.mp4)

---

## B · Park Table (a different place, and board-first navigation)

![Home over the board, and the game: current beside B](compare/02-home-in-progress.jpg)

**What it is.** Chess outdoors, in daylight: a granite park table under a tree, with dappled shade on the table around the board. The app's headings and buttons use the park's own signage language: deep green signs with a white inner rule, set in Overpass, a face drawn from road and wayfinding signs. Sun yellow means "selected" or "your move".

- **Ladder:** a trail map, with numbered waymarkers on a dashed path.
- **Story moment:** a notice on the board.
- **The board:** re-rendered as an inlaid granite table, with matte painted pieces under a harder, sunlit key light.
- **Portraits:** Option A's repainted portraits on a daylight ground, so A and B share one character asset.

**Navigation: the board comes first.**

- Home is a sheet over the board, not a separate screen. In a game, the first key is **Play**, which raises Home over the game. Options moves to the end of the bar.
- With a game in progress, the strip of board above the sheet is visible. Tapping it, or the "Your game" card, goes back.
- With nothing in progress, Home takes the full screen.

| Path (from launch / from inside a game) | Current | B |
|---|---|---|
| Resume | 1 / — | 1 / — |
| Rematch (result card) | 1 | 1 |
| New game against a chosen opponent | 2 / 5 | 2 / **4** |
| Next Story game | 2 / 4 | 2 / **3** |
| Two-player game | 2 / 5 | 2 / **4** |
| Today's puzzle | 2 / 4 | 2 / **3** |
| Settings | 1 / 1 | 1 / 1 |
| Records | 1 / 2 | 1 / 2 |

**Assets and how they're made.** See [`samples/b-assets.jpg`](samples/b-assets.jpg).

- **Board and pieces:**
  - Re-rendered with the existing ray tracer. The only changes are the material and light constants in `render-assets.mjs` and `look.js`, so every sprite, shadow and silhouette comes out of the same tool as today.
  - The granite board is 75 KB, against 86 KB today.
- **Leaf shade:** `tools/make-leaf-shade.py` (PIL, deterministic), 28 KB.
- **Portraits:** shared with A, with the same medium illustration risk and the same optional illustrator pass.
- **Type:** Overpass (OFL), one variable font, 21 KB.

**Trade-offs and risks:**

| | |
|---|---|
| Readability | The board is light grey and green granite. Dark squares are kept at today's contrast against black pieces (2D, against a near-black piece: about 4.4:1, today 4.3:1). Black pieces were darkened so they stay black in "sunlight". The granite mottling is kept faint so pieces stay easy to tell apart |
| Accessibility | Text contrast is 5.4:1 or better (green on granite 6.1, white on green 8.1). The peek strip is hidden from VoiceOver, which uses the resume card instead. Large text works (`compare/20`). No new motion |
| Performance | One static background image; no animation |
| Size | **≈ +32 KB** over the wire (font and leaf shade +24 KB net, because the board is smaller; text +8 KB gzipped) |
| **§11, harder** | **The status bar.** The app uses `black-translucent`, so iOS draws the clock and battery in **white** over the page. On B's light granite they would be unreadable. Building B needs either a dark strip behind the status bar (simple) or the `default` style, which changes the viewport iOS reports and reopens §11's measured-height fix. **The prototype doesn't solve this**, and it can't be seen in Linux WebKit |
| §11, also | Home as a sheet adds a layer to the screen stack (`openHome`/`closeHome`, inert, focus), and the sheet's top edge must respect the iOS 26 viewport. Both are workable with the existing `--app-h` and safe-area variables |
| Biggest risk | It's the only light theme, and a bright screen in the evening is a real cost. The softest identity of the three: the green-and-yellow signage is distinctive in the game screen and the ladder, quieter on Records and Settings |
| Effort | About 8–12 developer days. The nav change and the status bar are most of the risk |

**What building it touches:**

- Everything A touches.
- The action bar becomes six keys in every mode, with puzzles and Story keeping their own key sets.
- `openHome`/`closeHome`, focus and inert handling.
- The status-bar meta and theme colour.
- `render-assets.mjs` and `look.js` (all sprites re-rendered), and the new shade asset.
- §23 tap-count notes; e2e tests that open Home through Options.

[Recording (SE)](shots/b/se-recording.mp4)

---

## C · Poster (the bold departure)

![Home, the ladder, a story moment, the result: current beside C](compare/05-story-moment.jpg)

**What it is.** A printed sports poster, not a room:

- **Surfaces:** one flat ultramarine field with paper cards on it. There are no gradients, glows or bevels anywhere.
- **Type:** names, titles and numbers in Archivo expanded black. The ladder's rung numbers, the puzzle rating and "YOU WON" are the posters.
- **Colour:** lemon for the one thing that starts something, tomato only for danger.
- **Opponents:** printed **tiles** rather than faces. Each has two letters, a rating and a small mark for how they play (Pip's loose pawn, Aiko's fork, Neutro's grid). The colour is their ladder room: front room lemon, long tables tomato, back room ink.
- **Story moments:** the whole screen takes the room's colour.
- **The board:** re-rendered in paper and cornflower with an ink frame. The pieces are paper and ink-navy satin enamel with a lemon bead.

**Navigation: a feed of ready-to-start cards.**

- Home drops the tabs. It's a scroll of cards: what's in progress, *Play the computer*, *The ladder*, *Two players*, *Puzzles*.
- Each card has its own start button, which names what it starts and stays pinned to the bottom of the screen while its card is in view.
- The ladder card shows the next rung's number big and plays it directly. "See all ten rungs" opens the full ladder.

| Path (from launch / from inside a game) | Current | C |
|---|---|---|
| Resume | 1 / — | 1 / — |
| Rematch (result card) | 1 | 1 |
| New game against a chosen opponent | 2 / 5 | 2 / 5 |
| Next Story game | 2 / 4 | **1** / **3** (after a scroll on SE) |
| Two-player game | 2 / 5 | **1** / **4** (after a scroll) |
| Today's puzzle | 2 / 4 | **1** / **3** (after a scroll) |
| Settings | 1 / 1 | 1 / 1 |
| Records | 1 / 2 | 1 / 2 |
| The full ladder | 1 | 1 (after a scroll) |

**Assets and how they're made.** See [`samples/c-assets.jpg`](samples/c-assets.jpg).

- **Opponent tiles:** SVG and type (`src/tiles.js`, 2 KB). **No illustration risk:** they are the same at 32 px and 200 px, and a new character is a line of data.
- **Board and pieces:** re-rendered with the existing ray tracer (material constants only). The flat colours compress small: the board is 22 KB, against 86 KB today.
- **Type:** Archivo (OFL). Expanded black for display (22 KB) and a text weight range (16 KB).

**Trade-offs and risks:**

| | |
|---|---|
| Readability | The board's dark squares are cornflower, not ultramarine, so black pieces keep contrast (2D, against a near-black piece: about 5.1:1, today 4.3:1). In 3D the black enamel reads slate-navy rather than black: still clearly different from white, but it should be tuned darker when built |
| Accessibility | Text contrast is 5.3:1 or better (paper on blue 8.3, ink on lemon 13.4). Lemon on paper is only 1.3:1, so lemon is only ever a full-width band with ink text, never a thin outline. Each card has a heading and a start button that names its game. Large text works, with the pinned buttons staying in reach (`compare/20`). No new motion |
| Performance | Flat colour only: the cheapest of the three to paint |
| Size | **≈ −27 KB** over the wire. It's *smaller* than today: fonts +38 KB, text +6 KB gzipped, but the flat board and pieces save about 64 KB |
| §11 | The status bar stays light-on-blue, so it's fine. The pinned buttons use `position: sticky` inside the scroll area, so they never sit under the home indicator. No new screens |
| **Biggest risk** | **The characters lose their faces.** The ten people become tiles, greetings and colours. On the story cards that works (see `05`) and it removes the illustration problem for good. But if the faces are part of why people like NeutroChess, this is the option that gives them up. It is also loud: ultramarine everywhere is a strong taste, and a minority will dislike it |
| Also | On the SE, Home is now a scroll. *Two players* and *Puzzles* are below the fold, one swipe away rather than one tab away |
| Effort | About 8–12 developer days. Home's structure and its e2e tests are rewritten; the rest is styling and re-rendering |

**What building it touches:**

- `index.html` and `app.js` Home: cards, per-card buttons and labels, the ladder card, and the two-player colour control. The tabs and the single start button go.
- Tiles replace avatars everywhere (`opponents.js` callers).
- `styles.css`, plus `render-assets.mjs` and `look.js` (all sprites re-rendered).
- DECISIONS §23 (Home) is revisited; e2e Home tests are rewritten.

[Recording (SE)](shots/c/se-recording.mp4)

---

## Feature map: where everything is

Nothing is removed in any option. Only the places in **bold** move.

| Feature | Current (§23/§24) | A | B | C |
|---|---|---|---|---|
| Resume a game, Story game or puzzle | Home's resume cards | same | same, plus the board above the Home sheet | same |
| Choose opponent, colour, move feedback | Computer tab | same | same | **Play the computer card** |
| Story ladder and next rung | Story button in Home's header | same, plus a ladder line on tall phones | same | **Ladder card** (plays the next rung) and "See all ten rungs" |
| Story moments, boss game | over the ladder and the game | same | same | same |
| Two players: names, turning board, colour, head-to-head | Two players tab | same | same | **Two players card** (with its own colour control) |
| Puzzles: rating and stats, puzzle of the day, theme, difficulty, how the rating changes | Puzzles tab | same | same | **Puzzles card** |
| Records, Settings | Home's header; Options in a game | same | same | same |
| Home from a game | Options, then Home | same | **Play key** (one tap); also in Options | same as current |
| Options: Home, Records, flip, share PGN, game report, settings | Options key, first in the bar | same | **Options key, last in the bar** | same |
| Resign, Plan, Hint, Undo, moves, key moments, review | game screen | same | same | same |
| Result: Review, Rematch, Share PGN, New opponent | result card | same, with Rematch leading | same | same |

## What I could and couldn't verify

- **Verified:**
  - Every screen above, in real WebKit (Playwright's WebKit 26.6 on Linux) at 375×667 and 430×932, with faked safe areas (`?debugsafe`), plus the 28 px large-text root.
  - The recordings.
  - Each option's tap paths, worked through the prototype.
  - Contrast ratios, computed from the palettes.
  - Download sizes, from the built `dist/`.
  - Offline: `tools/build.mjs` precaches everything in `dist/`, so the new fonts and textures are covered. Checked by reading the code; I didn't run an offline test.
- **Not verified:**
  - Nothing was run on a real iPhone. That includes B's status bar, frame rate on an SE-class phone, VoiceOver, and the iOS 26 standalone viewport.
  - On Linux the current design's system serif renders as a fallback (see REVIEW.md).
- **Prototype shortcuts:**
  - B and C repaint the default board in place, so their Settings swatch still says "Sage", while Walnut and Slate keep today's look.
  - e2e tests weren't updated, so CI may fail on the prototype branches.
  - C keeps the old tabs and start button in the DOM, hidden.
  - These are prototypes, not merge candidates.

## Recommendation

**I recommend C · Poster, provided you're willing to give up the character faces. If the faces are non-negotiable, choose A.**

- **Why C:**
  - The diagnosis is that the app has no point of view. C has the strongest one, and it would be hard to mistake for anything else.
  - It is also the safest to produce: no illustration to commission, the smallest download of the three (smaller than today), and the cheapest to paint.
  - It makes Story and the other modes one tap from launch.
- **Why not B:** B is a good idea held back by two real costs. It's light-only (the status bar problem and evening use), and it's the softest of the three.
- **Why A, if faces matter:** A is the lowest-risk way to fix every specific fault in the diagnosis while keeping the faces, the dark room and §23's navigation. Its weakness is that it may read as the same app, polished. Commission the illustrator pass on the portraits if you take it.

The choice is yours. Whichever you pick, building it is a separate task.
