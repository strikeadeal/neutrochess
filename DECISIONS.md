# Decision log

Short entries: what was decided, what else was considered, why. Written before the code and updated as measurements came in.

## 1. Stack: plain ES modules, no framework, no runtime dependencies

- **Chosen:** hand-written HTML/CSS/JS modules in `src/`. A small dependency-free Node script (`tools/build.mjs`) copies `src/` to `dist/` and stamps a content hash into the service worker. GitHub Actions runs the tests, builds and deploys to Pages.
- **Considered:** React/Svelte + Vite. A chess UI is one screen of 64 squares and a few sheets. A framework would add download, start-up parse time on old iPhones and a dependency upgrade treadmill, and wouldn't remove any hard problems.
- **Why a build step at all:** the service worker must change whenever any file changes, or installed copies never update. Doing that by hand is the classic way to ship a PWA that never updates. The build hashes every file, so a push to `main` always produces a new version.
- **Minimum platform:** iOS 16 Safari (module workers need 15, `dvh` needs 15.4). Older versions aren't tested.

## 2. Engine: written for this app (MIT), sharing one rules core with the UI

- **Chosen:** a compact alpha-beta engine in JS (`src/engine.js`) on top of the same move generator the UI uses (`src/chess.js`). The search uses iterative deepening, PVS, a transposition table, null-move pruning, late-move reductions, killer and history ordering, check extensions and quiescence. Evaluation is tapered material and piece-square tables written for this project, plus pawn structure, the bishop pair, rook files, king shelter and endgame king-mop-up.
- **Considered: Stockfish (WASM).** It's far stronger, but:
  - it's GPL-3.0, so the whole repo would have to be GPL;
  - the NNUE builds are 7–40 MB to download and cache on a phone;
  - its weakening (`Skill Level`, `UCI_Elo` ≥ 1320) doesn't reach true beginner play and blunders in unnatural ways.
- **Also considered:** other JS engines (e.g. Lozza, GPL-3; Sunfish ports, GPL-3). Same licence issue, and none shares a perft-tested core with the UI.
- **Trade-off accepted:** the top level is a club-strength engine, not a superhuman one. For the audience of a casual phone app, "real challenge" means it beats almost all club players, and section 4 measures that.
- **Size:** engine plus rules is tens of KB, cached offline with everything else.
- **Responsiveness:** search always runs in a dedicated Web Worker. The main thread only generates legal moves for one position at a time (microseconds). If a search must stop (undo, new game), the worker is terminated and a new one started. That's instant, and it avoids needing `SharedArrayBuffer`, which GitHub Pages can't enable because it can't send COOP/COEP headers.

## 3. Rules implementation

- **Board:** 0x88 mailbox in typed arrays, with incremental make/unmake, Zobrist hashing (two 32-bit halves) and pseudo-legal generation filtered by a king-attack test.
- **One implementation** serves rules, UI legality, SAN, FEN, PGN and the engine. It's verified by perft on the standard positions (start, Kiwipete, CPW positions 3–6), plus targeted tests for castling through or out of check, en passant (including the discovered-check pin), all four promotions, mate, stalemate, threefold, fifty-move and insufficient material.
- **Draw rules are applied automatically:** threefold repetition, fifty moves, stalemate, and insufficient material (K v K, K+minor v K, bishops all on one square colour). Over the board, threefold and fifty-move are *claims* under FIDE rules. Applying them automatically is what players expect from an app, and it guarantees every game against the computer ends.

## 4. Computer opponents and levels

- **Eight opponents**, each an original character drawn in SVG for this app, from a beginner who hangs pieces to the full-strength house engine.
- **Weakening model:** the root moves are scored, then one is picked with a softmax over the scores at a per-level "temperature" (in centipawns). On top of that:
  - the pick is limited to the level's **top-K** moves, so middle levels play plausible second-best moves rather than random ones;
  - the lower levels have a shallow depth limit;
  - they also have a per-move chance of "tunnel vision": choosing from a 1-ply, no-quiescence view, so they don't see the recapture.
  
  This produces human-looking mistakes (plausible moves that drop material) rather than random ones. A first version without top-K made each level beat the one below ~98% of the time: monotonic, but far too steep to climb. Top-K and retuning brought the steps down to 70–90%. See section 12.
- **Strength is set by node budget, not wall-clock time,** so a level plays the same on an iPhone 8 and a 16 Pro. A hard time cap protects old phones. Low levels get a short artificial "thinking" pause so replies don't feel robotic.
- **Calibration:** see section 12 (filled in from measured results).

## 5. Move input

- **Tap-to-select / tap-to-move and drag-and-drop both work.** A dragged piece is lifted above the finger so it isn't hidden. Every move can be made by taps alone, which VoiceOver also needs.
- **Castling:** move the king two squares, or onto its own rook (tap or drag), as most chess apps accept. The first release only took the two-square form, and on an iPhone that read as "can't castle": tapping the rook just selected the rook.
- **Shown:**
  - legal-move dots and capture rings (can be turned off);
  - last-move and selected-square highlights;
  - a red glow on a king in check;
  - a promotion picker over the promotion square, offering all four pieces.
- **Board orientation:** the player's colour is at the bottom, with Flip in Options.
- **No premoves.** Games against the computer are untimed and the computer replies within about a second. Premoves would add a second input state machine for no real benefit.

## 6. Help features

- **Hint:** the engine's best move for you, shown as an arrow plus highlighted squares. It's searched at full strength regardless of the opponent, in the worker.
- **Undo:** takes back your last move and the computer's reply. It also works while the computer is thinking (the search is cancelled) and after the game ends (the result is removed from your record).
- **Both are unlimited,** because this is a casual game against a computer. The game-over card and the PGN record how many of each you used. Limiting them punishes learners and protects nothing.
- **Resign:** asks for confirmation first.

## 7. Modes and depth: what's in and what's left out

- **In:**
  - play either colour (or random) against eight opponents;
  - a scrollable move list, where tapping any move reviews that position;
  - PGN copy and share;
  - a win/draw/loss record per opponent;
  - three board themes;
  - sound;
  - resume-anything persistence.
- **Out (deliberately):** pass-and-play, time controls, puzzles, FEN/PGN import, full engine analysis/review, online play, premoves. Each is a good feature, but each needs its own polish and test surface. See README "Next".

## 8. Visual design

- **Layout:** the reference layout (opponent above an edge-to-edge board, four labelled actions below), using the empty band better. The opponent card carries:
  - name, level and rating;
  - a speech bubble with personality lines;
  - captured pieces and material balance;
  - a "thinking" indicator.
  
  A move strip sits directly above the board, and your own strip (captures, status) directly below it. Spare height on tall phones goes to even spacing, not dead space.
- **Own palette:** a warm charcoal background (not pure black), a sage-and-parchment board (a generic two-tone, deliberately not the reference's exact colours), and an amber accent for highlights. Walnut and Slate themes are in Options.
- **Pieces are original,** drawn for this app as SVG. They're solid with a dark outline and a soft built-in base shadow (no CSS filters), and rendered as cached background images.
- **Typography:** the system font (SF Pro on iPhone). It needs no download or licence and matches the platform.
- **Coordinates** sit inside the edge squares, like the reference.
- **Icons:** the app icon and UI icons are drawn for this app as inline SVG.

## 9. Sound and haptics

- **Sound** is synthesised at runtime with Web Audio: a short filtered noise "tock" for moves, a brighter one for captures, a two-note chime for check and the end of the game. There are no audio files, so no licences or download, and it's unlocked on the first tap as iOS requires.
- **Haptics:** iOS Safari doesn't implement the Vibration API, and the workarounds (toggling hidden switch inputs) are undocumented hacks that could break in any iOS update. There are no haptics.

## 10. Accessibility

- **The board is 64 real `<button>`s,** each labelled with its square and contents ("e4, white knight"). VoiceOver users move with double-taps (select, then destination). Every move, and the computer's reply, is announced in spoken form through a polite live region ("Computer played knight takes e5, check").
- **Reduced motion** (`prefers-reduced-motion`) removes piece slides and sheet transitions.
- **Size and contrast:** every control is at least 44×44 pt, and text contrast meets WCAG AA on the dark background.

## 11. Lessons from earlier iPhone PWAs, and how each is handled

1. **Standalone viewport dead band.**
   - The root is `position: fixed; inset: 0` with the background on `html` too, so any band iOS leaves would be the same colour as the app.
   - In standalone mode the app measures `screen.height`/`screen.width`. If iOS reports `innerHeight` short of the screen (the translucent-status-bar bug), the root height is set from the screen measurement.
   - **Found on a real iPhone (iOS 26, 393×852):** the app frame was the right height, but nothing below ~793 pt was painted, so the bottom 59 pt (the action labels, the bottom of Play) were cut off. In that state iOS only paints what the *document* covers, and `html`/`body` at `height: 100%` resolve to the short viewport. They now take the same measured height as the app frame (`--app-h`). Others reporting the bug fixed it the same way, with `min-height: min(100lvh, calc(100% + env(safe-area-inset-top)))`. An e2e test emulates the short-viewport state and fails if the document doesn't cover the app frame. It can't reproduce iOS's clipping itself.
   - Safe areas come from `env(safe-area-inset-*)` with `viewport-fit=cover`: the top bar sits below the notch or Dynamic Island, and the action bar sits above the home indicator.
   - A debug parameter (`?debugsafe=59,34`) fakes insets so the layout can be screenshot-tested at Pro Max/SE sizes off-device.
2. **Buttons dead after a screen change.**
   - Nothing heavy runs on the main thread: no search, start-up work is small, and the worker is created after first paint.
   - Screens and sheets are always in the DOM and switched with classes. A closing sheet drops `pointer-events` the moment it starts to close, so an invisible overlay can never swallow taps during a fade.
   - Launch order is deliberate. First paint comes first; 250 ms later the engine worker and any pending computer move start; the service worker registers 2.5 s after launch. Measured in real WebKit on one starved core, the offline install cost ~0.8 s of *main-thread* time, because WebKit routes worker loads through the page's main thread. It now never overlaps the first taps.
   - The test suite found two "dead button" bugs, both now fixed:
     - On first install, `clients.claim()` fired `controllerchange` and the app reloaded itself while the user was tapping.
     - The move list read layout (`scrollLeft = scrollWidth`) inside tap handlers, costing ~75 ms on a throttled CPU. It now runs in the next frame.
   - `touch-action: manipulation` removes the tap delay.
   - An end-to-end test taps each button immediately after every screen change and during engine search, and fails if the handler runs late or the tap lands on the wrong element.
3. **Smooth animation on older iPhones.**
   - Pieces are separate layers moved only with `transform`, and highlights are small elements, so nothing large repaints per frame.
   - There are no CSS filters on moving elements (shadows are baked into the artwork) and no `requestAnimationFrame` loop. Motion is CSS transitions that end on their own.
4. **Saved data survives updates and tabs.**
   - Keys are versioned (`neutrochess:v1:*`), and every save carries `schema`, a revision counter and a tab id.
   - A tab running older code that sees a newer schema refuses to write and asks to reload.
   - A tab that sees another tab saved a newer revision adopts that state instead of overwriting it. Records are a map keyed by game id and are merged, never replaced.
   - Safari tabs and the installed app have separate storage on iOS. That's documented, and PGN export lets a game cross between them.
5. **Interruptions.**
   - The game is saved synchronously after every move, so it survives being killed at any instant. An engine reply is only applied if it matches the exact position it was asked about.
   - On return from the background (`visibilitychange`/`pageshow`), the app re-reads storage and re-issues the computer's search if one was lost.
   - A watchdog restarts a search that hasn't answered within its time cap plus a margin.

**A known limit: audio start-up.** iOS only allows Web Audio to start inside a tap, so the first tap of a session calls `AudioContext.resume()`.

- **On WebKitGTK** (Linux), that call stalls the main thread for ~0.5 s while GStreamer starts, with or without a sound server.
- **On iOS** it goes to CoreAudio, which I couldn't measure.
- **Not deferred:** moving the call to a timer risks a silent app on iOS.
- **Turning Sound off** skips audio entirely.
- **It's the first item** in the on-device checks (VERIFICATION.md).

## 12. Calibration (measured)

**Method.** Calibration used `tools/calibrate.mjs`, the same engine code that ships, run in Node. Because strength comes from node budgets, these results carry over to the phone; only the thinking time differs. Two independent measurements were used:

1. **Ladder:** each level against the one below, over 16–20 games from 8–12 varied openings with colours alternated. A drawn-out bot-vs-bot game where one side is a rook or more up is scored as a win for that side, so weak levels that can't checkmate don't hide the gap. Humans still have to mate them.
2. **Anchors:** the top levels against Stockfish 16's strength-limited mode (`UCI_LimitStrength` / `UCI_Elo`) at 1 s per move. Stockfish documents that scale as calibrated to engine-rating lists. That's a usable anchor, but it isn't a FIDE or chess.com rating.

**Ladder, final settings:**

| Pair | Score | ≈ Elo gap |
|---|---|---|
| L2 v L1 | 95% (+18 =2) | +510 |
| L3 v L2 | 98% (+19 =1) | +640 |
| L4 v L3 | 90% (+18 −2) | +380 |
| L5 v L4 | 94% (+15 −1) | +470 |
| L6 v L5 | 88% (+14 −2) | +340 |
| L7 v L6 | 78% (+12 =1 −3) | +220 |

The bottom two rows were re-run after level 1–2 gained exact mate detection. They're the noisiest numbers here. After a small retune, L3 v L2 swung from 63% to 98%, so weak-versus-weak bot games are both very decisive and very noisy, and they overstate the gaps a human feels.

For the beginner levels, the better yardstick is tactical awareness, measured over many trials in fixed positions:

| Level | Plays a mate-in-one | Takes a free queen |
|---|---|---|
| L1 | 36% | 47% |
| L2 | 64% | 82% |
| L3 | 77% | 100% |
| L4 | 90% | 100% |

**Anchors:**

| Level | Opponent | Result | Reading |
|---|---|---|---|
| L8 Neutro | Stockfish `UCI_Elo` 2400 | 75% (6–2) | ≈ 2590 on that scale |
| L7 Dr. Ofori | Stockfish 2000 | 50% (4–4) | ≈ 2000 |
| L6 Aiko | Stockfish 1600 | 30% (6–14, two runs) | ≈ 1450 |
| L5 Tomasz | Stockfish 1320 | 10% (1–9) | ≈ 940. The ladder from L6 says ≈ 1100 |

**Labels shown in the app:** 200 / 400 / 600 / 800 / 1100 / 1500 / 2000 / 2400.

- **Levels 5–8** follow the anchors. Neutro is labelled conservatively; Tomasz splits the anchor and the ladder.
- **Levels 1–4 are below Stockfish's floor (1320),** so their labels are spaced evenly below Tomasz to match the tactical-awareness ramp. They're the least reliable numbers here.

**What I'm confident of:**

- **Every level is clearly stronger than the one below,** with a 78–98% score in direct matches.
- **Level 1 is beatable by a beginner.** It picks almost freely among plausible moves at depth 1, and 40% of its moves come from "tunnel vision", which ignores recaptures. It hangs material routinely, takes a free queen only about half the time, and finds a mate-in-one about a third of the time.
- **Level 8 is a real challenge:** it beat Stockfish's 2400 setting 6–2.

**What I'm not confident of:**

- **Exact human ratings,** especially at levels 1–4.
- **Whether the step into the strong levels is too steep for players.** By the anchors, L6→L7 is ~550 points, though they score 78% head to head. The first knobs to tune are each level's `temp`/`blunder`/`nodes` in `src/engine.js`; each level is a single line there.

**Think time.**

- **Levels 1–6** finish their search in under ~0.2 s. A short "thinking" pause of 0.5–0.7 s is added so replies don't feel robotic.
- **Level 7** searches 200k nodes. That takes ~0.5 s here; it should be about the same on a recent iPhone.
- **Level 8** searches 1.2M nodes, which takes ~2.5–3 s here. It's capped at 6 s, so older phones play slightly weaker rather than stalling.

## 13. Updates and offline

- **Offline:** the service worker precaches every file under a hash-named cache. Requests bypass the HTTP cache (`cache: 'reload'`), because GitHub Pages' 10-minute `max-age` could otherwise stitch two versions together.
- **Update checks** run at launch and on every return to the foreground, because iOS resumes rather than relaunches installed apps.
- **Applying an update:**
  - A waiting update is applied only between games: when the opponent list is open, or when a new game starts (including Rematch).
  - Mid-game it waits, and Options shows "Update ready" for players who want it now.
  - Because the game is saved every move, even that forced reload resumes in the same position.
- **Reloads:** the page reloads on `controllerchange` only when replacing a version it was already running, never on first install.
- **Precache:** only what the offline app needs. Manifest-only icons are left out, which keeps the install light.

## 14. Licence

- **Everything in the repo is original to this project and released under MIT:** code, engine, piece art, avatars, icons and synthesised sounds.
- **Nothing third-party is bundled or served.**
- **Development-only tools aren't distributed:**
  - Playwright (Apache-2.0) is installed from npm for tests.
  - Stockfish (GPL-3.0) and WebKitGTK (LGPL) were installed locally only to calibrate levels and run real-WebKit checks.
