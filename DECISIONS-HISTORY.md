# Decision log

Short entries: what was decided, what else was considered, why. Written before the code and updated as measurements came in.

## 1. Stack: plain ES modules, no framework, no runtime dependencies

- **Chosen:** hand-written HTML/CSS/JS modules in `src/`. A small dependency-free Node script (`tools/build.mjs`) copies `src/` to `dist/` and stamps a content hash into the service worker. GitHub Actions runs the tests, builds and deploys to Pages.
- **Considered:** React/Svelte + Vite. A chess UI is one screen of 64 squares and a few sheets. A framework would add download, start-up parse time on old iPhones and a dependency upgrade treadmill, and wouldn't remove any hard problems.
- **Why a build step at all:** the service worker must change whenever any file changes, or installed copies never update. Doing that by hand is the classic way to ship a PWA that never updates. The build hashes every file, so a push to `main` always produces a new version.
- **Minimum platform:** iOS 16 Safari (module workers need 15, `dvh` needs 15.4). Older versions aren't tested.

## 2. Engine: written for this app (MIT), sharing one rules core with the UI

*Superseded by §33: Stockfish is now the engine. Kept as the record of why it wasn't at first.*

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
- *Since §33 the same model runs on Stockfish's scores (its best `top` moves by MultiPV), and each level was retuned to its old strength. Tunnel vision still uses this engine's material and piece-square tables.*

## 5. Move input

- **Tap-to-select / tap-to-move and drag-and-drop both work.** A dragged piece is lifted above the finger so it isn't hidden. Every move can be made by taps alone, which VoiceOver also needs.
- **Castling:** move the king two squares, or onto its own rook (tap or drag), as most chess apps accept. The first release only took the two-square form, and on an iPhone that read as "can't castle": tapping the rook just selected the rook.
- **Shown:**
  - legal-move dots and capture rings (can be turned off);
  - last-move and selected-square highlights;
  - a red glow on a king in check;
  - a promotion picker over the promotion square, offering all four pieces.
- **Board orientation:** the player's colour is at the bottom, with Flip in Options. The player panels follow a flip (B5, fixed with §21). In two-player games the board turns to whoever is to move (§21).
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
- **Out (deliberately):** pass-and-play *(added later: §21)*, time controls, puzzles, FEN/PGN import, full engine analysis/review, online play, premoves. Each is a good feature, but each needs its own polish and test surface. See README "Next".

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

- **Sound** (revised December 2026; it was synthesised, and didn't sound like a chess app): recorded wooden pieces, Lichess's **standard** sound set, copied unchanged from lichess-org/lila `public/sound/standard` into `src/sounds/` (MP3, 16 KB in all) and precached by the service worker like every other file.
  - **What the set actually has:** real recordings of `Move`, `Capture`, `GenericNotify`, `Error` and `LowTime` (plus site sounds). `Check` and `Checkmate` are links to `Silence.mp3`, and `Victory`, `Defeat` and `Draw` are all links to `GenericNotify`. There's no castling, promotion or "opponent's move" sound.
  - **One sound per move,** chosen from the move's SAN (the rules core writes `=`, `+`/`#`, `O-O`, `x`), highest first: promotion, check (mate included), castling, capture, a move (`moveKind` in `sound.js`, unit-tested). Your moves and the computer's use the same sound; the set has one.
  - **The three it lacks are played from the move recording** rather than taken from another set (none of Lichess's other sets is wood): castling is two knocks 90 ms apart (king, then rook), check a single knock played 1.3× faster (sharper, higher), promotion a knock then a lighter, higher tap 120 ms later. All in one table (`VOICE`).
  - **Game start, and every game end** (win, loss, draw, resignation) play `GenericNotify`, as on Lichess; a game that ends with a move plays the move's sound first, then the notify 0.3 s later. An illegal drop (a piece let go on a square it can't reach) plays `Error`; dropping it back on its own square or off the board is silent. Puzzles: your move plays its move sound as it lands; a miss adds `Error`, solving adds the notify. Picking a piece up, menus and the toppling king make no sound. No clocks, so no low-time warning; no premoves.
  - **Playback:** Web Audio. All four files are decoded at load, in an `OfflineAudioContext` (which never starts the audio hardware), and each play is a new `AudioBufferSourceNode`, so quick moves overlap instead of cutting each other off (past four at once, the oldest stops). The recordings open with ~60 ms of silence, so playback starts at the first sound. Each is scaled to the same loudest-20 ms level, the notify and error 3 dB under (they last longer than a knock). The real `AudioContext` is created and resumed inside a tap, as before (§11).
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

**A known limit: audio start-up.** iOS only allows Web Audio to start inside a tap, so taps call `AudioContext.resume()` until audio is running. They listen for `touchend` and `click` (iOS doesn't count `pointerdown`, which the first version used) and run again whenever iOS has suspended audio; returning from the background also resumes it. A sound due before the first tap of a session (the computer's move on relaunch) is skipped, not queued to play late.

- **On WebKitGTK** (Linux), that call stalls the main thread for ~0.5 s while GStreamer starts, with or without a sound server.
- **On iOS** it goes to CoreAudio, which I couldn't measure.
- **Not deferred:** moving the call to a timer risks a silent app on iOS.
- **Turning Sound off** skips audio entirely.
- **It's the first item** in the on-device checks (VERIFICATION.md).

## 12. Calibration (measured)

*The level settings below are the house engine's. §33 retuned every level on Stockfish to score 30–70% against its old self, so these strengths, anchors and labels still stand; the settings and the ladder for the new engine are in §33.*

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

- **Everything in the repo is original to this project and released under MIT:** code, piece art, avatars and icons. *Since §33, not the engine: Stockfish (`src/stockfish/`) is GPL-3.0, bundled for private play. A public release must meet the GPL for it (keep its notices, offer its source) or replace it. README has the details.*
- **Nothing third-party is bundled or served,** except the opening book and the puzzles (both CC0, §19 and §22) and the sounds (`src/sounds/`, §9): Lichess's standard set, which lila's `COPYING.md` lists as "non-free" with no licence stated. Fine for this private app; replace them before any public or commercial release.
- **Development-only tools aren't distributed:**
  - Playwright (Apache-2.0) is installed from npm for tests.
  - Stockfish (GPL-3.0) and WebKitGTK (LGPL) were installed locally only to calibrate levels and run real-WebKit checks.

## 15. The 3D redesign

Written before the bulk of the work and updated with measurements at the end. Tunables are all in `src/look.js`.

### Diagnosis (from the shipped build, in WebKit, at three phone sizes: `review/before/`)

- **No space, no light.** The board was a flat grid of fills, edge to edge, with no frame, thickness, material, light source or anything it sat on.
- **Pieces were icons.** Outlined SVG silhouettes with a baked smudge of shadow: they read as type, not objects.
- **Every state was a flat fill.** Selected, last move, legal moves, captures and the hint arrow were tints and dots.
- **Nothing was staged.** Moves slid flat in 170 ms, captured pieces vanished, and check, mate and game start had no moment.
- **The chrome was a web page** around the board: cards, a strip, a tab bar.
- **Measured baseline** (WebKit, `review/before/measure-webkit.json`): SE squares 46.9 px; simulated finger-tap success 97.0% on the far rank and 95.8% on the worst square; frames a steady 16 ms during moves.

### Direction

- **A real board on a table, seen from the player's chair.** A framed, inlaid board with thickness and a lit front edge, resting on a dark warm table with a soft shadow, viewed from 60° above the table through a long lens. It's a studio still-life rather than a game-engine flythrough.
- **A turned piece set, modern Staunton-influenced but chunky,** so it reads at 40 px. Ivory and ebony lacquer, with **a brass bead on every piece** (NeutroChess's amber), a brass coronet on the queen and a brass cross on the king. The knight keeps the original 2D knight's profile, extruded and pillowed.
- **Light is a studio rig that moves with the camera:** a large softbox over the player's left shoulder (shadows fall back and right, mostly behind pieces), a weak fill and a cool rim light. The rim keeps ebony readable on dark squares.
- **Themes are materials, not colours:**
  - Sage: green-dyed and natural sycamore veneers in an oak frame.
  - Walnut: walnut and maple in a walnut frame.
  - Slate: honed slate and pale limestone in a dark slate frame.

  All three have a brass inlay line around the playing area.
- **Staging:**
  - pieces lift, travel in an arc (knights jump) and land, with the sound on landing;
  - captured pieces are knocked over;
  - check pulses red under the king;
  - the mated king topples, and the camera eases in;
  - resigning tips your own king over;
  - promotion is a burst;
  - at game start the pieces settle onto the board;
  - flipping the board orbits the camera around it.
- **Two views,** both finished and remembered: **3D** (default) and **Flat** (camera straight down, same pieces and materials, full-size squares) for anyone who wants maximum precision. *Superseded by §16: the second view is now the first release's 2D design, and Flat is gone.*

### Rendering approach: CSS 3D layers driven by one JS camera, and ray-traced sprites rendered offline

- **The camera is ~40 lines of JS** (`src/board3d.js`). The board top, its four edges and the playing area are DOM layers placed in true perspective: the scene has a CSS `perspective` equal to the camera's focal length, and each layer has an affine `matrix3d`.
- **The 64 square buttons stay real elements** inside the perspective plane. So VoiceOver, keyboard, focus rings and the browser's own hit-testing keep working unchanged (§10).
- **Pieces are pre-rendered sprites** placed at their squares' projected positions, nearest drawn last. Each has a separate contact-shadow sprite, so a lifted piece leaves its shadow on the board.
- **Sprites and materials are rendered offline** by `tools/render-assets.mjs`, a small GLSL ray marcher run in headless Chromium:
  - pieces are signed-distance solids of revolution (plus the extruded knight), shaded with GGX, a lacquer clear coat, soft shadows and ambient occlusion;
  - board materials are procedural wood and stone;
  - everything is 180°-symmetric, so a camera orbit lands on an identical image.
- **Why this approach and not real-time WebGL (three.js or hand-written):**
  - iOS 16.4 has no WebGL in workers (OffscreenCanvas WebGL arrived in iOS 17), so every shader compile, texture upload and draw would run on the main thread. That's exactly the "dead buttons" risk in §11.2.
  - GPU context loss on backgrounding would need its own recovery path.
  - three.js would add ~600 KB of code to parse at launch.
  - The sprite approach needs no shaders at runtime, has no GPU context to lose, and animates with compositor-only `transform`s (Web Animations), the same mechanism §11.3 already relies on.
  - What it gives up: free-roaming cameras, and pieces seen from exactly the right angle during an orbit. Neither matters for a fixed, seated view.
- **Sprites are drawn from 46°, a little lower than the 60° camera,** so every piece keeps a readable side profile (a pawn never reads as a bishop from above). Shadows are drawn from the camera's angle so they lie flat on the board. The 14° difference is the usual billboard compromise; in screenshots it reads as a slightly taller set.
- **Licences:** nothing third-party ships. The renderer, models, materials and resulting images are original to this project (MIT). Playwright's Chromium is used only to run the renderer, as it already was for tests.
- **Download and offline cost:**
  - 12 piece sprites, 7 shadow sprites, 2 fallen kings, 3 board materials, 3 edge strips and a table texture, all WebP;
  - 325 KB in all; the first install goes from 51 KB to 409 KB over the wire (budget table below). The service worker precaches them like every other file.

### How playability is protected

- **The camera was chosen by measurement, not taste.** `tools/measure.mjs` simulates finger taps with a Gaussian error of σ = 1.5 mm. That's the absolute finger-touch precision measured for FFitts law (Bi, Li & Zhai, CHI 2013), converted to each phone's points per mm. It reports the success rate on every square for both colours. A camera model run before any code was written:

  | Camera (SE, 375 pt wide) | Far-rank square | Far-rank tap success |
  |---|---|---|
  | Flat (before) | 46.9 × 46.9 | 97.1% |
  | 60°, normal lens (distance 24 squares) | 40.1 × 32.3 | 87.3% |
  | 60°, long lens (distance 60) | 44.0 × 37.0 | 92.5% |
  | 50°, long lens | 43.2 × 31.9 | 88.1% |

  Phones are width-limited, and perspective shrinks the far ranks, so the camera uses a long lens: the far rank is 93% of the near rank. The near rank spans the full screen width, and the frame bleeds off the sides near the player.
- **What you see is what you tap.** A tap lands on a piece's visible body first, nearest piece first, using a 32×32 silhouette of each sprite. Only otherwise does it land on the board plane under the finger.
- **No piece covers the centre of the square behind it.** The king's crown was lowered 4.5% to guarantee this. So every square can always be tapped at its centre, and the tests do exactly that.
- **Drag** holds the piece up above the square it will land on, with its shadow and an outline on that square.
- **The Flat view** keeps the original square size (46.9 px on an SE) for anyone who wants it, and is remembered. *(Now the 2D view, §16, which keeps the same square sizes.)*
- **Input is unchanged:**
  - tap, drag, legal-move markers, castling onto the rook, the promotion picker (now a tray of four rendered pieces, each at least 54 px), the move list, hint and undo;
  - every state change is synchronous; animations only follow the state, and any tap finishes a camera orbit at once.

### Alternatives rejected

- **Real-time WebGL** (see above). It's the right tool for a free camera, the wrong one for a seated view on iOS 16.4's main thread.
- **A normal-lens camera.** It's more dramatic, but costs about 5 points of far-rank tap accuracy on an SE (table above).
- **Pre-rendering the whole board image per theme with pieces composited in.** That would rule out perspective-correct highlights, focus rings and native hit-testing, and makes the camera orbit impossible.
- **Snapping near-miss taps to the nearest legal square.** It would raise measured accuracy, but it changes the input model (a tap beside a target would move instead of deselecting), and the brief says input stays the same.
- **Pieces drawn straight from the camera's 60°.** They're consistent, but from above a pawn and a bishop are both "a ball on a disc" at 40 px.
- **iOS 18's switch-input haptic trick:** still an undocumented side effect (§9).

### Benchmarks

I couldn't install or play these here; I looked at their store listings and published descriptions only. The App Store pages for Pure Chess and Chess ⊹ blocked automated fetches, so those two rest on search summaries.

- **Chess.com (web and app): 3D piece sets on a "2.5D" board.** Pre-rendered 3D pieces stand on a board that stays square. That's the proof that sprites read well on phones, and the model for the Flat view.
- **Chess ⊹ (California Games, iOS):** offers both top-down 2D and 3D views, which reviewers single out. That supports offering Flat as a first-class choice.
- **Warrior Chess, Chess Prime 3D, Pure Chess (iOS): real-time 3D** with free cameras, environments and adjustable perspective. They set the bar for materials, light and staging. NeutroChess deliberately keeps a fixed, seated camera instead, for tap accuracy and the iOS 16.4 constraints above.

Sources: [chess.com "new 3d boards"](https://www.chess.com/blog/SonofPearl/new-3d-boards-at-chesscom), [Chess ⊹ on the App Store](https://apps.apple.com/us/app/id1501600430), [Warrior Chess](https://apps.apple.com/us/app/warrior-chess/id737519562), [Chess Prime 3D](https://apps.apple.com/app/id990477277), [Pure Chess](https://apps.apple.com/us/app/id638717298).

### A WebKit finding that shaped verification

- **Playwright's WebKit screenshot API on Linux paints 3D-transformed layers without perspective** (a software snapshot). Its video screencast, which comes from the real compositor, shows the board correctly. So does Chromium.
- **So the review stills are from Chromium** at device scale 2. WebKit's rendering is confirmed from compositor frames (`review/after/webkit-frames/`), and its behaviour by running the full e2e suite in WebKit. iOS composites CSS 3D through Core Animation, which isn't affected.
- **Also found and avoided:** WebKit's Linux compositor ignores the x/y perspective terms of a single collapsed projective `matrix3d`. Hence the scene-perspective-plus-affine split in `board3d.js`, which every engine composites the same way.

### Performance and size budgets, with measured results

Measured with `tools/measure.mjs` (raw numbers in `review/before/` and `review/after/`). *The Flat column is historical: Flat was replaced by 2D (§16), whose numbers are in VERIFICATION.md and match the first release.* WebKit is Playwright's WebKit 26.6 at normal speed; Chromium runs with 4× CPU throttling. Neither is an iPhone. They show regressions, not on-device timings.

| Budget | Target | Before | After (3D / Flat) | Met? |
|---|---|---|---|---|
| First install, over the wire (gzip; WebP as is) | ≤ 500 KB | 51 KB | 409 KB (assets 325 KB, code 54 KB, 180-px icon 29 KB) | yes |
| Launch → first tap that responds (game in progress, WebKit) | ≤ 300 ms | 180–213 ms | 225–248 / 248–257 ms | yes |
| Same, Chromium at 4× CPU throttle | ≤ 700 ms | 471–586 ms | 476–551 / 454–533 ms | yes |
| Tap response after every screen change (e2e gate, throttled Chromium) | < 100 ms | see VERIFICATION.md | see VERIFICATION.md | yes |
| Frames during a move, throttled Chromium (p95) | ≤ 17 ms | 16.7–16.8 | 16.7 / 16.7–16.8 | yes |
| Frames during a capture, throttled Chromium (p95) | ≤ 17 ms | 16.7–16.8 | 16.7–16.8 / 16.8 | yes |
| Frames during a move, WebKit (p95) | ≤ 25 ms | 17 | **27 on SE**, 17 elsewhere / 17 | **no** on SE 3D (earlier runs: 18–24) |
| Frames during a capture, WebKit (p95) | ≤ 25 ms | 17–18 | **37 on SE, 26 on 393**, 20 on Pro Max / 20–22 | **no** in 3D: see below |
| Smallest square, iPhone SE | 3D ≥ 43 × 36 px; Flat = before | 46.9 × 46.9 | 44.0 × 37.1 / 46.9 × 46.9 | yes |
| Smallest piece body, iPhone SE | ≥ before | 26.3 × 23.4 | 28.6 × 30.7 / 30.5 × 32.4 | yes |
| Simulated tap success, worst square, SE (σ = 1.5 mm) | 3D ≥ 89%; Flat = before | 95.5% | 89.3% / 95.5% | yes |
| Same, far rank (mean) on SE | 3D ≥ 93%; Flat = before | 97.0% | 93.8% / 97.1% | yes |
| Simulated tap success, worst square, 393×852 / Pro Max | 3D ≥ 93% | 97.8% / 98.8% | 93.3% / 95.8%; Flat 97.8% / 98.8% | yes |
| Decoded image memory (estimate) | ≤ 32 MB | ~0 | ~16 MB: current board 9.4 MB + sprites ~6 MB; other boards decode only when picked | yes |

**The miss, and what it means.**

- **Where:** in Playwright's WebKit, a capture in 3D (the queen takes, then the computer recaptures) shows 4–11 frames over 25 ms in 1.2 s, worst on the SE size. Flat meets the budget. Isolated captures without the reply run at a steady ~16 ms after the tap.
- **Why I think it's the harness, not the app:**
  - this WebKit composites in software, and the same moment is a steady 16.7 ms in Chromium at 4× CPU throttle;
  - every cost I could find and remove in that path was removed: shared paint layers, blurred shadows and filters, style recalculations (listed below).
- **Why I don't know:** iOS composites these layers on the GPU, so it should behave like Chromium here, but I couldn't measure that. It's on the on-device list.

**Tap accuracy is the deliberate cost of the 3D view.** On an SE, the worst square drops from 95.5% to 89.3% simulated success, and the far rank from 97.0% to 93.8%. On 393-wide and larger phones the worst square stays at 93% or better. Flat gives back exactly the original numbers.

**Found by measuring, and fixed before shipping:**

- **Every piece is its own compositing layer again** (`will-change: transform`, as in the first release). Without that, all 32 sprites painted into one full-screen layer, and every tap, landing or capture repainted all of them. In WebKit the first frames of a quiet move went from 143/34/70 ms to 26/26/17 ms.
- **Shadows share one layer** (they change only when a piece moves, and are promoted while animating). **The playing area lives inside the board-top layer**, so the board is one perspective plane, not two, and the effects plane drops out of compositing when empty.
- **No CSS filters on the captured-piece icons.** A `drop-shadow` there repainted the opponent card on every capture.
- **Board effects are gradients on their own layers**, with no blurred `box-shadow`, so the capture ring doesn't repaint the board plane each frame.
- **No `getAnimations()` in hot paths.** It forces a full style recalculation, and stopping a piece's animations called it once per moving piece. Each piece now keeps its own list. Together with staging the game-start drop in the next frame, the Play tap's handler fell from 36 to 26 ms (Chromium, 4× throttle), and the first-tap response after launch went back to 32–49 ms (the first release: ~40 ms).
- **No large blurred `box-shadow` on sliding sheets.** The Options sheet's 40 px shadow made every frame of its slide expensive. In WebKit an Options open/close cycle took ~425 ms against the first release's ~340 ms. That was enough for the e2e precondition "4 taps land during a level-8 search" to fail about 1 run in 6. Without the shadow it's ~360–380 ms, and the test passed 8 of 8 with no retries. The scrim already separates the sheet.
- With these, WebKit captures run at a steady ~16 ms after the tap's first frame or two in isolated runs.

**What doesn't apply, and why:**

- **No shader compilation and no GPU context to lose:** there's no WebGL. Returning from the background re-measures the screen and re-lays out the board (`onVisible → layoutBoard`). iOS restores the composited layers itself.
- **Image decoding never blocks a tap or a screen change.** Sprites and the current board are decoded off the main thread with `img.decode()` before the board fades in (a 2.5 s fallback reveals it regardless). Another board is decoded when you pick it, and swapped in once ready. Opening Options decodes nothing (the swatches are gradients).
- **Nothing animates when nothing moves.** Moves, captures, the topple, the drop-in and effects are Web Animations on `transform`/`opacity`, which end on their own. The only `requestAnimationFrame` loop is the 0.9 s flip orbit, and any tap finishes it.

## 16. The second view is the first release's 2D design

- **Asked for:** the 3D/Flat switch should switch between the 3D redesign and the 2D design.
- **Chosen:** Options → View is now **3D / 2D**. 2D is the first release's design in full:
  - flat board colours;
  - its vector pieces (`src/pieces.js`, restored unchanged);
  - its 170 ms slides;
  - its promotion picker (a column of four over the promotion file);
  - its plainer interface (cards, keys, sheets and move list).
  
  Flat, the 3D build's top-down camera, is removed. A stored `'flat'` opens as 2D, so nobody who chose it lands back in 3D.
- **Why the whole interface, not just the board:** "the 2D design" reads as the design people had before. A flat board inside the 3D chrome would be a third design that never shipped. If you'd rather keep the new chrome with only the old board, that's a small change: drop the `[data-view="3d"]` scope from the interface block in `styles.css`.
- **How, with one codebase:**
  - **Styles:** one stylesheet. The redesign's rules are scoped `:where([data-view="3d"])`, the first release's `:where([data-view="2d"])`, and unscoped rules are shared. `:where()` adds no specificity, so each view's cascade is the one it shipped with.
  - **Before the first paint:** an inline script in `index.html` sets `data-view` from storage, so 2D never flashes 3D at launch.
  - **Rendering:** `app.js` keeps both board renderers: the first release's grid (`syncPieces2d`, `place2d`, grid hit-testing, the old arrow and drag) and the 3D camera. Staging (lifts, topples, the orbit, the camera ease-in) runs only in 3D.
  - **Switching:**
    - the 3D images are decoded before switching to 3D, so nothing pops in;
    - pieces are rebuilt;
    - an open promotion picker is re-shown in the new view.
  - **2D launches without decoding any 3D image.** The service worker still precaches them for offline use, so a 2D user still downloads the 3D assets on first install.
- **Fidelity, measured against the first release** (`review/before/` against `review/after/stills/*-2d.jpg`, the same Playwright WebKit capture at 393×852):
  - **match:** 14 of the 19 moments (no pixel differs by more than 10 of 255, which is JPEG noise): home, both game-start moments, selected piece, drag, check, mate, game over, hint, move review, the three boards, and playing Black;
  - **differ by intent:** 3 (the promotion picker now shows its pieces, Flip now moves the pieces, and Options has the View row);
  - **differ by timing:** 2 (in the capture moments, the computer's recapture was still sliding in when the still was taken).

  Square sizes, piece sizes and simulated tap accuracy equal the first release's exactly, at all three phone sizes. Frame times and launch-to-first-tap are within run-to-run noise (VERIFICATION.md).
- **First-release bugs fixed in 2D, each confirmed on the first release's build in WebKit and covered by a test that fails without the fix:**
  - **Flip left the pieces where they were drawn.** After a flip, all 32 pieces were drawn on the wrong squares.
  - **The promotion picker was blank.** The buttons' `background` shorthand reset the piece image.
  - **A touch tap onto the promotion square picked a queen by itself.** The tap's trailing click landed on the queen button that had just opened under the finger. Now a click only counts if the press started on the picker, or for keyboard and VoiceOver activation.
  - **Also, in both views:** the last captured-piece icon beside a name could be clipped by a few pixels.
- **Found while testing the switch, fixed in both views:** in WebKit, a click on the Options sheet while it slid in scrolled `#app` (an `overflow: hidden` box can still be scrolled by script, focus and assistive tech), and the game moved up off the screen. `#app` is now `overflow: clip`, which can't scroll at all (Safari 16+). The switch test checks it, and fails 4 of 4 runs without the fix.
- **What this costs:** about 1.5 KB gzipped (`pieces.js`) and a 55-line 2D block in the stylesheet. The redesign's tap-accuracy trade-off (§15) is now a real choice between the two designs people have actually seen.

## 17. Plan mode: arrows and marked squares

- **Asked for:** a "plan" mode for drawing arrows on the board while planning a move, looking like the reference screenshot (an analysis board with translucent orange arrows, knight moves drawn as an L, and a square marked red).
- **Chosen:**
  - **A Plan key** in the action bar, the fifth key (65 px wide on an SE; nothing clips at any size or in landscape). It shows pressed and amber while plan mode is on, and the board draws instead of moving.
  - **Drag from square to square for an arrow; tap a square to mark it.** Doing either again removes it. That's the reference's right-drag and right-click, mapped to touch, since a phone has neither a right button nor a modifier key.
  - **Keyboard and VoiceOver:** choose the start square, then the target; the same square twice marks it. Each step is announced, and the square labels say "arrow starts here" and "marked".
  - **The look:**
    - arrows run from the centre of the start square to the centre of the target: an 0.22-square shaft and a 0.56 × 0.46 head, `#ffaa00` at 80%;
    - all arrows are one translucent group, so where they cross they don't darken;
    - a knight's arrow takes its long leg first;
    - a marked square is `rgba(235, 97, 80, 0.8)`.
    
    Every value is in `src/look.js` (`plan`).
  - **3D and 2D.**
    - **3D:** arrows are painted on the board plane, so pieces stand in front of them like real markings and perspective foreshortens them.
    - **2D:** they're drawn over the pieces, as in the reference and as the first release drew its hint arrow.
    
    The Plan key is the one addition to the first release's interface in 2D.
  - **A plan belongs to its position.** It's cleared when the position changes: your move, the reply, undo, stepping through the move list, or a new game. Leaving plan mode keeps it, so you can play the move you planned with the arrows still showing.
  - **Nothing is saved.** The saved game keeps its shape.
- **Rejected:**
  - **Always-on gestures (no mode).** A drag already moves a piece and a tap selects one. On a phone, the mode is what keeps the normal input unchanged.
  - **Long-press to draw.** It's slow, it fights with drag, and iOS shows its own long-press callouts.
  - **Keeping arrows after the reply.** They would describe a position that no longer exists. Clearing them is also what the reference does.
  - **A "clear all" control.** Arrows clear with the next move anyway, and each one toggles off. *(Superseded: Erase, below.)*

### Erase (added after plan mode shipped)

- **Asked for:** a way to remove lines while planning. Drawing the same arrow again to remove it worked, but nobody would guess it.
- **Chosen: an Erase key.** While plan mode is on, the Undo key's place is taken by **Erase**. With it pressed:
  - tap a line to remove it, or swipe across several;
  - tapping a marked square unmarks it.
  
  When nothing is left, it goes back to drawing by itself, and it's disabled when there's nothing to erase.
- **Why take Undo's place:**
  - the bar stays at five keys;
  - Undo is the one key that makes no sense mid-plan, since taking back a move would wipe the plan anyway;
  - "erase" is what undo means while you're drawing.
  
  Leaving plan mode brings Undo back.
- **Hit-testing:**
  - A touch erases an arrow if it passes within 0.45 of a square of the arrow's centre line, including the knight's corner and the head (`LOOK.plan.eraseReach`). That's a band about twice the shaft's width, for a finger.
  - It's measured on the board plane, ignoring pieces, because arrows are painted on the board in 3D.
  - A swipe is filled in between pointer events every 0.2 squares, so a fast swipe can't jump over a line. A test swipes in three events and fails without the fill-in.
- **Keyboard and VoiceOver:** while erasing, choosing a square erases its mark and the arrows that start or end there. Square labels now list their arrows ("arrow to d4", "arrow from d2"), so you can find them without seeing them.
- **Rejected:**
  - **Tap a line to remove it, with no separate tool.** A tap on a square an arrow passes through, its start square included, is also "mark this square". The two can't share one gesture.
  - **A "clear all" button.** One swipe across the board does it, and a separate button would need a sixth key.

## 18. Post-game review: where the game was won and lost

- **Asked for:** REVIEW.md §7.1. After a game, show the moves that swung it, the better move, and a way to jump between them, in both views and with VoiceOver, without blocking input or rewriting saves.
- **Chosen:**
  - **One small search per position, after the game.** Analysis is a separate request type in the existing worker: `ANALYSE` in `src/engine.js` is 50,000 nodes, a 0.4 s time cap, no temperature, no tunnel vision. It also sets `exact`: no opening variety, and a forced move is searched rather than played at once, so every score is a real one. Playing strength and the levels are untouched.
  - **Driven from the main thread, one position at a time** (`analyse()` in `src/app.js`). Each request is an ordinary `engine.search`, so anything else that needs the engine cancels it for free. A new game, an undo, a game adopted from another tab, and read-only mode all stop it. Home and a hidden page pause it; it resumes from where it stopped. Taps never wait on it, because the search runs in the worker.
  - **Its own engine memory.** Analysis uses its own game id in the worker, so the hash table starts clean. The game's searches were scored with the opponent's style, and those scores mustn't leak into the judgement.
  - **The final position isn't searched.** Checkmate and the draws are exact: mate is −mate, and stalemate, repetition, fifty moves and insufficient material are 0. A resigned game's final position is searched like any other.
  - **Judging a move** (`src/review.js`, unit-tested):
    - Scores become win chances on Lichess's curve, `2/(1+e^(−0.00368·cp)) − 1` (−1 to 1), with a forced mate as ±1. A move is judged by how much it lowers the mover's win chance, comparing the best score before it with the best score after it.
    - **Blunder `??`:** a drop of 0.30 or more. From a level game, that's about 1.7 pawns.
    - **Mistake `?`:** a drop of 0.20 or more, about 1.1 pawns.
    - **Missed mate `?`:** the mover had mate in 3 or fewer and played something that no longer mates, even while still winning. A learner wants to know that mate in 1 was there.
    - **Allows mate `?`:** the mover walked into a mate in 3 or fewer, unless they were already more than 15 pawns down (`HOPELESS`, 1500 cp).
    - **The engine's own choice is never marked,** however the scores move between searches.
    - **Already-lost positions** don't produce blunders: losing more of a lost game barely moves the win chance. This is why "allows mate" exists.
  - **Both sides are marked.** In a win, the key moments are often the opponent's blunders. Every position's score serves the move before it and the move after it, so analysing "the player's moves first" would save nothing. The result card counts only your own moves.
  - **Where it shows:**
    - **Move list:** `??` in red or `?` in amber after the move.
    - **Result card:** a line under the stats, first "Checking the game for key moments…", then "Your moves: 1 blunder, 2 mistakes." or "No blunders or mistakes from you." **Review** now jumps to your first key moment (or the first one at all), and stops the checkmate zoom (B4).
    - **A ⚡ Next key moment button** in the move bar, shown only when there are marks. It steps through them in order and wraps.
    - **In review,** a marked move shows the better move as a green arrow (the hint arrow's drawing, recoloured). The opponent's bubble shows a caption, "Allows mate in 2. Re1 was better.", which suits personas who comment on the game anyway.
    - The last move's mark also shows on the live position after the game.
  - **VoiceOver:**
    - every move button's label carries its mark, for example "Move 38, white: king to f2, allows mate in 2. Better was rook to e1.";
    - stepping through review announces the same text;
    - review announcements now use move numbers and colours, not plies (B3).
  - **Marks are updated in place.** The move button's text and label change without rebuilding the list, so VoiceOver focus and the list's scroll position survive marks arriving.
  - **Not cached.** Results live in memory for the game on screen. Reopening a finished game re-analyses it in a few seconds. Saved games, records and settings keep their shape; nothing new is stored.
- **Budget, measured** (VERIFICATION.md, "Post-game review"):
  - **The bound.** A 40-move game is 81 positions, each capped at 0.4 s of search, so analysis can't exceed about 33 s on any device.
  - **Measured.** Game 3 (79 positions) takes 5–6 s in Playwright WebKit and Chromium at normal speed, and 28 s in WebKit pinned to one CPU core shared with a busy loop.
  - **Not measured on an iPhone.** An iPhone 8, the slowest supported class (§4), should land between those two figures, since the per-position cap bounds it. Marks appear as each position completes, so the first ones arrive within a second either way.
  - **Chromium's 4× CPU throttle doesn't slow the worker** (4.8 s throttled against 4.8 s unthrottled). It's a check on the main thread only.
- **Calibration against REVIEW.md.**
  - **Matches:** the engine marks 3...Bb7?? (G1a) and 19.Nxe4?? and 20.c4?? (G2), as the review did.
  - **G3 corrections.** It disagrees with two of the reviewer's hand judgements, both checked again at 1,000,000 nodes (20× the budget):
    - 25.Rxe6 is the engine's own first choice, so it isn't marked.
    - White was already lost (about −10) before 38.Kf2. The game turned at 37.fxe4?? (37.Rxe4 kept White at about −2.5). So 38.Kf2 is marked "allows mate in 2, Re1 was better", not "blunder".
  
  The tests assert the engine's view.
- **Rejected:**
  - **A batch request that analyses the whole game in one worker call.** The worker can't be interrupted mid-call, so cancelling it would mean killing it. Ply-by-ply requests cancel through the path every other search already uses.
  - **Inaccuracies (a 0.10 drop).** They're noise at this budget and too many for a learner. The brief asked for three marks at most.
  - **An eval bar or accuracy percentage.** Both invite argument about the scale and add little for learners (REVIEW.md §2, item 1).
  - **Caching the analysis.** It would need a new versioned key and a migration story to save a few seconds. Add it if re-opening old games becomes common, for example with a game history.
  - **A filter in the move list.** The ⚡ button already reaches every key moment in one tap each.

## 19. Move categories and accuracy

- **Asked for:** players said the review didn't feel intuitive for learning. The request was to sort every move into ten categories and give each player an accuracy, with two reference screenshots of another app's game review as the model. This supersedes two of §18's rejections: inaccuracies, and an accuracy percentage. Everything else in §18 stands: the worker budget, cancelling and pausing, no caching, and saved games keeping their shape.
- **The categories** (`classify` in `src/review.js`, unit-tested). As in §18, "drop" is how far a move lowers the mover's win chance (−1 to 1) on Lichess's curve. The pawn figures are for a level game.

  | Category | Glyph | Rule |
  |---|---|---|
  | Brilliant | `!!` | a sacrifice: the moved piece can be taken for a net gain of 2+ pawns. It must also be the engine's choice or within Excellent of it, played when not already winning (win chance under 0.9), and leave the mover no worse than slightly behind (the opponent's win chance at most 0.2) |
  | Great move | `!` | the engine's choice when every other move was a mistake or worse (each would lose 0.20+ against it). Captures, check evasions and mate in one don't count: they're too obvious to praise |
  | Best move | | the engine's choice |
  | Excellent | | drop under 0.04 (about 0.2 pawns) |
  | Good | | drop under 0.10 (about 0.55 pawns) |
  | Book move | | reaches a position on a named opening line, with a drop under 0.10. A book move that loses more is judged on its merits |
  | Inaccuracy | `?!` | drop of 0.10 or more |
  | Mistake | `?` | drop of 0.20 or more (about 1.1 pawns), or walking into a mate in 3 or fewer (§18's "allows mate") |
  | Missed chance | `×` | the opponent's last move was a mistake and this one gave the gain back without ending worse than before it; or a mate in 3 or fewer let go while still winning (§18's "missed mate") |
  | Blunder | `??` | drop of 0.30 or more (about 1.7 pawns) |

  They're checked in this order: book; the engine's choice (Brilliant, Great, Best); then Missed chance, Blunder, Mistake, Inaccuracy, a near-best Brilliant, Excellent, Good. The 0.10, 0.20 and 0.30 cut-offs are Lichess's. Excellent, Good, Great and Brilliant are this project's own rules: the reference app doesn't publish its definitions.
- **Engine change: the second-best score.** "Great" needs to know whether the best move was the only good one. `ANALYSE` now sets `margin: 120`, so at the root every move within 120 cp of the best is scored exactly, and `think` returns `second`, the next move's score. A move outside the margin returns an upper bound, which can only understate the gap, so a "Great" is never claimed wrongly. It can be missed when the second-best move is just outside the margin in an unbalanced position; that's accepted. Playing levels and hints don't set `margin`, so playing strength is unchanged. Game 3's analysis took the same time in Node with margins of 0, 60 and 120 (7.2–7.4 s), and its blunders and mistakes were the same at all three.
- **Opening book** (`src/book.js`, built by `tools/make-book.mjs`):
  - **Source:** every named line in [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), which is in the public domain (CC0 1.0).
  - **What's stored:** only the move orders, not the names. Lines are capped at 16 plies and stored as UCI. That's 2,389 lines and 7,057 positions: 116 KB raw, 16 KB gzipped, precached with everything else.
  - **Matching:** the worker builds a set of Zobrist keys on the first review. Because the keys include side to move, castling and the en-passant file, transpositions count.
  - **Why UCI:** replaying the lines in SAN took 560 ms in Node, against 53 ms in UCI. The lines are sorted, so each one replays only from where it leaves the previous one.
- **Accuracy** (`accuracy` in `src/review.js`): Lichess's published method, from lila's `AccuracyPercent.scala`.
  - Each position's score becomes a win % (50 + 50 × win chance, with centipawns capped at ±1000 and a mate counting as 1000).
  - Each move scores `103.1668·e^(−0.04354·loss) − 3.1669 + 1`, clamped to 0–100, where `loss` is how many win % points it gave up. A move that loses nothing scores 100.
  - A side's accuracy is the average of two means. One weights each move by how volatile the game was around it (the standard deviation of win % over a window of 2–8 positions, clamped to 0.5–12). The other is the harmonic mean, so one disaster counts heavily.
  - **Not verified against Lichess's helper library** (it wasn't reachable):
    - whether the standard deviation is the population or sample form (I used population);
    - how the harmonic mean treats a 0% move (I floor each term at 1%).
  
    Lichess also starts from a fixed +15 cp, where this uses the engine's own score for the start position.

    **Measured effect:**
    - **Sample standard deviation** would change G2 (28 moves) by 0.1–0.3 points, and the 4-move G1a by 0.8–2.6 points. Short games have few, small windows.
    - **The 1% floor** changed neither game: neither had a 0% move.
    - **The +15 cp start** changed G2 by 0.04 points at most.

    So the numbers won't match Lichess's exactly. They won't match any other site's either, since engines and depths differ.
- **Where it shows:**
  - **Move list:** a glyph only for the moves worth a second look (`!!`, `!`, `?!`, `?`, `×`, `??`). A glyph on every move would bury the ones that matter.
  - **Result card:** "Accuracy: you 94.6%, Dr. Ofori 85.9%." once the analysis is done.
  - **Game report** (a new sheet, opened by **Review** and by Options → **Game report** after a game):
    - both sides' accuracy;
    - a row per category with each side's count;
    - while the analysis runs, "Checking move 12 of 40…"; afterwards, a one-line explanation of accuracy.
    
    **Start review** jumps to your first key moment, else the game's first, else move 1.
  - **Key moments** for ⚡ are Brilliant, Great, Missed chance, Mistake and Blunder. Inaccuracies are left out, as in §18: a learner needs the turning points first.
  - **In review:**
    - the bubble names the category, for example "Great move: the only good one." or "Inaccuracy. Nf3 was better.";
    - Excellent, Good and the errors also draw the engine's move as the green arrow;
    - an error with a detail shows just the detail ("Allows mate in 2. Re1 was better."), because the bubble is narrow on an SE and the glyph already names the kind.
  - **VoiceOver** always says the category, for example "Move 38, white: king to f2, mistake, allows mate in 2. Better was rook to e1." or "Move 1, white: pawn to e4, book move."
- **Look:** the names are plain English ("Great move", "Missed chance", "Book move"). The glyphs are the standard annotation symbols plus `×`, drawn as text. The colours are this app's own palette: cool for good moves (light blue for Brilliant, a deeper blue for Great, and greens from light to dark for Good, Excellent and Best), brown for Book, warm for errors (yellow, amber, orange, red), and the existing green for the better-move arrow. No icons, colours or layout are taken from the reference screenshots. (Category icons were added later, from a reference icon set: see §20.)
- **Rejected:**
  - **A game rating** (an Elo estimate from accuracy). There's no published, defensible mapping, and a number that swings 300 points between games would mislead learners.
  - **An eval graph.** It's useful, but it's a separate feature: a chart, plus tapping the chart to jump to a move. It's a good next step.
  - **Copying the reference app's definitions.** They aren't published. The rules above are stated, tested and adjustable in one file.

## 20. Move feedback while you play

- **Asked for:** an option, when starting a game, to have each move rated as it's played and to show the best move, like the reference app's move feedback.
- **Chosen:**
  - **A Move feedback switch on Home,** above White/Random/Black: "Rates each of your moves as you play, and shows the best one".
    - It's off by default and remembered in settings.
    - Each game keeps the choice it started with (`game.feedback`). Games saved before this release don't have the field, so feedback is off for them.
    - There's no switch mid-game: it's a choice made when starting.
  - **Your moves are rated, not the opponent's.** A `??` on the opponent's last move would point straight at the punishing reply, which spoils the point of finding it. The opponent's moves get their categories in the review when the game ends.
  - **Where the rating shows:**
    - **Move list:** the glyph on your move, as soon as it's rated.
    - **Feedback line:** a line of its own above the opponent. On the left, your move, its category's icon and the category's name in its colour ("2… Qh4 (??) Blunder"); on the right, the engine's move when yours wasn't it, with the best move's icon ("Nc6 (★) Best"). It stays until your next move, so it can be read while the opponent thinks and after it replies.
      - **Why a line of its own (revised after release):** the first version put "Qh4: blunder. Nc6 was better." in the opponent's bubble, and players couldn't see it. The bubble is small, it's also where the opponent chats and thinks, and the text was plain. The line follows the layout of the reference screenshots (move and category on the left, best move on the right, the category coloured) in this app's own type and colours.
      - **Its room is kept for the whole game** when feedback is on, so the board never moves when a rating arrives; the 3D camera refits once, when the game starts. With feedback off the layout is unchanged.
      - **Board size, measured in WebKit:** unchanged at SE (375×667), 375×812 and Pro Max, in both views, because those layouts had spare height. Only Safari with its toolbars on an SE (375×548) loses some: squares go from 45 to 41 px in 3D and from 44 to 39 px in 2D.
      - **Long lines:** on phones 410 px wide or narrower the line drops the move number (the move list just below shows it), and at 380 px or narrower the text is 16 px instead of 17. The longest realistic line ("Rxe8+ (×) Missed chance", "Qxh7+ (★) Best") fits an SE, a 390–402 px iPhone and a Pro Max. Anything longer cuts the left side with an ellipsis, never the best move. In landscape it wraps in the side column.
      - **Short on purpose:** details such as "allows mate in 2" are left to VoiceOver and the tap-through caption.
      - **The bubble is the opponent's again** during play: its lines and the thinking dots, as without feedback. Review captions still show there.
      - **VoiceOver** doesn't read the line (`aria-hidden`); it already hears the rating, below.
    - **Tapping the move** opens review at that move: the full caption, plus the engine's move drawn as the green arrow (§18).
    - **VoiceOver** hears the rating when it arrives, with the detail and the better move: "Move 2, black: queen to h4, blunder. Better was knight to c6."
    - **⚡** also steps through your key moments during the game.
  - **The best move isn't drawn on the live board.** The rating is for the position before your move. An arrow from it, drawn after you've moved, often starts from an empty square, and once the opponent replies it would read as a hint for the next move. Tapping your move shows it in the right context.
  - **Category icons** (added from a reference icon set): each category has a round icon in its colour.
    - **Where:** the feedback line, and each row of the game report (§19), which before had a coloured pill with the glyph, or a plain dot for the categories without one.
    - **Symbols:** book, best, excellent and good are pictures: an open book, a star, a thumbs-up and a tick. The others are their glyphs: `!!`, `!`, `?!`, `?`, `×` and `??`. Each symbol is what the reference set uses for that category.
    - **Drawn here, not copied.** The reference set appears to be another chess app's: white symbols with drop shadows, on that app's palette. The README promises nothing of another app's is used. So the symbols are drawn as this app's own SVG paths, in dark ink on the app's own category colours, flat. The meaning carries over; the artwork doesn't.
    - **Decorative:** `aria-hidden`. The category's name is always next to the icon, and VoiceOver already reads it.
    - **The move list keeps the text glyphs** (`??`, `?!`…). They're standard chess notation, and a 22 px disc after each move would crowd the strip.
  - **A second engine worker** (`coach` in `src/app.js`) does all the move analysis: live feedback and the post-game review alike.
    - It has its own engine memory. The opponent's worker, its memory, its strength and its think time are untouched.
    - The opponent's search and the rating run side by side: the rating takes about 0.1–0.4 s, while the opponent thinks for 0.5 s or more.
    - The cost is one more worker, with a 6 MB hash table. It's started only when something needs analysing, so a game without feedback doesn't start it until the game ends.
  - **The review reuses the live ratings.** With feedback on, the analysis has kept up with the game, so at the end only the final position is left (and it's exact unless you resigned). The result card's accuracy and the report appear at once, and they agree with what feedback said during the game.
  - **Undo** drops the positions it took back and keeps the rest. Leaving for Home pauses the analysis, and a new game or a game adopted from another tab starts it fresh.
- **This changes §18.** Before, post-game analysis ran on the opponent's worker, so any other engine request cancelled it implicitly. Now the coach worker is cancelled explicitly: undo trims it, Home pauses it, and a new or adopted game resets it. The §18 tests for pause, undo, new game and offline still pass unchanged.
- **Measured:** see VERIFICATION.md, "Move feedback". Taps stay inside budget while both workers run (throttled Chromium).
- **Rejected:**
  - **The rating in the opponent's bubble** (the first version): players missed it, as above.
  - **A bigger panel with the caption's details.** It would shrink the board on an SE; one line fits in the spare height.
  - **Retry (take back a bad move and try again).** Undo already does it in one tap.
  - **Running the rating on the opponent's worker, before its search.** It would delay every reply, and the two would share or clear each other's hash table. That changes playing strength, which the brief rules out.
  - **A bigger search budget for live ratings.** The opponent's think time would allow one, but then feedback and the review would disagree about the same move.

## 21. Pass-and-play: two people, one phone

- **Asked for:** README "Next" #1 and REVIEW.md item 11. Two people play each other on one phone, handing it over between moves, in both views, with optional names. Solo games, the engine, calibration and records against the computer don't change. B5 (panels don't follow a flip) was fixed first, in its own commit.

### Orientation and the handover

- **Default: the board turns to face whoever is to move.** When a move lands, the board turns half a turn so the next player's army is at the bottom, and both panels follow (the player to move is always the bottom panel).
  - **3D:** the camera orbits round the board, the same orbit as Flip but quicker (`LOOK.motion.turn`, 700 ms against Flip's 900).
  - **2D:** the board itself rotates half a turn (`LOOK.motion.turn2d`, 420 ms) while each piece counter-rotates, so the pieces stay upright and land on their new squares. The first release had no animation for this, so there was nothing to keep.
  - **Reduced motion:** no orbit or rotation. The board changes orientation at once and fades in over 200 ms, in both views.
  - **It starts when the piece lands,** plus a short pause (`LOOK.motion.turnPause`, 120 ms; 450 ms with reduced motion), not when it's played, so the move itself is seen in the mover's orientation. A move's flight and the orbit never overlap. If a finger is on the board or the promotion picker is open when it's due, it waits.
  - **It never costs a tap or blocks one.** A tap during the turn finishes it at once (as Flip already did), and is then handled on the finished board. Keyboard and VoiceOver activations go to the square they name.
  - **The game-ending move doesn't turn the board:** the mate zoom and the fallen king are seen from the side that delivered it.
- **The other choice: a fixed board** (White at the bottom). Switch **Turn the board** off on Home or in Options; Flip still works on a fixed board. It's remembered (`settings.turn`). On a fixed board the player to move may be at the top, so their panel is marked (amber name and a "to move" dot) as well as named in the status.
- **No handover screen.** A "Pass to Bob" screen would cost a tap on every move (40 a game) and protects nothing: in chess both players see the whole board. The cue is the turn itself, the status ("Bob to move", or "Check! Bob to move"), the amber panel, and VoiceOver's announcement ("Alice played knight to f3. Bob to move.").
- **Rejected: face-to-face** (the phone flat on a table, Black's side upside down for Black).
  - The 3D view is drawn for one seat: the camera, the light rig and the ray-traced sprites all assume a viewer on one side. From the other side every piece would stand upside down. Doing it properly means a second sprite set and a second camera seat.
  - Half the interface faces one way whatever the board does: the move list, the action bar, every sheet and the promotion tray.
  - On a phone the far player would read 13–16 px text upside down at arm's length. It's an iPad feature; it's listed in README "Next".
- **Rejected: turning only in 3D.** The 2D view is a full design in its own right (§16), and two people pass a phone in either.

### Identity

- **Home has two tabs: Computer and Two players.** Two players shows two optional name fields (Player 1, Player 2), the **Turn the board** switch, and the head-to-head record for the names entered. The colour control below becomes "Player 1 plays: White / Random / Black". The tab, the names and the colour choice are remembered.
- **Names default to the colour** ("White", "Black"). A name is trimmed, control characters are removed, and it's at most 20 characters. Names only ever reach the page as text (`textContent`), never as HTML, and the PGN escapes `"` and `\`.
- **The name fields are at the top of the screen** so the iPhone keyboard never needs to scroll the page to show them. Leaving a field scrolls the window back to 0, against iOS leaving a standalone app shifted after the keyboard closes (§11.1). That's an on-device check.
- **What replaces the opponent card:** the top panel is the player at the top: a disc with their king, their name, a chip with their colour (left out when the name *is* the colour), and their captures. There's no rating and no personality lines; the bubble shows only the review's captions. The bottom panel is the player at the bottom: colour dot, name, captures and the status.
- **Rematch swaps colours,** keeping the names with the people. The new game's panels show it at once (Bob, with the white dot, at the bottom and to move), VoiceOver hears "New game. Bob plays white, Alice plays black. Bob to move.", and the button's accessible name says the colours swap. A new game from Home uses the colour control.

### Undo, hints, feedback and records

- **Undo takes back one move: the last one, whoever made it.** The turn goes back to that player, and with Turn the board on, the board turns back to them. No confirmation: the phone is shared, so the person pressing Undo is either the player who just moved (still holding it), or the opponent agreeing to a takeback by pressing it themselves. A dialog would add a tap to the common "oops" case and settle nothing the two can't settle by talking. Takebacks are counted per player (the player whose move it was), shown on the result card and written in the PGN. Undo after the game ends works as in solo play and removes the game's record.
  - **Rejected: undoing a move pair**, as in solo play. With two humans that would take back the *other* player's move too.
  - **Rejected: a "request takeback" prompt.** It's for players on two devices.
- **Hints: available to both, counted per player.** It's the solo rule (§6: unlimited, counted, because limits punish learners and protect nothing), made fair: both players have the same button, each player's count is on the result card and in the PGN, and both are sitting at the same phone. A parent playing a child is the case it serves. No setup switch: it would be a setup decision every game for the rare pair who'd want hints off, and they can simply not press it.
- **Move feedback (§20) is off in two-player games,** and the Home switch is hidden in that tab. Rating White's move on screen tells Black that White just blundered, which is a hint for Black. Both players' moves are rated after the game instead.
- **The post-game review (§18, §19) covers both players equally:** the result card gives each player's accuracy by name ("Accuracy: Alice 84.1%, Bob 77.0%."), the game report's columns are the two names (White first), and **Start review** goes to the game's first key moment, whoever played it. Plan mode and review keep the board where it was, facing the player holding the phone.
- **Resign and draw:** the Resign key opens **End the game?** with "Alice resigns", "Bob resigns", "Agree a draw" and "Keep playing". Either player can resign at any time (it doesn't have to be their turn), and the sheet is the confirmation, as in solo play. A draw is agreed when both are at the phone, so one tap on "Agree a draw" is the agreement. The automatic draws (§3) apply as in solo play.
- **Records:** two-player games never touch the records against the computer. They're kept in their own key, `neutrochess:v1:duo-records` (names, result, reason, length, date), with the same merge-by-game-id rules as `records` (§11.4). Home shows the head-to-head for the two names entered, in either colour: "Alice 3 · Bob 2 · 1 draw". Unnamed games are kept but not tallied, because "White" and "Black" are seats, not people, and swap with every rematch.
- **Sound:** unchanged, except the end of a decisive game plays the winning chime rather than the solo loss chime (someone at the phone won). No new sounds: the turn is already marked by the move's own sound.

### Saves, and the guard against older code

- **A two-player game is the same `neutrochess:v1:game` key with `mode: 'duo'` in the game and envelope `schema: 2`.** Both are always set together (`store.saveGame` chooses the schema from the mode). Solo games keep `schema: 1` and their exact shape, so everything saved before this release loads unchanged, and a solo game saved now still loads in older code.
  - **Why the schema, and not just the new field:** older code ignores unknown fields, so `mode: 'duo'` alone would be loaded as a solo game against whoever `opp` named, and the computer would start moving for Black. Older code refuses to load or write any envelope with a schema newer than its own (§11.4). So an older tab, or an installed app that hasn't updated yet, that meets a two-player game goes read-only ("A newer version is open elsewhere. Reload to continue.") and can't overwrite it, move in it, or start a game over it. Reloading picks up the update.
  - **New fields in a two-player game:** `mode`, `players: { w, b }` (the names; empty means the colour), `hintsBy` and `undosBy` (`[white, black]`). It has no `opp` or `color`. `hints` and `undos` keep their meaning as totals.
  - **New settings fields:** `mode` (the Home tab), `names` and `turn`. Older code keeps settings as a spread object and writes back every field, so it preserves them.
  - **New key:** `duo-records` (above). Older code never reads it.
  - **`store.js`'s `SCHEMA` is now the newest it understands (2).** Records, settings and preferences are still written with schema 1, so older code keeps reading them.
- **The computer never moves in a two-player game.** `maybeEngineMove` returns before asking the engine when the game is two-player, and the reply path checks it again before applying a move. That one function is the only way an engine move is ever requested or applied: on launch, on resume (`resync`), after the watchdog's retry (§11.5), and after the player's move. A search started for a solo game is cancelled by `adopt()` when a two-player game replaces it (from another tab, say), and its reply is dropped by the game-id and token checks. The tests watch every message sent to the engine worker and fail if a two-player game ever requests a move.
- **Hints and the review still use the engine** (hint searches and the analysis worker), but neither can make a move.

### Alternatives rejected (beyond those above)

- **A separate save key for two-player games** (`neutrochess:v1:duo-game`). Older code would never meet it, which is simpler for the guard, but there would be two "current games" and a third key to say which one is open, and every tab-sync rule (§11.4) would apply twice. One key with a schema bump uses the guard that already exists and is already tested.
- **Recording two-player games in `records`** with `opp: 'duo'`. Older code would ignore them on the opponent list, but they'd share its 500-game cap with games against the computer.
- **Per-player hint and feedback switches** (for a handicap). Hints already work for either player on demand; a per-player matrix of switches is setup screen weight for a rare need.
- **A blocking "Pass to Bob" screen.** Above: a tap per move.

## 22. Puzzles

- **Asked for:** puzzles from the Lichess puzzle database, shipped as a subset with the build, solved on the real board in either view, with the opponent's replies played automatically, a clear verdict on every move, difficulty that suits the player and a reason to come back. Games against the computer and pass-and-play don't change. Written before the code; the measured numbers were filled in afterwards.

### The source, and reading it correctly

- **The Lichess puzzle database** (database.lichess.org, `lichess_db_puzzle.csv.zst`, CC0). The download used here was last modified on 1 November 2026: 6,193,530 puzzles.
- **Columns:** `PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate`.
- **The format, as documented:** the FEN is the position *before the opponent's move*; the first UCI move in `Moves` is that opponent move, and the puzzle is presented after it; the player's solution starts with the second move. Every player move is an "only move" (anything else is considerably worse), except that on a mate in one any checkmate wins.
- **The file is pzstd-framed:** every zstd frame is preceded by a skippable frame holding its size. Node's streaming zstd decoder stops at the first skippable frame ("Unknown frame descriptor"), so the script reads frame by frame. It also takes a plain `.csv`.
- **The game never contacts Lichess.** The subset is a file in `src/`, precached like every other file.

### The subset (`tools/make-puzzles.mjs` → `src/puzzles.txt`)

- **Size: 3,000 puzzles:** 290 KB as text, 133 KB over the wire (gzip), about 44 bytes a puzzle. See "Performance" for why this size.
- **Quality filters,** on every puzzle in the file:
  - **rating confident:** RatingDeviation ≤ 90;
  - **liked and proven:** Popularity ≥ 85 and NbPlays ≥ 500;
  - **suits a phone:** at most 3 moves to find (Moves ≤ 6), so no `veryLong` lines;
  - **a clear goal:** no `equality` puzzles ("hold the draw" is a different task from "find the win", and mixing them makes the goal line ambiguous). That leaves mates (`mate`, `mateIn1`–`mateIn3`) and winning lines (`crushing`, `advantage`).
- **Validated with the app's own rules core** (`src/chess.js`): the FEN loads, the first move is legal for the side to move, every following move is legal, nothing on the way is a draw by the app's automatic rules (a FEN with a high halfmove clock can hit the fifty-move rule mid-line), a mate puzzle's last move checkmates (and only a mate puzzle's does), and mate in N takes N moves. Anything that fails is dropped and counted. On the November 2026 file, of the 2,135,198 puzzles that pass the filters, every one the selection reached was sound (none dropped); the test fixture's deliberately broken rows show the checks work.
- **Spread over ratings, weighted toward where players are:** bands of 100 points from 400 to 2,900, each with a quota: full weight from 700 to 2,000, 60% for 500–600 and 2,100–2,300, 30% for 400 and 2,400–2,600, 15% above. The database itself has few puzzles below 600.
- **Spread over themes inside each band:** picks go round a cycle of the 13 practice themes (below) and three "any theme" turns, each taking the best remaining puzzle with that theme. Rare themes (skewer is 2% of the database) get as many turns as common ones, so theme practice has enough to work with at every level.
- **"Best"** is Popularity plus 5 × log10(NbPlays), ties broken by PuzzleId. The selection has no randomness, so the same download always gives the same file.
- **Daily puzzles:** 365 of the selected puzzles are ones Lichess featured as its daily puzzle (`DailyDate`), rated 1,000–2,000: the nearest to each of 365 evenly spaced ratings in that range. Lichess's own daily puzzles sit mostly at 1,700–1,900 (only about 35 of the 1,335 that pass the filters are below 1,600), so in practice the puzzle of the day is a stretch for most players. That was kept rather than faked: hints are there, and a daily done with help still counts as done. They're flagged in the file and drawn from in Lichess's date order.
- **What's kept per puzzle:** id, FEN, moves, rating, the themes the app uses (as one-character codes from a table in the file's header) and the opening family from `OpeningTags` (as an index into a table of names). Game URLs, deviations, play counts and popularity are left out.
- **Rebuilding** from a newer download is one command (README, "Dev-only tools"). `--count` changes the size.

### What counts as solving

- **A move is right if:**
  1. it's the puzzle's move; or
  2. it checkmates (any mate, at any point in the line: on a mate in one there can be several, and an early mate beats the line); or
  3. the engine finds it as good as the puzzle's move. This is checked only for moves that are neither of the above, in the worker. **As good** means:
     - in a puzzle that ends in mate: it still forces mate in no more moves than the line has left;
     - otherwise: the solver's win chance after it is within 0.04 of the win chance after the puzzle's move (the "Excellent" margin of §19, about 0.2 pawns in a level game), both scored by the same search; and the engine sees the puzzle's own move as clearly winning, so it understands the position well enough to judge (see "Search budget" for why this condition is there).
- **What happens next:**
  - **The puzzle's move:** the opponent's reply from the line plays, or the puzzle is solved if the line is done.
  - **A checkmate:** solved.
  - **As good, on the line's last move:** solved ("Excellent").
  - **As good, earlier in the line:** not failed. The move is taken back with "That works too, but the puzzle has another line. Try again." The line can't continue from a different move, and following it with engine replies would turn a puzzle into an engine game. By the database's own construction (every player move is an only move, checked by Stockfish at 40 million nodes), this case should be close to non-existent; when it does happen it's more likely this engine's horizon than a real second solution, so taking it back without a penalty is the safe answer.
  - **Anything else:** wrong. The verdict names how much worse it is, with §19's categories: Missed chance (×, when the puzzle had a mate and the move gives it up), Blunder (a drop of 0.30 or more), Mistake (0.20) or Inaccuracy (anything less that isn't as good). The move stays on the board for a moment, then it's taken back and you can try again.
- **The engine check never blocks a tap or acts on the wrong position.** It's an ordinary request to the existing engine worker (which has nothing else to do in a puzzle), with the request's puzzle and ply checked on return, as §11's stale-reply guard does. The watchdog applies: if no verdict arrives in time, the move is judged wrong, as the database's "only moves" guarantee says it almost certainly is. While it's checking, the status reads "Checking…" and the board waits.
- **Search budget: 100,000 nodes or 0.5 s per search** (`PUZZLE` in `src/engine.js`), two searches per judged move. Chosen by measuring the rule on the shipped set in Node: 300 puzzles, every solver move (703), and for each the three most plausible other moves (checks and captures first; 2,091 in all):
  - **every mate in the lines was found** (312 of 312), at 50,000 nodes too;
  - **the first version of the rule accepted 11 of the 2,091** (without the "sees" condition below). In each, the engine couldn't see the puzzle's combination: it scored the puzzle's own move at up to −4.4 pawns and preferred something else. That's this engine's horizon, not a second solution;
  - **so the engine only vouches for a move when it sees the puzzle's own move as clearly winning** (a win chance of 0.5 or more, about +3 pawns; `SEES` in `src/puzzle.js`). With that, **0 of the 2,091 were accepted**, at both budgets. Mate lines don't need it: a forced mate found by the search is a proof;
  - **it sees the point in about half the winning lines** (315 of 612 steps; 141 of 245 last moves). In the other half, a different move is judged wrong, which is what the database says anyway;
  - **time:** 90 ms per search at the median and 127 ms at the 95th percentile in Node (167 ms at worst), so a verdict is normally under 0.3 s.

### Difficulty and progress

- **A puzzle rating for the player,** Glicko (Glickman's original system), with each first attempt as a game against the puzzle at the puzzle's rating (puzzle deviation taken as 80). It starts at 1,200 with a deviation of 250, so it finds its level within about ten puzzles, and shows a "?" until then (while the deviation is above 110). A deviation of 350 was tried first: one missed puzzle at the start cost 233 points, which is a discouraging first experience; at 250 it's about 155, and a first solve gains about 90. The deviation never drops below 60, so the rating keeps moving.
- **Only a puzzle's first attempt counts.** Retries and repeats are unrated.
- **How the result is scored:**

  | | Rating | Streak |
  |---|---|---|
  | Solved, no help | a win | +1 |
  | Solved after the first hint (the nudge) | half a win | unchanged |
  | Solved after the piece or the move was shown | a loss | reset |
  | A wrong move (counted the moment it's played; you can still finish) | a loss | reset |
  | Solution shown | a loss | reset |
  | Next before finishing, after a move or a hint | a loss | reset |
  | Next before touching it | nothing | nothing |
  | "That works too" taken back | nothing | nothing |

- **Choosing the next puzzle:** the target is your rating plus the difficulty offset: **Easier −300, Normal −100, Harder +100.** By the Glicko expectation, those are about 85%, 64% and 36% to solve: Normal is set to succeed more often than not, because a casual player who fails half their puzzles stops playing. It picks at random among unseen puzzles (in the chosen theme) within 75 points of the target, widening the window until something is found. Once every puzzle in reach has been seen, repeats come back, unrated.
- **Theme practice:** Any, Mate in 1, Mate in 2, Mate in 3, Fork, Pin, Skewer, Discovered attack, Hanging piece, Sacrifice, Back-rank mate, Promotion, Endgame, Opening (puzzles from the first 20 moves, the ones Lichess tags with an opening). It's a native picker on Home.
- **Streak:** clean solves in a row, with your best. Shown on Home and after each puzzle.
- **Puzzle of the day:** the same puzzle for everyone on a given date (from the daily pool, in order, repeating yearly), with a tick once done and a count of days in a row. A reason to open the app daily that doesn't depend on rating.
- **After solving:** the bubble names the puzzle's themes and opening ("Fork · Italian Game"), and the status shows the rating change ("Solved +14").

### Help

- **Hint** (the Hint key) goes one step further each press:
  1. **a nudge:** the puzzle's main idea in words, from its most specific theme ("Look for a fork: one piece attacking two."), or the goal for mates ("There's a forced mate.");
  2. **the piece:** the square of the piece to move is highlighted;
  3. **the move:** the hint arrow, as in games.
  
  Steps 2 and 3 are for the current move; the next move starts again from the piece. Each step is announced.
- **Solution** (in Resign's place) plays the rest of the line, one move at a time. Counted as a loss.
- **Retry** (Solution's place once the puzzle is over) starts the same puzzle again, unrated.
- **Next** (in Undo's place) goes straight to the next puzzle. It's the key you press most, so it's last in the bar, nearest the thumb, and it's highlighted once a puzzle is over.
- **Plan** works as in games: drawing arrows is how people calculate.
- **Undo isn't offered:** a wrong move is taken back by itself, and taking back a right move would just replay the line.

### The flow

- **Start:** Home has a third tab, **Puzzles**: your rating, streak and puzzles solved; the puzzle of the day; the theme picker; Easier/Normal/Harder in the colour control's place; and **Start** (or **Continue** with a puzzle in progress). One tap from Home to the board.
- **On the board:**
  - **Orientation:** always from the solver's side. Flip works for a look from the other side and resets with the next puzzle (it doesn't touch the game's Flip setting).
  - **What just happened:** the puzzle opens on the position before the opponent's move, and that move is played a moment later (`LOOK.puzzle.firstMove`), with its sound and the last-move highlight. It's announced: "Puzzle, rated 1,450. Black played queen takes d4. White to play: mate in 2."
  - **The goal** stays on the feedback line's right side ("Mate in 2", "Find the win"), with the colour to play on its left until your first move ("White to play"); the status says "Your move".
  - **Each move's verdict** is on the feedback line (§20's line, its room kept for the whole puzzle): your move, the category's icon and name ("Qh7+ ★ Best move", "Nf3 ? Mistake"), with the target square tinted green or red. The opponent's reply follows after `LOOK.puzzle.reply`. VoiceOver hears "You played queen to h7, check. Best move. Black played king to f8. Your move."
  - **The result:** "Solved" or "Missed" on the line, with the rating change in the status; a mate ends with the king falling over, as in games.
  - **What's next:** **Next** is highlighted. Tapping it loads the next puzzle at once (no sheet, no confirmation).
- **The top panel** is the puzzle: the opponent's king, "Puzzle", the rating chip. **The bottom panel** is you.
- **Sound and motion,** within the existing look: a right move lands with a soft rising two-note chime and a green tint (and in 3D, a ring on the board plane); a wrong one with a low knock and a red tint before it slides back; solving plays the winning chime. With reduced motion, nothing moves except the pieces, which land at once (as in games); the tints and sounds stay. Timings are in `LOOK.puzzle`.

### Saves

- **Two new keys,** both envelope schema 1. Code from before this release never reads them.
  - **`neutrochess:v1:puzzle`: the puzzle in progress,** saved after every step, with the same revision and tab guard as the game (§11.4): a stale tab adopts the newer puzzle instead of overwriting it. It holds the whole puzzle (FEN, line, rating, themes), so a puzzle in progress resumes even if a later build drops it from the set. A move still waiting for the engine's verdict isn't saved: after an interruption you play it again.
  - **`neutrochess:v1:puzzles`: progress,** a map of first attempts by puzzle id (time, score, the puzzle's rating) plus a map of daily results by date. The rating, the streak and the days in a row are all *computed* from it, so two tabs' attempts merge (as records do) and nothing derived can disagree with them. It's bounded by the number of distinct puzzles, so it needs no cap: 3,000 attempts are about 100 KB.
- **The game key is never touched by puzzles.** A game in progress against the computer or between two players stays saved while you solve, and comes back with **Back to game**. The schema-2 two-player rule (§21) is unchanged.
- **New settings fields:** `mode` can now be `'puzzle'` (the Home tab, and what to resume at launch), `pdiff` and `ptheme`. Older code keeps settings as a spread object and writes every field back, so it keeps them; and it reads `mode: 'puzzle'` as "not two-player", which opens the Computer tab.
- **Launching** with `mode: 'puzzle'` resumes the puzzle in progress exactly where it was (an opponent move that was due plays again), or opens Home on the Puzzles tab. Closing Home sets `mode` to whatever is then on screen, so a launch always comes back to what you were last doing.
- **Updates** never interrupt a puzzle in progress: a waiting update is applied between puzzles, after **Next** has saved the next puzzle, so the reload opens straight onto it.

### Performance

- **Download: +143 KB over the wire.** The set is 133 KB (gzip) and the code 14 KB (`app.js` +6.7 KB, the new `puzzle.js` 5.4 KB, the rest under 1 KB each). The first install goes from 448 KB to 591 KB (every precached file, gzip; WebP as is).
  - **That breaks §15's 500 KB first-install budget, on purpose.** The budget was set for the 3D assets, against the 51 KB first release. 143 KB is about a tenth of a second on a 4G connection, once, and the alternatives are worse: 2,000 puzzles would have fitted (just), but theme practice would then have 5–10 puzzles per theme near a given rating; and downloading puzzles on first use breaks "works offline straight away".
  - **The offline cache** holds 290 KB more as stored (uncompressed), about 1 MB in all. WebKit's per-site quota was about 1 GB before Safari 17 and is up to about 60% of the disk since, and a Home Screen web app gets the same quota as Safari ([WebKit, "Updates to Storage Policy"](https://webkit.org/?p=14403); [MDN, storage quotas](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). So size isn't the limit here; eviction is (WebKit deletes a whole site's data, least recently used first), and that was already true before puzzles.
  - **localStorage:** progress is about 35 bytes per puzzle tried, so about 100 KB after all 3,000, against the 5 MB a site gets.
- **Loading the set:** `puzzles.txt` is fetched (from the offline cache) and parsed 300 ms after the Puzzles tab is shown, not at launch. Start waits for it if it isn't there yet (it normally is), so the board never shows an empty position. Choosing a puzzle filters 3,000 small objects. Resuming a puzzle in progress doesn't need the file at all.
- **The engine:** only the "as good" check, in the worker, never on the main thread. Everything else is the rules core on one position, as in games.
- **Measured in browsers:** see VERIFICATION.md, "Puzzles".

### Alternatives rejected

- **Puzzles in the game key** (a third mode next to two-player). It would discard the game in progress for every puzzle, and older code would read a puzzle as a solo game. A separate key costs nothing.
- **Following an alternative with engine replies** (above). It's an engine game, not a puzzle, for a case the database construction rules out.
- **Accepting every engine-approved alternative as solved, at any point.** This engine is far weaker than the one that built the database; when they disagree, it's more often this one that's wrong.
- **Ignoring alternatives entirely** (Lichess's own rule: the line or a mate). It's almost always right here, but the brief asks that a move as good isn't failed, and the check is cheap.
- **A bigger set** (all 2.5 million that pass the filters, or 10,000+). Every puzzle in the set is downloaded on first install, even by players who never open puzzles. 3,000 is weeks of daily play at any level; a larger, downloadable set is in README "Next".
- **Downloading puzzles on first use instead of precaching them.** Then puzzles wouldn't work offline for anyone who hadn't opened them while online.
- **A separate puzzle screen with its own board.** Two board renderers (§16) are already enough; puzzles reuse the game screen, both views, every input path and plan mode.
- **Elo with a fixed K.** It adapts too slowly at first and too much later; Glicko's deviation does both, in a few lines.
- **Limiting hints, or a timer.** Both punish learners (§6). Hints cost rating instead, in proportion to how much they give away.
- **Showing the puzzle's themes before it's solved.** The theme is the nudge, so it's the first hint instead.

## 23. Home and the navigation around it

- **Asked for:** players said Home was hard to navigate and looked machine-made. Redesign Home and the navigation around it so it's easy to use and looks made for this game, without losing or slowing any feature, changing gameplay, or breaking saved data. Written after a diagnosis on the shipped build and before the code; the measured parts (screenshots, tap counts, tests) were filled in at the end.

### Diagnosis (the shipped build, in Playwright's WebKit at SE, 393×852 and Pro Max: `review/home/before/`)

- **One long form.** Three tabs swapped the content, the opponent list scrolled in the middle, and a fixed footer (move feedback, White/Random/Black, Play) took 212 px of an SE's 667 (32%) and 246 px of a 393×852 (29%). Measured: an SE showed 3 of the 8 opponents in full, a 393×852 4, and a Pro Max 6; on the first two the next one was cut off behind the footer, with nothing to say the list scrolls.
- **Play didn't say what it would start,** and in the list no opponent looked chosen unless it was in view.
- **A choice looked like keyboard focus.** Chosen opponents, tabs and colours were all a 2 px amber outline, and the focus ring was a 3 px amber outline. The mode tabs and the colour control were the same component, so "where am I" and "what have I picked" looked identical.
- **Everything had the same weight.** Every element was the same dark rounded card; every opponent row had the same layout, a wrapping two-line description, and "Beaten ✓" plus "5W 0D 1L"; an uppercase tracked label; a settings switch with a long sentence; amber pills. Nothing led the eye, and nothing looked like the 3D board waiting behind it.
- **"Back to game" was a pill in the brand's row,** so the most likely action when Home is opened from a game looked like a header ornament.
- **Settings and progress were scattered.** Sound, view and board lived only in the in-game Options sheet, so on a first launch there was **no way to reach settings at all** until a game was started. Records were on the opponent list, puzzle stats on the Puzzles tab, the head-to-head only after typing both names.
- **Large text did nothing.** Every size was in px, so iOS's text size setting never reached Home (WebKit, 28 px root: pixel-identical screenshots).

### Benchmarks

I couldn't install apps here; I read what the makers and reviewers publish.

- **Chess.com (iOS/Android, v4 onwards):** a bottom navigation bar that is always visible; Home is "shortcuts to features and your stats"; a bot game is **Play Bots** on Home, then a scrolling bot list, then colour "just above the Play button". Takeaway: what's in progress and your stats belong on the first screen, and the colour is chosen next to the start button. ([v4 announcement](https://www.chess.com/news/view/chesscom-v4-ios-android), [Play bots help](https://support.chess.com/en/articles/8614091-how-can-i-play-against-the-chess-com-bots))
- **Lichess mobile:** sections grouped by a nav bar (home/play, learn, profile), a customisable home, and a puzzle of the day surfaced outside the puzzle screen. A design critique counted "twelve various ways to launch a game" on its home: a warning against too many entry points. ([Pratt IXD critique, 2024](https://ixd.prattsi.org/2024/09/design-critique-lichess-ios-app/), [changelog, May 2026](https://lichess.org/forum/lichess-feedback/lichess-changelog-may-2026))
- **Apple's Human Interface Guidelines** (platform convention rather than a game): tabs switch between peer sections of the same level; selection follows focus in a tab bar or segmented control; back buttons name where they go.

Nothing is copied: no layout, artwork, wording or colour from either app.

### Navigation model

**One Home screen, in three parts, top to bottom, plus two screens of its own:**

1. **In progress:** a card per thing you can go back to (the game, the puzzle, or both), each showing the actual position on a small board. The one on screen comes first. One tap goes back.
2. **The table:** three seats, **Computer**, **Two players** and **Puzzles**, as tabs. Each panel has everything that mode needs, visible at once: all eight opponents as a line-up, with the chosen one's nameplate; the two names; the puzzle rating and today's puzzle.
3. **The start button,** always in reach at the bottom, saying exactly what it starts and with what: "Play Marco as White · Move feedback off", "Play Alice v Bob · Alice plays White · the board turns", "Start a puzzle · Normal · any theme".

**Records** and **Settings** are screens of their own, from two labelled buttons in Home's header. They slide in from the side over Home, or, from the in-game **Options** sheet, straight over the game; their back button says where it goes ("Home" or "Game").

**The game, Home and Options:** Home is a screen over the game, as before. Options keeps everything about this game (Flip, Turn the board, Share, Game report) and the settings, and gains **Home** and **Records** at the top. **Settings is one list:** the same element moves between the Options sheet and the Settings screen, so the two can never disagree and every id, test and label stays the same.

**Leaving the board settles it.** Opening Home, Records or Settings while a two-player board is about to turn, or turning, finishes the turn at once (the turn itself is §21's). Found by the flow tests: otherwise you came back to a board still turning, and the first tap was aimed at a square that was moving.

**Why tabs, and not a hub with a screen per mode.** I sketched both and counted taps on every common path (table below). A hub (Continue, three mode cards, Records, Settings) reads beautifully, but every mode is then one level down: from a two-player or puzzle setup, a new game against a different opponent goes from 3 taps to 4, and switching between Two players and Puzzles from 2 to 3. Embedding the computer setup in the hub fixed that only by making the hub the old long form again. Tabs keep every mode one tap from every other, which is what made the old Home fast; what was wrong was what was inside them and how it looked.

### Visual direction: the same room as the board

- **Warm charcoal room, lacquered trays, brass.** Home has the game's background (a pool of light from above), and its panels are the game's lacquered trays. **Brass** (the amber of the pieces' beads) is used for exactly two things: the start button, and whatever is chosen.
- **A choice is a brass plate; focus is an ivory ring.** The chosen opponent's name sits on a brass plate and its portrait gets a brass ring; the chosen colour, difficulty and view are brass-filled, and the chosen board gets the portraits' ring and name plate. Focus everywhere is a 3 px ivory outline (was amber). They differ in shape, fill and colour, so neither depends on colour alone and they can't be confused. The tabs say "you are here" differently again: a lit seat with a brass bar at its foot.
- **Imagery from the game itself.** The Continue card is the real position on a small board in your board's colours, with the 3D view's ray-traced pieces (the 2D view's vector pieces in 2D). The seats are the chosen opponent's portrait, the two kings, and a knight with the "best move" star. The colour buttons show the kings.
- **The opponents are characters, not rows.** All eight portraits in a 4 × 2 line-up in order of strength (fewer columns with large text), a small tick on the ones you've beaten. The chosen one gets a **nameplate**, the same tray as the opponent's panel in a game: name, level and rating, eight pips for strength, their style in one line, and your record in words.
- **Type.** Display type is the system serif (New York on iPhone; Charter on the Linux machine the screenshots come from), like a chess book's headings: the wordmark, names, titles and the rating. Everything else stays SF. Sizes are in em from one root, so **Home, Records, Settings and the sheets follow the iPhone's text size** (`font: -apple-system-body`, on iOS only), capped at 30 px so the largest sizes still lay out; the game screen keeps its fixed sizes. With large text, the line-up and the seats reflow to fewer columns and the name fields put their label above the field, so nothing has to be cut or squeezed. Layouts aren't tuned to one font: the tests also run with GitHub's wider fallback fonts (`tools/runner-fonts.conf`), after that difference broke the first deploy (VERIFICATION.md).
- **Words.** Short and specific: "You play", "Move feedback: rates your moves as you play", "The player to move sits at the bottom". The opponents' descriptions now share one voice, how they play in two short sentences ("Brand new to chess. Leaves pieces hanging.", "The house engine. Full strength, every move."); their spoken lines in the game were already consistent and are unchanged. The long puzzle rules are behind **How your rating changes** (a native disclosure).
- **Motion and sound.** Home still rises over the game; Records and Settings come in from the side (0.3 s, `transform` only), and both are instant with reduced motion. No idle animation and no new sounds: Home is quiet, the board is where things happen.
- **Kept:** the warm charcoal, the amber accent, the eight characters, the three boards, the 2D view. **Changed:** amber as an outline for selection (now a fill) and for focus (now ivory). **Home is one design in both views,** with each view's pieces in its pictures: §16 keeps the first release's game screen for 2D, but navigation isn't part of the board's design, and two Homes would double every test.

### Mock-ups (settled before building; the screenshots in `review/home/after/` are the result)

```
Home, a game in progress (393×852)          Options (in a game)
┌─────────────────────────────────────┐     ┌─────────────────────────────────────┐
│ ♞ NeutroChess        🏆Records ⚙Settings│     │ Options                             │
│ ┌───┐ Your game                       │     │ [⌂ Home           ] [🏆 Records     ]│
│ │▦▦▦│ against Marco            ( ▶ )  │     │   New game, puzzles    Your results │
│ └───┘ Move 4 · Your move              │     │ This game                           │
│ [ ☺ Computer ][ ♔♚ Two players ][ ♞★ Puzzles ]│ │ Flip board                          │
│      ▔▔▔▔                              │     │ Share game (PGN)                    │
│  (Pip)✓ (Rosa)✓ ((Marco)) (Priya)✓     │     │ Game report                         │
│  (Tomasz)✓ (Aiko) (Dr. Ofori) (Neutro) │     │ Settings                            │
│ ┌─────────────────────────────────┐  │     │ Sound                         (○ )  │
│ │(☺) Marco  [Level 3 · 600]        │  │     │ Show legal moves              ( ●)  │
│ │    Attacks early. Forgets to …   │  │     │ View                     [3D] 2D    │
│ │    ■■■□□□□□  1 loss              │  │     │ Board          [Sage] Walnut Slate  │
│ └─────────────────────────────────┘  │     │ About & licences                    │
│ You play  [♔ White] ◐ Random  ♚ Black │     │ [            Close             ]    │
│ Move feedback                  (○ )  │     └─────────────────────────────────────┘
│ [   Play Marco as White           ]  │
│ [   Move feedback off             ]  │     Records (from Home or Options)
└─────────────────────────────────────┘     ‹ Home
                                            Records
Two players tab                             Against the computer   11 games, 8 wins.
┌ Player 1 [Alice          ] ┐                 Opponent        W  D  L
│     v                      │                 (☺) Pip  Level 1 · 200 · beaten   5  0  1
│ Player 2 [Bob            ] │                 …
│ Alice 1 · Bob 1 · 1 draw   │             Puzzles   1,405  Streak 4 · Best 4 · Solved 11
└────────────────────────────┘             Two players   Alice 1 · Bob 1 · 1 draw
Alice plays [♔ White] ◐ Random ♚ Black
Turn the board                  ( ●)
[ Play Alice v Bob · Alice plays White · the board turns ]
```

### Every control, old place → new place

| Before | After |
|---|---|
| Brand and title | Home's header (serif wordmark and the knight) |
| **Back to game** / **Back to puzzle** pill | **In progress** cards at the top of every tab: the game (`#continue-game`) and the puzzle (`#continue-puzzle`), with the position, who, and whose move; a finished game is "Last game" |
| Tabs Computer / Two players / Puzzles (`#mode-pick`, radios) | The same three, as seats (`#mode-pick`, now `tablist`/`tab`, arrow keys); remembered as before (`settings.mode`) |
| Opponent list: name, level, rating, description, record, Beaten ✓ | Line-up of 8 portraits (`#opponents .opp-card`, radios, arrow keys) with a tick for beaten; the chosen one's **nameplate**: name, level, rating, strength pips, description, record; **Records** has every record |
| Move feedback switch (footer) | Computer panel (`#home-feedback`), and named on the start button |
| White / Random / Black (footer) | "You play" in the Computer panel, "Alice plays" in the Two players panel: one control (`#color-pick`) and one remembered choice, as before; named on the start button |
| **Play** / **Start** / **Continue** (footer) | The start button (`#play`), naming what it starts and with what |
| Two players: names, head-to-head, Turn the board, help | Two players panel, same ids; help shortened; every pair's head-to-head also in **Records** |
| Puzzles: rating, streak, best, solved | Puzzles panel, and **Records** (with days in a row) |
| Puzzle of the day, Theme, Easier/Normal/Harder | Puzzles panel (same ids); difficulty and theme named on the start button |
| Puzzle rules paragraph | **How your rating changes** (disclosure) |
| Options → **New game** | Options → **Home** (`#opt-home`), on the tab for what's on screen, as before |
| — | Options → **Records** (`#opt-records`) |
| Options: Flip, Turn the board, Share, Game report | Options, under **This game** (unchanged) |
| Options: Sound, Show legal moves, View, Board, Update ready, About | Options, under **Settings**, **and** Home → **Settings**: one list, moved between them; the update dot also shows on Home's Settings button |
| Result card: Rematch, Review, Share, New opponent / New game | Unchanged (New opponent opens Home on the Computer tab) |

### Tap counts, before and after

From launch with nothing in progress, Home opens on the tab you used last, as it always has; with a game or puzzle in progress the app opens on the board (0 taps, unchanged). "From a game" starts on the board.

| Path | Before | After |
|---|---|---|
| Resume a game, from Home | 1 (Back to game) | 1 (the game's card) |
| Resume a puzzle, from Home over a game | 2 (Puzzles, Continue) | **1** (the puzzle's card) |
| Back to a game, from a puzzle | 3 (Options, New game, Back to game) | 3 (Options, Home, the game's card) |
| Rematch the last opponent | 1 from the result card; 1 at launch (Play) | 1; 1 |
| Today's puzzle, from launch | 2 (Puzzles, Puzzle of the day); 1 on the Puzzles tab | 2; 1 |
| Today's puzzle, from a game | 4 (Options, New game, Puzzles, Puzzle of the day) | 4 (Options, Home, Puzzles, Puzzle of the day) |
| New game against a chosen opponent | 2 at launch; 5 from a game in progress (Options, New game, opponent, Play, confirm); 3 from the result card | 2; 5; 3 |
| Two-player game / a puzzle, from the Computer tab | 2 | 2 |
| Change colour or feedback, then play | +1 each | +1 each |
| A setting (sound, view, board), from launch | **impossible before a game** | **2** (Settings, the setting) |
| A setting, from a game | 2 (Options, the setting) | 2 |
| All your records | records on the list (scrolling); puzzle stats 1 tap; head-to-head only by typing both names | **1** (Records) from Home; **2** (Options, Records) from a game |

Nothing is slower. The e2e tests walk these paths with these taps (`home.spec.js`, `puzzles.spec.js`, `game.spec.js`).

### Saved data

Nothing new is stored. Settings keep every field and its shape (`mode` is still the remembered tab; `opp`, `color`, `feedback`, `names`, `turn`, `pdiff`, `ptheme`, `sound`, `legal`, `theme`, `flip`), `view` keeps its key, and games, puzzles, records and two-player records are read exactly as before. The schema-2 two-player rule and the tab guards are untouched (no store code changed). A test loads settings written by the previous release and checks that every choice shows and that the file is written back with the same fields.

### Alternatives rejected

- **A hub with a screen per mode** (above): one more tap on two common paths.
- **A bottom tab bar** (Computer, Two players, Puzzles, Records, Settings): the most iPhone-like, but it adds a second permanent bar under the start button (about 19% of a 393×852 screen together), and Home would end in a bar of keys just like the game screen's, for a different purpose.
- **Sheets** for each mode's setup over a menu: every setup would be a modal over a modal (Home is already over the game), and VoiceOver users would lose their place twice.
- **A horizontal carousel of opponents:** one at a time looks rich, but hides seven of eight, the same problem as the cut-off list.
- **Records and stats beside every opponent:** the clutter the brief named. The line-up shows only who you've beaten; the numbers are on the nameplate and in Records.
- **One-tap quick starts on every mode** (Play with Alice and Bob, Next puzzle) on a hub: duplicates of the start button, and each would need the mode's choices repeated beside it.
- **A new display font file:** the system serif costs nothing and is New York on iPhone; a downloaded face would add weight and a licence.
- **Settings only in the Settings screen:** changing view or board mid-game would go from 2 taps to 4.

### After the first release: what the iPhone showed

Screenshots from an iPhone (393×852, 2D, a game against Neutro and a puzzle both in progress) showed problems the review screenshots hadn't caught, mostly because no review moment had both cards and the Computer tab together. That moment is now `17-2d-home-both-in-progress` in `review/home/after/`, with the 2D Options sheet as `18`.

- **"Records" and "Settings" read as one phrase.** The two labels were 6 px apart. Each tool now has 7 px each side and 4 px between them.
- **The thumbnails had a brown frame inside a brass ring,** and in 2D the pieces filled about half their squares. Now one thin dark rim and a soft shadow, and in 2D the pieces fill their squares. The card's brass edge and button already say which card is first.
- **Brass had a hard 2 px lip under it** (the resume button, the chosen segment). On a circle it looked like a misprinted shadow. Now a soft shadow, the same as the other raised things.
- **The tab bar's brass bar was half off the bottom of the lit seat.** It's now a short bar inside it.
- **The black king and knight on the tab icons were dark on dark.** Puzzles now shows a white knight. In Two players (and on Black in "You play") the black king has a thin ivory edge.
- **The nameplate repeated the portrait that's ringed right above it.** It's text only now: name, level, description and record, over the full width. Its description is balanced, so it never ends on one word.
- **"You play" sat right above the start button, as if it were its label.** With both cards showing, the colour choice is below the fold at 393×852. It would only fit by cutting something people use, so the page scrolls, as it did. What changed is the edge: the fade above the button went from 18 px to 36 px, so whatever is cut off dissolves and reads as "more below". The page also ends 40 px lower, so the last row scrolls clear of the fade.
- **In Options, Home's "New game, puzzles" wrapped and Records' line didn't,** so the two titles sat at different heights. Home now says "Games & puzzles", which fits on one line on an SE.
- **The chosen board was a brass slab round one tile and its name,** next to two bare tiles. It now gets the same ring and name plate as the chosen opponent.
- **Every list had a line under its last row,** right above the next heading or Close. The last row has none now.
- **"against Neutro" as a title** started in lower case in large serif type. The card now says **You v Neutro**, like two-player games ("Ada v Ben"). VoiceOver still reads "Continue your game against Neutro".

## 24. Story mode: the club ladder

- **Asked for:** a Story mode. A run of steadily harder opponents, ending in a boss battle against Neutro, played with no help. The ladder, the rules for moving up, the boss's strength, the story and how it's shown were left to me. Normal games, the eight levels and their calibration, pass-and-play, puzzles, review and records keep working as they did.
- **Settled here first, then built.** Where this section says "measured", the numbers come from `tools/calibrate.mjs`, the same tool and method as §12.

### The ladder

Every chess club has a ladder: a board of name plates, and you move up by beating the player one rung above you. The story is that ladder, at a club with three rooms.

| Rung | Opponent | Strength setting | Label | Room (chapter) |
|---|---|---|---|---|
| 1 | Pip | level 1 | 200 | I. The front room |
| 2 | Rosa | level 2 | 400 | I |
| 3 | Marco | level 3 | 600 | I |
| 4 | Priya | level 4 | 800 | I |
| 5 | Tomasz | level 5 | 1100 | II. The long tables |
| 6 | Aiko | level 6 | 1500 | II |
| 7 | **Ines**, the club captain (Story only) | `captain` | 1750 | II |
| 8 | Dr. Ofori | level 7 | 2000 | III. The back room |
| 9 | **Emil**, the club champion (Story only) | `champion` | 2250 | III |
| 10 | **Neutro** (the boss) | level 8, unchanged | 2400 | III |

- **Why two new rungs, and why there.** §12 measured the steps between the top three levels at about 550 points each (Aiko ≈ 1450, Dr. Ofori ≈ 2000, Neutro ≈ 2590 on the Stockfish scale) and listed "the step into the strong levels may be too steep" as its main doubt. In a ladder you must beat each rung to go on, so a 550-point step is a wall: a player who has just beaten Aiko scores about 4% against Dr. Ofori. The captain and the champion halve those two steps.
- **Why none lower down.** The bottom steps look big in bot-against-bot matches, but §12 notes those overstate what a human feels, and the tactical-awareness ramp (mate-in-one, free queen) climbs smoothly. A human improving through levels 1–6 finds each one a little harder, not a wall.
- **They're Story only.** The new settings live in `STORY_LEVELS` in `src/engine.js`, made from the same knobs as the eight levels (depth, nodes, temperature, top-K, tunnel vision). `LEVELS` is unchanged, Home still shows eight opponents, and a test pins the eight levels to their §12 values.
- **The new characters** are drawn in the same SVG portrait system as the other eight (same frame, face, shading and palette rules), so the ten read as one set. Ines: ponytail with a brass hair tie, red top. Emil: swept-back hair, grey at the temples, dark turtleneck. They have voices of their own (`lines` in `src/opponents.js`), like the others.

### Calibration of the two new rungs (measured)

*These are the house engine's settings. §33 retuned both rungs on Stockfish against these, and measured the new steps.*

Same method and tool as §12: matches of 16–20 games over 8–10 openings with colours alternated, and Stockfish 16's `UCI_Elo` at 1 s a move as the anchor.

**The captain** (`captain`: depth 7, 130k nodes, temperature 25, top 3, tunnel vision 1.2%), labelled **1750**:

| Match | Result | Reading |
|---|---|---|
| Captain v L6 Aiko | 80% (+16 −4) | 240 above Aiko (≈ 1450): ≈ 1690 |
| Captain v L7 Dr. Ofori | 25% (+5 −15) | 190 below Dr. Ofori (≈ 2000): ≈ 1810 |
| Captain v Stockfish `UCI_Elo` 1750 | 53% (+8 =1 −7) | ≈ 1770 |

**The champion** (`champion`: 450k nodes, temperature 10, top 2, tunnel vision 0.4%, capped at 5 s a move), labelled **2250**:

| Match | Result | Reading |
|---|---|---|
| Champion v L7 Dr. Ofori | 88% (+17 =1 −2) | 340 above Dr. Ofori: ≈ 2340 |
| Champion v L8 Neutro | 31% (+3 =4 −9) | 140 below Neutro (≈ 2590): ≈ 2450 |
| Champion v Stockfish `UCI_Elo` 2250 | 56% (+9 −7) | ≈ 2295 |

**And one §12 never measured:** L8 Neutro v L7 Dr. Ofori directly, 100% (+16). Sixteen straight wins can't size a gap, only bound it: at least about 300 points, consistent with §12's ≈ 590 from the anchors.

- **The steps, on the Stockfish scale §12 uses:** Aiko ≈ 1450, the captain ≈ 1770 (+320), Dr. Ofori ≈ 2000 (+230), the champion ≈ 2295 (+295), Neutro ≈ 2590 (+295). The two 550–590-point walls become four steps of 230–320. A player who has just beaten the rung below scores about 14% against the next at 320 points, against 3–4% at 550–590: still a real step, no longer a wall.
- **Labels** follow the Stockfish anchor, as §12's do for levels 5–8, rounded down: 1750 for ≈ 1770, and 2250 for ≈ 2295, which also keeps the labels' steps even (2000, 2250, 2400 for Neutro's conservative 2400).
- **Both sit where they should in direct matches too:** each beats the rung below (80%, 88%) and loses to the rung above (25%, 31%).
- **Noise:** 16–20 games leave about ±150–170 points of doubt either way, as in §12. Some of these matches ran side by side on the same four cores. The two new settings and Neutro are limited by nodes, not time, at these speeds, so only Stockfish's 1 s a move could have been squeezed. That would flatter the anchors slightly, by an amount I can't measure here.
- **A setting I tried and rejected:** a weaker champion (300k nodes, temperature 15, top 3, tunnel vision 0.6%) scored only 59% against Dr. Ofori (+9 =1 −6). That's too close to tell apart from the rung below, so the climb would have stalled at Dr. Ofori and then jumped to Neutro.

### Moving up

- **A win on the rung you're climbing to moves you up.** That rung's plate is yours, and the next opponent is waiting.
- **A loss or a draw costs nothing:** you play them again. Retries are unlimited. A ladder at a club works this way: losing a challenge doesn't knock you down.
- **Draws don't move you up.** "Beat the player one rung above you" is the rule the story states on its first screen. A draw against Neutro is a fine result, and the result card says so in Neutro's own words, but it isn't the finale.
- **No skipping, and nothing above you is open.** You can replay any rung you've already beaten, any time. A replay never changes your progress, win or lose.
- **Colours alternate from one Story game to the next, starting with White.** It's the tournament rule, it's simple to explain ("Try again as Black"), and every opponent is met with both colours over a few tries. Rejected: always White (you'd never learn to defend as Black against the strong ones); a choice (everyone would pick White against Neutro, and the choice would be a setup screen); random (luck would choose the boss's colour).
- **Resigning counts as a loss,** so it costs nothing but the retry. It asks first, as everywhere.
- **Leaving mid-game is not losing:** the Story game stays saved and resumes, from Home, the ladder or the next launch.

### The boss: Neutro at full strength

- **The boss is the same Neutro as in normal play: level 8, every setting unchanged** (1.2M nodes, no randomness, capped at 6 s a move; since §33, Stockfish at 600,000 nodes, with the same rule). A test checks the Story's Neutro resolves to exactly `LEVELS[7]`, and the e2e tests watch the messages sent to the engine worker and fail if the boss game ever asks for anything but level 8.
- **Why full strength.** The boss battle has to be the hardest game in the app, and by §12 that's level 8 (≈ 2590 on the Stockfish scale, labelled 2400). A weaker "Story Neutro" would make the story's last fight easier than the Neutro anyone can pick on Home, which is backwards. The two new rungs are what make the climb fair, not a weaker boss: the champion sits about 300 below Neutro on the Stockfish scale (measured above), where Dr. Ofori sat about 590 below.
- **Honestly: most players won't beat it.** At about 2590 on that scale, finishing the story is for strong club players. Everyone else climbs as far as their chess takes them, and every rung below is still a real step. That's what a ladder is, and it's why the rest of the app (hints, takebacks, feedback) is still there for learning.
- **Rejected: a Neutro with a time limit or extra randomness for the story.** Above. Also rejected: a scripted boss (special rules, extra pieces). It would no longer be chess against the house engine, which is the point of the boss.

### Club rules: no help

A Story game is played under club rules: **no takebacks, no hints and no move feedback.** The rules belong to the game itself (`mode: 'story'`), not to a setting or a screen, so they hold on every route into it: starting it, resuming it, launching the app, another tab, a retry, and after an update.

- **No move feedback:** a Story game is created with `feedback: false` whatever the Home switch says, and the analysis worker doesn't start until the game is over, so no rating can appear early.
- **No undo:** `canUndo()` is false for a Story game and Undo isn't shown.
- **No hints:** `requestHint()` refuses a Story game and Hint isn't shown. The buttons are removed rather than greyed out: a greyed button that never works is a dead button (§11).
- **Kept:** resign (with its confirmation), the automatic draws (§3), plan mode, the move list and stepping back through it (it doesn't change the game), flip, sound, sharing the PGN, and Show legal moves. Legal-move dots show where a piece *can* go, not which move is good: they're how the board works by touch, and a display preference that applies everywhere.
- **After the game: the full review** (§18, §19), as after any game.
- **The PGN says so:** its comment reads "Story: rung 3 of 10, club rules (no takebacks, no hints)".

### Saves, and the guard against older code

- **Two new keys.** `neutrochess:v1:story-game` holds the Story game in progress (envelope schema 3, `mode: 'story'`). `neutrochess:v1:story` holds progress (schema 1): `{ beaten: { [rung]: { at, gid } }, seen: { [scene]: at }, last: 'w' | 'b', done }`.
- **Why a key of its own** (where §21 put two-player games in the `game` key): a Story game is a second game in progress beside your normal one, as a puzzle is (§22). Starting the story doesn't discard the game you were playing against Tomasz, and starting a game against Tomasz doesn't discard your climb.
- **Older code never meets a Story game.** It reads only `game` and `puzzle`. If it ever did (a bug, or pointed at the key), schema 3 makes its store refuse it: an older tab goes read-only and can't load, move in or overwrite it. The store's rule is now "an envelope above schema 1 must carry the mode its schema names (2: two players, 3: Story); anything else is newer". Tests run the Story saves through exact copies of both earlier `store.js` versions (`test/fixtures/`), and an e2e test runs the previous release's app, built from its commit, over Story saves.
- **What was on screen last:** `settings.mode` gains the value `'story'`, so a launch resumes the Story game. Older code only accepts `'duo'` and `'puzzle'` there and treats anything else as the Computer tab, so it opens on that tab and plays your normal game.
- **Progress can't be lost.** `beaten` only ever grows, and every write re-reads first (`store.update`), so two tabs merge rather than overwrite. A finished game is settled into progress when it ends and again whenever a finished Story game is opened (if the app was killed between the two writes, or the game ended in another tab). Settling is keyed by the game's id, so it's safe to repeat.
- **Records:** Story games are recorded in `records` like any game against the computer, with `story: true`. A Story win against Rosa is a win against Rosa (same opponent, same strength, less help), so it counts on Home and in Records. Ines and Emil have their own rows in Records' new Story section. Older code shows only the eight opponents' rows, so it simply doesn't list them.
- **If this release is reverted,** the two Story keys sit unused and everything else loads as before.

### Story and presentation

- **The voice.** Short lines in each character's existing voice (Pip excited, Priya blunt, Tomasz unhurried, Neutro terse and mechanical). Three rooms, each a chapter with a one-line title card. No narrator beyond those cards, no lore dumps. Every beat is at most a few lines on an SE.
- **What's shown, and when (each once, except the challenge):**
  - **Prologue** (three cards): the ladder by the door, the rule for moving up, club rules.
  - **Chapter title** before the first opponent of each room.
  - **Introduction:** the opponent's first words, the first time you challenge them.
  - **The challenge** (every time, from the ladder): portrait, name, rung, rating, their description, your colour, the rules, and Play. It names exactly what Play starts, even when another tab plays meanwhile: an open challenge card follows the other tab's games (its colour, and "beaten").
  - **Onward:** after your first win against them, their words, then the next opponent's introduction. If you closed the result card or the app first, it plays the next time you open the ladder.
  - **The boss's arrival** (three cards) before the first challenge to Neutro, on a darker plate.
  - **Finale** (four cards) after beating Neutro: your name on the top plate, Emil and Pip react, and every rung stays open.
- **Read at your own pace, and skippable.** Nothing advances on a timer. Every card has Continue and Skip; Skip goes straight to the challenge (or closes the story moment). VoiceOver moves to each card's heading, so the card is read from the top. With Reduce Motion, cards change without sliding. Text uses the app's em-based type, so it grows with the iPhone's text size and the card scrolls rather than clipping.
- **The ladder screen** is the board by the door: ten plates, Neutro at the top and Pip at the bottom, grouped by room. Beaten plates carry a brass check, the rung you're climbing to is marked "Next" and scrolled into view, and the rungs above it are dimmed and can't be tapped. A plate you can play opens its challenge. The button at the foot plays the next rung (or continues the Story game in progress, or, when the story is complete, replays Neutro).
- **One illustration style:** the existing SVG portraits and brass-on-dark plates. No new images: the Story adds about 36 KB of code and text (about 11 KB compressed, as GitHub Pages serves it), nothing else to download.
- **On Home: one button.** A third tool in Home's header, **Story** (a ladder icon), beside Records and Settings. It opens the ladder. Home's layout, tabs and start button are unchanged, and a single button carries over to any future Home. To fit three tools at 375 px, each tool's side padding went from 7 px to 5 px; the labels stay 14 px apart, the §23 fix for "Records Settings" reading as one phrase. That fits on one line with this container's fonts in Chromium, but not with wider ones: Linux WebKit's serif, and the CI runner's DejaVu, needed up to 36 px more. So where the header would wrap, the knight beside the name gives way (`fitHead` checks on launch, resize and return to the app), and only if that isn't enough does the header wrap as before. Rejected: dropping the labels (undoes §23), a smaller wordmark for everyone (needless where it fits). On an iPhone, New York and SF are narrower than those fallbacks, so the knight should stay; that's unverified.
- **Found by the Story dead-button test in WebKit, and fixed (older than Story):** Home's start button kept taking taps while Home slid away, for a frame or two after a Continue card (140 ms once, on a cold start), over the game's action bar. It now takes taps only while its screen is open (Home and the ladder share it).
- **In the game:** the opponent's chip says "Rung 7 of 10 · 1750" instead of a level. Hint and Undo aren't in the action bar. The boss game sets a darker, cooler table plate behind Neutro's panel; the board is unchanged.
- **The result card** (a Story game): the result and their words as usual, then:
  - a win that moves you up: **Continue** (onward to the next opponent);
  - a loss or draw on the rung you're climbing: **Try again as Black** (the next colour) and **The ladder**;
  - a replay: **Play again as Black** and **The ladder**;
  - always **Review** and **Share PGN**.
- **Updates** (§11): as with games, an update is never applied mid-game, and never while a story card is open. It installs as the card closes, if that leaves you between games, or as the next Story game starts. In that second case it installs before the game loads, and the saved game survives the reload. Applied after the board had started loading, Chromium never switched to the new version (found by the tests).

### Alternatives rejected

- **The Story game in the `game` key with a schema bump** (the §21 pattern). One game in progress at a time would mean starting the story discards your normal game, or the reverse.
- **A weaker Story Neutro.** Above: the boss must be the hardest game.
- **Only the existing eight rungs.** The 550-point walls at the top.
- **More new rungs lower down.** The lower steps are already gentle for humans (§12); more games before anything interesting happens.
- **Draws moving you up,** and **losses costing a rung.** Above: the ladder's rule is "beat the player above you", and losing costs a retry, not progress.
- **Fixed, chosen or random colours.** Above.
- **A fourth tab on Home** (Computer, Two players, Puzzles, Story). The tabs choose what the start button starts; Story has its own screen with progress and a start of its own. Four tabs would also squeeze each one to about 80 px on an SE and push Move feedback under the start button there.
- **A Story banner on Home.** It pushes Move feedback under the start button on an SE's first screen (§23 settled that everything you choose fits on one screen there).
- **Tap anywhere to advance a card.** A stray tap would skip a line you hadn't read, and VoiceOver users need a real button.
- **Timed or animated text** (a typewriter effect). Reading speed is the player's own, and it would be an idle animation loop.

## 25. Home's resume cards follow other tabs (REVIEW.md rank 4, N3)

### Plan (written before building)

- **The bug:** Home's Continue cards are drawn when Home opens and when its tab changes, and never again. A storage event from another tab re-renders the ladder and its challenge card (§24), and resyncs the game on screen, but no path redraws the cards. So an open Home misses a Story game started elsewhere (REVIEW.md N3), and also a move or a finished game in the `game` or `puzzle` key.
- **The fix:** when Home is open, a storage event for one of the three keys the cards read (`game`, `puzzle`, `story-game`), and every return to the foreground, redraws the cards. After the resync, so a game adopted from the other tab is the one drawn.
- **Only the cards.** Not `renderHome()`: that would reset the opponent you're choosing, the colour, the tab and the nameplate.
- **Focus:** the cards are moved in the DOM only when their order must change (it depends on what's on screen here, which another tab can't change), because moving a focused button drops its focus. If the card that had focus is hidden (its game finished elsewhere), focus goes where opening Home puts it.
- **Scroll:** if you've scrolled down Home, a card appearing or going above you would push what you're reading down or up. Then the scroll position is corrected by the change in height, so the tabs and everything below stay put. At the top of Home the card simply appears.
- **Not built:** an announcement (the change happened in another tab; whoever is using this one didn't do anything), and a refresh of the ladder (§24 already does that).

### Diagnosis

- The cards are filled by `renderResume()`, called from `openHome()` and the tab handlers only. The storage listener resyncs the game on screen and redraws the ladder (§24), so the Story key was read in that tab, but nothing redrew the summary of it on Home. REVIEW.md names the Story card; the same gap applies to the game and puzzle cards, and the tests cover both.
- **Found while testing, same cause:** a save made by this tab while Home is open never redrew its card either. Open Home while the computer is thinking, and the card kept saying "Pip to move" after Pip had replied. In WebKit the two-tab test hit it when the second tab's engine answered before the first tab's. So the cards are also refreshed after every save of the game on screen (`persist()`), including after a conflict, where the other tab's state is adopted.

### What was built

- `refreshResume()` redraws the three cards and nothing else, then repairs scroll and focus as the plan says. It runs after a storage event for `game`, `puzzle` or `story-game` while Home is open, on every return to the foreground while Home is open, and after every save while Home is open.
- `renderResume()` moves the cards only when their order changes. Before, it re-inserted all three on every call, which drops focus from a focused card. Opening Home or changing tab still produces the same order as before.
- A card's small board is redrawn only when its position or orientation changes (as before), so a refresh with nothing new costs a few text assignments. Measured under the 4x CPU throttle in Chromium: each storage event took 2 to 10 ms in the second tab, and taps there stayed under the existing input budget.

### Alternatives rejected

- **Calling `renderHome()` on these events.** It would also reset the opponent, colour and nameplate being chosen in that tab, the interruption REVIEW.md's quick wins warn about.
- **Polling storage while Home is open.** Storage events already arrive for every write from another tab; only a suspended page misses them, and the foreground refresh covers that. Polling would add work while Home is idle.
- **Announcing the change.** Nobody using this tab did anything, and a card appearing elsewhere on the page would interrupt whatever VoiceOver is reading. The card's label is current when focus reaches it.
- **Combining this with rank 1 (write authority).** Both pass through the storage listener and `loadGame`, but this fix only adds reads of keys that aren't on screen and doesn't change when this tab may write. Rank 1 stays a change of its own.

## 26. Play from here, and starting from a FEN or a PGN game (REVIEW.md rank 5)

### Plan (written before building)

- **What's asked:** REVIEW.md rank 5: from a finished game's review, play on from the position on the board; then start a game from a pasted position (FEN) or one game (PGN), checked before anything is replaced.
- **One idea for all three: a game that starts from a set position.** It's a normal solo or two-player save with one new optional field, `from: { by: 'review' | 'fen' | 'pgn', ply }`. Its `fen` and `moves` are the start position and the moves that led to it, so castling rights, en passant, the fifty-move count and repetitions all carry over, and the move list, review and PGN export show the game as it was. `ply` is where your game starts: Undo stops there, Rematch starts there again, and the game isn't recorded (its result isn't a game against that opponent from the start). The envelope and schema don't change; older code ignores `from` (see below).
- **Play here:** once a game is over, a "Play here" key takes Resign's place in the action bar (the aria-label says what it does: a new game from this position). It starts from the position on screen: the end, or wherever the review has stepped to. Disabled where that position is itself over (mate, stalemate, a draw by rule). Same kind of game: solo keeps the opponent and your colour; two players keep their seats and names. A Story game's position becomes a casual game against the same opponent: the Story save, the ladder and Story's club rules aren't touched, and if a casual game is in progress you're asked first, as Home does. A puzzle has no Play here (it already has Retry and Next).
- **Start from a position:** a row on Home under the Computer and Two players tabs (not Puzzles) opens a sheet with a text box. What's pasted is read as it's typed (`src/pgn.js`, no DOM): a FEN, or one PGN game (tags, comments, variations, glyphs and move numbers skipped; SAN checked move by move against the legal moves). Anything that isn't one playable game is refused with a reason a player can act on ("Move 12 for Black, Nxe4, isn't a legal move there."), and the position that would start shows as a small board. The Play button names what it starts, as Home's start button does, using Home's choices (opponent, colour, names). A game in progress is replaced only after the same question Home asks. A PGN's moves come with it as history.
- **Older code meeting a `from` game** (the release before this one, after a phone update rolls back or another tab runs it): it loads and plays it (a FEN start has been supported since the first schema), undoes past the start, and records its result. Accepted: nothing is lost or refused, and the record is a real game that was played. Checked by a test in the story-old.spec.js pattern.
- **Not built:** saving or naming positions, a FEN or PGN export of the position on screen (Share PGN already exports the game), importing several games, board editing, and variations.

### Diagnosis

- Review could already step to any position (`viewPly`), but the only ways on were Rematch (from the start) and Home (from the start). A game always began at `START_FEN` with no moves, although the save format, the rules core, review and the PGN export have handled a `fen` start since the first schema (puzzles use it).
- So nothing new was needed to play from a position except a way to start there, and a way to say where the game proper begins. `from.ply` is that.

### What was built

- `fromOf(start)` and `startOf(game)` turn a start (`{ by, fen, moves }`) into a game's `fen`, `moves` and `from`, and back for Rematch. `newGame` and `newDuo` take an optional start; nothing else about starting a game changed.
- `canUndo` and `undo` stop at `from.ply`. `recordResult` skips a game with `from`. The result card says "From a set position, not recorded".
- **Play here** (`btn-here`): shown only once the game is over (Resign is hidden then, as it was already disabled); disabled when the position on the board is itself over. Its accessible name is "Play here: a new game from this position", starting with the visible words.
- **Start from a position**: `src/pgn.js` reads a FEN or one PGN game with no DOM or engine, using the rules core: `readFen` (form, one king each, no pawns on the back ranks, piece counts, the side that just moved not in check, not already over), `readPgn` (tags, comments, variations, glyphs, move numbers, and SAN matched against the legal moves, accepting over-specified or loosely written moves such as Nb3d2, e8Q and 0-0, but only when exactly one legal move fits). The sheet reads what's pasted on every input event, shows the position on a small board, and names a refusal's cause.
- The opponent's chip and the PGN tag show a Story player's title (Captain, Champion) when met outside the ladder, since they have no level number.

### Alternatives rejected

- **Dropping the history and starting from a bare FEN.** Simpler, but castling rights would survive only as FEN flags, repetitions and the fifty-move count before the start would be lost, and the move list and PGN would lose how the position arose. Keeping the moves costs one number (`from.ply`).
- **Recording games from a set position.** A win from a won position isn't a win against that opponent; Records and Home's nameplates count games from the start.
- **A new schema for these saves** (so older code refuses them). Older code plays them correctly except for recording and undoing past the start, and refusing would lock the player's normal game slot in that release ("A newer version is open elsewhere"). The field is ignored, not misread.
- **Using `Position.moveFromSan` for PGN.** It accepts only the SAN this app writes; other apps over-specify or omit `=` in promotions. `pgn.js` matches by piece, square and disambiguation instead, and reports ambiguity rather than guessing.
- **Play here for puzzles.** A puzzle already has Retry and Next, and its position comes from the puzzle set with its own rating rules.

## 27. The final board, and back to the result (REVIEW.md rank 7)

### Plan (written before building)

- **The problem:** the result card covers the lower half of the board at the moment you most want to see it (the mate, the stalemate). It can be dismissed by tapping above it or with Escape, but nothing says so, and once it's gone there's no way back to it: Rematch, New opponent and Share live only there. Review is the only visible way past it, and it changes the task from looking at the finish to reading a report (REVIEW.md rank 7, November's item 4).
- **See the board:** a button in the card's top row, beside the opponent's words ("See the board"). It closes the card, leaves the final position on screen (in 3D the mate's close-up is released so the whole board shows) and moves focus to the new **Result** key.
- **Result:** a pill below the board, in the place "Back to game" takes during review, shown whenever a finished game (not a puzzle) is at its last position and the card is closed. It reopens the same card: the same actions, the accuracy line as the analysis fills it in, and Review → the report. However the card was closed (the button, a tap above it, Escape), and after Review and "Back to game", Result brings it back. It's also there when you come back to a finished game from Home.
- **Focus:** the card still opens with Review focused, as now, though See the board comes before it on the page (it's at the top).
- **Not built:** dragging the card down (there's no sheet gesture code to extend, and a drag is invisible to VoiceOver), a smaller card at SE size (the card's content is what it is; the board button shows the whole board on every size), and a thumbnail of the final position on the card (the real board is right behind it).

### Diagnosis

- `endGame` opens `sheet-over` over the final position, and in 3D first zooms the camera onto the mated king (`zoomTo`). The card is a bottom sheet: on a 393×852 screen it covers the board's lower half.
- Closing it was already possible (the scrim and Escape go through `closeSheet`), but nothing on the card says so. After that, the only way back to the card was to finish another game. `renderStatus` had no control for a finished game, only "Back to game" for review.
- So the gap was a missing way back, not a missing way out. The fix is two controls that reuse `closeSheet`, `openSheet` and `unzoom`. The card's contents (`fillGameOver`, the report, the actions) aren't touched.

### What was built

- **See the board** (`#over-board`), in the card's top row, after the opponent's words. It closes the card without restoring focus to what opened it, cancels the 3D close-up (`unzoom`, the same call a flip makes) and focuses Result.
- **Result** (`#show-result`), a `.pill` in the player panel beside the result, like Back to game: 34 px drawn, 44 px to the finger. `renderStatus` shows it when the game has a result, nothing is being reviewed, and it isn't a puzzle. Every way the view changes already goes through `renderStatus`, so Result follows Review, Back to game, Home → Continue and Rematch without code of its own.
- **Focus:** `openSheet` now prefers a `[data-first]` control. Review carries it, so the card still opens on Review, as before, though See the board now comes first in the markup.
- No save changes: Result is derived from the game's `result`, which every release already saves.
- **Tests** (`game.spec.js`):
  - 2D and 3D, failing on main: the card covers c4; See the board closes it and the close-up; c4, f7 and e8 can be tapped; Result is focused and reopens the card; a tap above the card closes it and Result stays. Review → Back to game and Home → Continue keep Result. Rematch hides it.
  - At SE size with 28 px text, nothing on the card or the panel clips, and the card's controls are reachable.
  - Timing: `responsive.spec.js`, "See the board and Result answer at once".

### Alternatives rejected

- **Dragging the card down, or a smaller card.** There's no gesture code to extend, a drag is invisible to VoiceOver, and a smaller card still hides part of the board at SE size.
- **A "Hide" or "×" on the card.** Every other sheet's close button means "done with this". Here the card has to come back, so the control names what you get ("See the board").
- **Reopening the card from Options.** That takes two taps, and Options → Game report already opens the report, not the card with Rematch.
- **Making the card shorter by moving Share or New opponent elsewhere.** That changes the actions REVIEW asks to preserve.

## 28. Try again at your mistake (REVIEW.md rank 6)

### Plan (written before building)

- **The problem:** the review already finds your mistakes and names the better move, and the puzzles train tactics, but the two never meet. The position where *you* went wrong is the most relevant puzzle there is, and the only way to replay it is to reconstruct it (REVIEW.md rank 6; November's item 9).
- **Where it's offered:** in the review of a finished game (not a puzzle). After the game, **Try again** takes Hint's place in the action bar: Hint can't work once a game is over, and Undo can (it takes the move back and the game goes on), so Undo stays. It's enabled at one of your moves that the review called a Mistake, Blunder or Missed chance, once that verdict has been confirmed. In a two-player game, at either player's move. In a Story game, too: club rules are about the game, and the game is over.
- **Confirmed, because the review's verdicts are shallow:** the review scores each position with a short search (50,000 nodes or 400 ms). Once it's done, the coach worker scores each such move again: the move played and the engine's, each searched from the position after it at the puzzles' budget (§22's `judge`, 100,000 nodes or 500 ms each). The mistake stands only if the engine's move is still better by the Mistake margin (0.2 in win chance), or it mates in 3 or fewer and the move played doesn't mate. Anything smaller is left alone: a slip that only the shallow search saw, or a positional one, isn't a "tactical mistake" worth a retry. The results are kept with the analysis, in memory.
- **The retry:** the board steps back to the position before your move and the bubble says "Find a better move than a3." ("Find mate in 2." against a short mate). You move as in a game, by tap, drag or VoiceOver.
  - The engine's move is right at once. The move you played is wrong at once.
  - Any other move is judged as a puzzle's alternative is (§22): this move and the engine's, each searched. It's accepted if it's less than the Excellent margin (0.04) behind, which is the review's own line for Excellent, or, against a short mate, if it mates as fast.
  - Right: the square turns green and the move stays ("Nxg5: that's it." or "Bxg5 works too, as good as Nxg5."). Wrong: red, "Not h3. Try again.", and the move is taken back, as in puzzles. Tries are unlimited.
  - The answer is a step away: Next shows your move again, with the engine's arrow, as the review always has.
- **Leaving:** any step in the review (moves, ⚡, Back to game), Undo, Play here or a new game ends it.
- **Nothing is saved.** The retry never touches the game, the records, the puzzle slot, or the puzzle rating and history (REVIEW: "Keep practice outside rated puzzle history"). With no new save fields, there's nothing for the release before to read, so no old-release test is needed.
- **Not built:**
  - A list of your past mistakes as puzzles on Home. It needs a new save key, and the review's analysis isn't saved to build it from.
  - Retrying the opponent's moves.
  - Hints inside the retry: the answer is one step forward.
  - A count or a score for retries.

### Diagnosis

- The review keeps everything a retry needs, in memory: each position's score and the engine's move (`analysis.best`), and each move's category (`markAt`).
- The puzzles already judge a move the line doesn't have. `judge` in the worker scores each move with a search of its own, and `judgeAlternative` compares the scores. The board already takes a move only through `canInteract`, `own`, `legal` and `applyMove`.
- What was missing was a way to play from a reviewed position without it becoming the game. Review is read-only (`canInteract` wants `viewPly === null`), and every move goes through `applyMove`, which appends to the game and saves it.
- The review's verdicts come from a 400 ms search per position (`ANALYSE`), so a single shallow score can call a move a mistake that a deeper look clears. For the test game, the review scored 3.a3 at +963 → −75. Re-judged at the puzzles' budget: a3 +47, Bxg5 +959.

### What was built

- **Checks** (`verify`, chained after `analyse()` in the coach worker, so they pause and cancel with the analysis):
  - After the review, each of your Mistakes, Blunders and Missed chances, in order, is re-judged: the move played and the engine's.
  - `confirmed` (puzzle.js) keeps a mistake if the engine's move is ahead by the Mistake margin, or mates in 3 or fewer where yours doesn't mate.
  - The result sits in `analysis.checked[k]` and is reset when an undo takes the game back.
- **Try again** (`#btn-try`), in Hint's place once a game is over (Hint is hidden then, and stays for puzzles). It's enabled at a confirmed mistake, and during a try it starts that try over, so the key keeps its focus.
- **The try** (`trying`, in memory):
  - It holds the position before your move. `displayPosition` returns it, and `computeLegal`, `canInteract`, `own` and the promotion picker read it. So tap, drag, VoiceOver and promotion work as in a game.
  - `applyMove` hands the move to `attempt` (as it hands a puzzle move to `puzzleMove`). The move is made on that position, never on the game.
  - The engine's move is right and the game's move is wrong at once. Anything else is judged in the engine's worker against the engine's move, and `asGood` accepts it under the Excellent margin, or with as fast a mate against a short mate. No verdict in time counts as not accepted, as in puzzles.
  - The tint, the `fx` and the take-back after 850 ms are the puzzles'.
  - `setView` (every review step and Back to game), `undo` and `adopt` (Play here, a new game, Home's games) end the try. Play here is disabled during one.
- **Words:**
  - Bubble: "Find a better move than a3." or "Find mate in 2.", then "Checking h3…", "Not h3. Try again.", "a3 is the move from the game. Try again.", "Bxg5: that's it." and "Nxg5 works too, as good as Bxg5."
  - VoiceOver hears the same in spoken form, starting with "Try again. White to move."
- **Not saved:** no new save keys or fields. The release before has nothing to meet, so there's no old-release test this time.
- **Tests:**
  - `try.spec.js` (3D and 2D, failing on main):
    - Try again is disabled at the final position and at Black's blunder, and enabled at 3.a3? once confirmed.
    - The game's move and h3 are taken back. The other capture (Nxg5 or Bxg5, whichever the engine didn't name) is accepted and stays.
    - Try again starts over; Back to game ends the try; the engine's own move is "that's it"; Next shows the review's answer.
    - Every localStorage key is byte for byte the same before and after, and there's no puzzle progress.
  - A large-text check of the action bar at SE size.
  - `puzzles.test.mjs`: `confirmed` and `asGood` at the margins.
  - `responsive.spec.js`: taps during the checks and during an attempt's judging.
  - `duo.spec.js`'s count of opponent searches leaves out `judge` requests, as `puzzles.spec.js`'s already did: a two-player game's checks are judge requests, not searches for a move.

### Alternatives rejected

- **A practice puzzle in the puzzle slot.** It would reuse the most code, but it writes the puzzle save and the rating, and it replaces a puzzle in progress. REVIEW asks to keep practice out of puzzle history.
- **Play here from the position before the mistake** (§26). It makes a real game, saved and recorded, and the computer replies. It's a different thing, and it's still there.
- **Offering a retry at every Mistake the review names, and checking only when tapped.** A retry that disappears ("on a closer look, a3 was fine") is worse than none. The checks take about a second each, after the review, so they're done before you reach the moment.
- **Checking with an even deeper search.** The puzzles' budget is the one the app already trusts for judging alternatives. It doubles the review's nodes per move and searches each move on its own. A deeper search would make every verdict slower, for both the checks and the attempts.
- **Replacing Undo.** Undo still works after a game (it takes the move back and the game goes on), so it can't give up its place.

## 29. Saying why a move isn't allowed: the king (REVIEW.md rank 8)

### Plan (written before building)

- **The problem:** tap a piece, then a square it can't go to, and the piece is simply deselected. A drag plays the error sound and the piece slides back. For a learner, "why not?" is most often the king: you're in check and the move doesn't deal with it, the piece is pinned, or the king would step onto an attacked square. Nothing says so. For VoiceOver users, a silent deselect sounds like a missed tap (REVIEW.md rank 8; November's item 2, "Say why").
- **What's said, and only when it's provable:** the rules core checks whether the piece can move there by its own rules (`gen`, the pseudo-legal moves) and whether every such move leaves the mover's king attacked. Only then is a reason given:
  - in check: "Your king would still be in check.";
  - otherwise (a pin, or the king onto an attacked square): "That would put your king in check.".
  A square the piece can't reach at all, a blocked line, castling out of or through check, and taps that aren't moves at all stay as they are: silent. Every reason it gives is true: the reason is the proof.
- **How it's said:** the toast, which is already a polite live region (`role="status"`), so touch and VoiceOver get the same line once. The drag keeps its error sound. Nothing shakes or moves.
- **Which games:** REVIEW says to keep other games quiet. The reason is given where moves are already rated as you play: a game with move feedback on, a puzzle, and Try again (§28). Games without feedback (solo with it off, two players, Story's club rules) stay quiet, as now, so a player who wanted no commentary gets none.
- **Not built:** the other "say why" cases (a piece that can't move like that, a blocked path, castling rules, hint captions, en passant naming, the stalemate line). Each needs its own wording and tests. The king is the most common case and the only one REVIEW asks for first.

### Diagnosis

- A refused move had three paths, all silent about the reason:
  - a finger's tap (`onPointerDown`: `if (!own(sq)) deselect()`);
  - keyboard and VoiceOver (`tapSquare`, the same);
  - a drop (`onPointerUp`: the error sound, and the piece goes back).
- The rules core already knows the answer. `gen` lists the moves each piece makes by its own rules (the pseudo-legal moves), and `legalMoves` drops those that leave the king attacked. A refused move that `gen` has is refused for exactly that reason. A refused move that `gen` doesn't have isn't one the piece makes at all.
- Two cases look like the king but aren't proven this way, and stay quiet:
  - **Castling out of or through check.** `genCastles` never generates it.
  - **An en passant capture that would expose the king.** The core keeps the en passant square only when the capture is legal (`epCapturable`), so there's no such move.

### What was built

- **`Position.wouldBeInCheck(from, to)`** (chess.js): true if `gen` has a move from → to and every such move (all four promotions) leaves the mover's king attacked. It leaves the position as it found it.
- **`sayWhy(from, to)`** (app.js) is called from all three refusal paths (tap, VoiceOver activation, drop) with the selected or dragged piece's square. It asks the displayed position, which is the try's own position during Try again. Then it shows the toast:
  - in check: "Your king would still be in check.";
  - not in check: "That would put your king in check.".
- **Where:** only if the game has move feedback on, or it's a puzzle, or a try (§28). Everything else is unchanged: deselect, and the drop's error sound.
- **The toast** is `role="status"` with `aria-live="polite"`, as Plan's hints are. VoiceOver hears it once, and nothing goes to the announcer as well. It sits at the top for 2.2 s, over the feedback line, as Plan's toasts do.
- **Tests:**
  - `feedback.spec.js`:
    - in check after 1.e4 e5 2.f3? Qh4+, in 3D and 2D. Nb3 says nothing; Nc3 by tap and Ne2 by drag say "still in check"; nothing is saved; g3 is played as usual;
    - a pinned knight by the VoiceOver path ("would put your king in check"), and a legal king move that says nothing;
    - in a puzzle, with no attempt counted;
    - in Try again, where it isn't an attempt;
    - and with feedback off, silent.
  - `rules.test.mjs`: the check, the pin, the attacked square, promotion, castling and en passant cases, and that the position is left unchanged.
  - `responsive.spec.js`: tap to line, with the CPU throttled.

### Alternatives rejected

- **Reasons for every refused move** ("a knight moves in an L", "the bishop on c1 is in the way"). REVIEW asks to begin with the king. The other reasons need wording that's right across every special move, and they'd lecture players who know the rules.
- **In every game.** REVIEW says to keep other games quiet. The games with feedback off are the ones where the player chose no commentary, and Story's club rules are about not being helped.
- **The announcer instead of the toast,** or both. Both would make VoiceOver say it twice, and the announcer alone shows nothing on screen. The toast is already a live region, made for this.
- **Highlighting the attacking piece.** It's more helpful for a pin, but it's a new drawing on the board, with its own timing and its own VoiceOver wording. It can come later, with the other reasons.
- **The feedback line instead of the toast.** That line rates the last move until the next one. Replacing it for a moment would need its own state and a timer, and then it would have to come back.

## 30. The four November defects left open (REVIEW.md rank 3)

REVIEW.md rank 3 and its build brief 3: B1, B2, B6 and B7 from November, still open in December. Each was reproduced against main as a test first. REVIEW's cause was right in all four.

### Diagnosis

- **B1, a mark that doesn't show on a dark square (2D).** `.sq.mark` draws the mark as a `background-image`. The 2D squares set their colour with the `background` shorthand: `:where([data-view="2d"]) .sq.d { background: var(--dark) }`. The `:where()` adds no specificity, so this rule ties with `.sq.mark` (two classes each) and wins by coming later. The shorthand resets `background-image` to `none`. Light squares were fine (`.sq` alone is one class, so the mark wins), and 3D squares are transparent, with no shorthand. Every palette was affected the same way: d4 said "marked" and looked unchanged.
- **B2, the bishop off the screen's edge (3D promotion).** `showPromo` clamps the tray on screen using its width, `b * 4 + 18`. The tray is four buttons, `9px` padding on each side and three `6px` gaps. The 18 counted the padding only, not the gaps. So on the right-hand files the clamp left the tray 18 px too far right: at 393 pt the bishop ran to x = 394 and the tray's edge to 403. The height (`b + 18`) was right.
- **B6, a flip that says nothing.** `flipBoard`'s `done` (run once, when the orbit ends, by its own end or by a tap that finishes it) re-renders the board and never calls `announce`. So the announcer kept its last words, "Plan mode off." in REVIEW's recipe.
- **B7, a PGN that strict readers query.** `pgn()` wrote six of the seven-tag roster (no `Round`) and `Termination` as the reason in words ("resignation", "checkmate"). The PGN standard's `Termination` values are "abandoned", "adjudication", "death", "emergency", "normal", "rules infraction", "time forfeit" and "unterminated". Mate, resignation, stalemate and the draws by rule or agreement are all "normal". The White and Black names were already escaped (`\` and `"`), and braces were already dropped from comments.

### What was built

- **B1:** the 2D squares set `background-color`, not `background`. The colour comes from the same palette variables, and nothing else on a 2D square uses a background image.
- **B2:** the tray's width is `b * 4 + 36`: padding 2 × 9 and three 6 px gaps, as the CSS draws it. The clamp, the button size and the tray's place above or below the square are unchanged. The 2D picker (a column over the file, in board percentages) always fitted.
- **B6:** `done` ends with `announce('Board flipped. White is at the bottom.')` or "Black", from `bottomSide()`, which reflects whatever was flipped: your board, a two-player seat with Turn the board on, or a puzzle's look from the other side. `done` runs once per flip however the orbit ends, so it's said once. In 2D and with reduced motion it runs at once. The automatic two-player turns (`turnTo`) don't use it and stay quiet, as each move's announcement already names the player to move.
- **B7:** the roster in order: Event, Site, Date, `Round "-"` (the standard's "not applicable"), White, Black, Result. Then `Termination`: "normal" once the game is over, "unterminated" while it goes on. The reason in words goes into a comment before the result, as it's announced: `{You lost, by checkmate.}`, `{Ann won, by resignation.}`, `{Draw, by stalemate.}`. The result card's wording is unchanged.
- **Tests,** all failing on main and passing after in both browsers:
  - `plan.spec.js`: in each palette (Sage, Walnut, Slate), d4 (dark) and e4 (light) are marked in 2D. Each square's drawn colour must change, read from a screenshot of the square.
  - `board3d.spec.js`:
    - at 393 × 852, for White and Black, each the right way up and flipped, a pawn promotes on each of the eight files. Every choice must lie on screen and be what a tap at its centre hits. On the h-file the bishop is chosen with a tap, and the pawn becomes one;
    - in 3D and 2D, Plan on and off, then Flip twice: "Board flipped. Black is at the bottom.", then "…White…", the second time cut short by a tap in 3D. Nothing more is said.
  - `game.spec.js`: the shared PGN of an ongoing game, a resigned two-player game whose names hold a quote, a backslash and braces, and a mate. Each is checked as a strict reader would (tag syntax, the roster in order, Round, Termination, the result at the end, lines within 80 characters). Each reads back move for move with the app's own reader (§26); for the mate, that reader reaches the final position and calls it checkmate.
  - `responsive.spec.js`: three flips (one cut short) and the promotion picker, with the CPU throttled, measured like the two-player handover.
  - `pgn.test.mjs`: the fixture of the app's own export now has Round and Termination.

### Alternatives rejected

- **B1: raising `.sq.mark`'s specificity** or `!important`. That would fix this one rule, and the next square state that sets a background would collide again. The squares only ever meant to set a colour.
- **B2: measuring the tray after it's drawn** (`offsetWidth`) and moving it. It's always right, but it costs a layout and a second position on the tap that opens the picker. The tray's sizes are constants in the CSS, so the sum is exact, with a comment naming them.
- **B2: smaller buttons in portrait.** The buttons are 59 pt at 393 pt, and four with their spacing take 272 of 393. It fits; making them smaller makes them harder to hit.
- **B6: saying it when the flip starts.** If a tap cuts the orbit short, or a sheet closes over it, the colour named first might not be the one at the bottom. Saying it in `done` names the board as it ends up.
- **B6: announcing the automatic two-player turns too.** Each move already ends with "Bob to move.", and the board turning to Bob says the same thing twice.
- **B7: dropping the reason entirely,** or keeping it in a non-standard tag. A comment is what every reader keeps and shows, and the tag stays standard.
- **B7: PGN fixture files.** The tests build the three exports from the app itself, so they can't go out of step with `pgn()`. A file copied from today's output would.
- **B7: a Story round number.** A rung isn't a tournament round; "-" says so.

## 31. Ship the original 2D board as the only view

The grid, SVG pieces, slide timing, promotion column and interface come from §16. Home thumbnails and captured pieces use the same vector set. Sage, Walnut and Slate still change the square colours. The installed app keeps its existing icons.

Removed the §15 camera, silhouette hit tests, orbit, staged effects, WebP textures and sprites, asset generators and View control. Launch ignores the independent view preference. Keeping its bytes lets the previous release recover the player's choice. Games and other saves continue through the same store. The build still derives the relative precache paths from the files in the release and the worker still waits for the existing update handoff.

## 32. Courses: opening lines to learn and drill

### Plan (written before building)

- **Asked for:** a Courses section. The first courses are openings: learn a line and the ideas behind it, then drill it until you remember it. Shaped so middlegame or endgame courses can follow, without building any. Bundled, offline, every move legal and engine-checked, plain Australian English for a beginner-to-club player.
- **Which openings, and why these four.** Two for White and two replies for Black, each a whole first-move answer a club player can use from tomorrow:

  | Course | Side | Lines |
  |---|---|---|
  | **Italian Game** (1.e4 e5 2.Nf3 Nc6 3.Bc4) | White | Giuoco Piano with c3 and d4; Black's ...d6 first; the Two Knights with 4.d3 |
  | **London System** (1.d4 and 2.Bf4) | White | against ...d5 and ...e6; against an early ...c5 and ...Qb6; against ...Bf5; against a King's Indian set-up |
  | **Caro-Kann Defence** (1.e4 c6) | Black | Classical (3.Nc3 dxe4); Advance (3.e5); Exchange (3.exd5); Two Knights (2.Nc3 and 3.Nf3) |
  | **Nimzo-Indian Defence** (1.d4 Nf6 2.c4 e6 3.Nc3 Bb4) | Black | 4.e3; 4.Qc2; 4.a3; and 3.Nf3, where it becomes a Queen's Gambit Declined |

  - The Italian and the Caro-Kann are the most common club choices at their move, with plans that follow from a few ideas (the centre, f7, the light-squared bishop). The London is one set-up against almost anything, which suits a player who wants one system for 1.d4. The Nimzo-Indian answers 1.d4 2.c4 with one clear idea (pin the c3 knight, and take it when it pays).
  - **Rejected by the engine, not by taste:** the Queen's Gambit Declined by 1...d5 2.c4 e6 (the review calls 2...e6 an Inaccuracy: at its budget it wants 2...dxc4), the Slav (2...c6, the same), and the Queen's Gambit Accepted (it then calls the main line's 4...e6 a Mistake). A course that teaches a move the app's own review then marks as an error in your games would contradict itself. The Nimzo course reaches the Queen's Gambit Declined by 1...Nf6 and ...d5, where the review calls every move a book move.
  - **Not covered, and said so in each course's introduction:** White's rarer tries (for example 1...e5 2.Nf3 d6 in the Italian, or 3.f3 against the Caro-Kann), and the sharpest sidelines (7...Nxe4 in the Giuoco Piano).
- **Every move is checked by the app's own review** (`test/courses.test.mjs`), the way the post-game review scores a game: each position searched at the review's budget (`ANALYSE`, 50,000 nodes, without its 400 ms cap so the result is the same on any machine), the book flag, `moveInfo`, and `classify`. The rule:
  - **no move in any line, by either side, is a Mistake, Missed chance or Blunder** (the brief's rule);
  - **stricter for the side the course teaches:** your moves are never even an Inaccuracy, so the review never marks a course move as an error in your own games. The opponent's moves may be Inaccuracies: they're what club players actually play;
  - the same test fails if a bad move is added (a deliberate blunder is run through the checker as a control).
- **No claim in the words that the engine or the rules contradict.** The notes explain plans and ideas, name squares and pieces, and avoid verdicts ("White is winning"). Where a note does make a concrete claim (a piece attacks a square, a move would lose a piece), it was checked with the rules core or the engine first. That's how the London's 6...Bf5 "trap" was dropped: the folk wisdom says taking on f5 loses the rook to ...Qxb2, but the engine's best move there is to take, so the line avoids the position instead.
- **Course structure: course → lines, no chapters.** A course has a name, a side, a short introduction and three or four lines. A line is a named variation from the starting position (or a given FEN, which is the hook for middlegame and endgame courses later), 12–22 plies long, with a note on the moves that need one and a short "what to remember" at its end. Chapters were rejected: with three or four lines a course is one screen, and a level of grouping would be an extra tap with nothing to group. Courses are grouped on the Courses screen by kind ("Openings"); a later kind is a new heading.
- **The content lives in `src/course.js`** as readable move text with notes in braces (`1.e4 {Take the centre.} e5 2.Nf3 ...`), parsed with the rules core when a course is opened (about 20 lines, a few milliseconds). No build step and no generated file: the text is the source a human reviews. The same file holds the pure logic (parsing, scheduling, what to drill next, progress), unit-tested in Node like `puzzle.js` and `story.js`.

### Learn, then drill

- **Learn** plays the line on the real board. The opponent's moves play themselves, as in puzzles, and their note shows. Before each of your moves, the move is drawn as the hint arrow and its note says why; you play it (tap, drag or VoiceOver, as always). A different move is taken back without a penalty ("In this line, play Bc4."). At the end, the line's summary, and **Next** drills it at once.
- **Drill** plays the line from memory: no arrows, no notes before your moves. The opponent's moves come from the line, as in puzzles.
  - **Right:** the square turns green and the line goes on.
  - **Wrong:** red, the move is taken back (the puzzle's tint, sound and timing), and you're helped one step at a time: the first wrong move highlights the piece to move ("Not Nc3. The piece to move is lit."), the second draws the move and shows its note. You must play it to go on, so every mistake ends with the right move played by your own hand.
  - **Hint** gives the same two steps (the piece, then the move).
  - A wrong move or a hint marks the line as missed, saved the moment it happens, so quitting can't undo it (the puzzles' rule).
  - A move the line doesn't have is wrong even if it's playable: a drill is about this repertoire's move. The words say which move the line wants, not that yours was bad. No engine is asked.
- **The order lines come back: a small Leitner schedule** (`course.js`, unit-tested). Each line you've learnt is in a box from 0 to 5.
  - A clean drill moves it up a box, and it's due again after 1, 3, 7, 14 or 30 days.
  - A miss puts it back in box 0 and due now: it also goes to the end of the current drill, so a drill isn't over until every line in it has been played once without a mistake.
  - **Drill** takes the lines that are due, most overdue first. With nothing due, it takes every learnt line, weakest first (lowest box, then the one due soonest), so a player who wants to practise is never refused.
  - Rejected: SM-2 ease factors (a learner can't see why a line came back, and four lines don't need them); a fixed order (you'd rehearse the line you know best first); drilling lines you haven't learnt (you can't remember what you haven't seen).
- **What counts as finishing.** A line is **learnt** once you've played it through in Learn and then drilled it once with no mistake and no hint. A course is **complete** when every line is learnt; it keeps a brass check from then on, like a beaten Story plate. Spaced drills carry on after that ("Complete · 1 line due"); a later miss moves the line's box, not the check.
- **No rating, no score, no streak for courses** (the brief). Progress is the lines learnt and what's due.

### Where it lives

- **Home: a Courses card in the Puzzles tab,** styled like Puzzle of the day: "Opening courses", with what's due ("2 lines due" or "4 courses · learn a line, then drill it"). Puzzles and courses are both practice, the tab has room for it at 393×852 (the panel ended about 200 px above the start button), and nothing else on Home moves. Rejected:
  - **a fourth tool in Home's header** (beside Story, Records, Settings): §24 already narrowed those to fit three at 375 px, and the header drops its knight with wider fonts; a fourth would wrap on an SE;
  - **a fourth tab:** §24 rejected it for Story (each seat to about 80 px on an SE, and Move feedback pushed under the start button);
  - **renaming the Puzzles tab "Training":** a Home redesign was tried and reverted (PR #20); the tab's name and every test that uses it stay.
- **The Courses screen** is a screen of its own over Home, like Records and the Story ladder, with a back button and a start button at its foot. It lists the courses under "Openings", each with a small board of its key position, its side and first moves, and its progress. A course opens on the same screen (back goes to the list): its introduction, its lines with their state (New, Learnt · next drill in 3 days, Due), and the start button, which says exactly what it starts: "Drill 2 due lines", "Learn: Two Knights, 4.d3" or "Drill all 3 lines". A line's row learns it if it's new and drills it if it's learnt; **Learn again** on a learnt row reads it again.
- **In progress:** a drill or a learn in progress has a Continue card at the top of Home, like the puzzle's ("Course · Italian Game", "Drill: Giuoco Piano", "Move 5 · Your move").
- **On the board** (the game screen, as puzzles use it): the top panel is the course (the other side's king, the course's name, a chip saying Learn or Drill). The feedback line shows what's happening ("Learn · Giuoco Piano" on the left, "Move 3 of 11" on the right; after a move, its verdict). The note sits under the top panel in a box of its own, three lines high at 393 px, always the same height so the board never moves. The action bar: Options, **Retry** (this line again), Plan, Hint, **Next**. Undo isn't offered: a wrong move is taken back by itself.
- **After a line:** **Next** drills it (after Learn) or goes on to the next line of the drill; after the last, it opens the course. **Play here** takes Hint's place: a game against Home's chosen opponent from the end of the line, with your colour and the line's moves as history (§26's `from`, `by: 'course'`), not recorded. It asks first if a game is in progress.
- **From a game's review:** the game report gets one more row when the game's opening is in a course: "Opening: Italian Game. Open the course" (or "...from White's side" when you played the other side). It matches the deepest position of the game that's on any course line, transpositions included, within the first 30 plies. Rejected: a link in every book move's caption (the bubble isn't a control, and it would say the same thing 8 times).

### Saves

- **Two new keys, both envelope schema 1, which code from before this release never reads** (the puzzles' pattern, §22):
  - **`neutrochess:v1:course`: the learn or drill in progress,** saved after every step with the same revision and tab guard as the game and the puzzle: `{ id, mode: 'course', color, fen, moves[], result: null, cs: { course, line, kind: 'learn' | 'drill', uci[], queue[], at, help, wrong, missed, done, fb, log[] } }`. It holds the line's moves (`uci`), so a drill in progress resumes even if a later release edits the course. A stale tab adopts the newer one instead of overwriting it.
  - **`neutrochess:v1:courses`: progress,** `{ lines: { 'italian/giuoco': { learnt, box, due, done, drills, misses, at } } }`, written only through `store.update` (re-read, change, write), so two tabs' results merge. A box is only ever computed from the stored value at the moment of writing, never from a copy a tab held.
- **Settings:** `mode` can be `'course'` (what to resume at launch), and `course` remembers the course last opened. Older code writes settings back with every field kept; it reads `mode: 'course'` as not two-player and not puzzle, so it opens the Computer tab and plays your normal game, exactly as it does with `'story'`.
- **Nothing else is touched.** Games, puzzles and their rating, Story, records and two-player records keep their keys and shapes; a course never writes them. An e2e test checks every other key is byte for byte the same after a full course flow, and another runs the release before this one (built from its commit, as `story-old.spec.js` does) over this release's saves.
- **Launching** with `mode: 'course'` resumes the learn or drill exactly where it was (an opponent move that was due plays again); with nothing in progress it opens Home on the Puzzles tab with the Courses screen over it, on the course you had open.
- **Updates** never interrupt a line: as with puzzles, a waiting update is applied as the next line starts, after it's saved, so the reload opens straight onto it.
- **If this release is reverted,** the two keys sit unused and everything else loads as before.

### Not built

Video, audio narration, an editor for your own repertoire, courses other than openings, and any rating or score for courses (the brief). Also not built: side variations inside a line (each line is one path; a branch is another line), and engine judging of a move the line doesn't have (a drill asks for this repertoire's move, not any good move).

### What was built, and where it differs from the plan

The plan above stands. Where building it changed a detail, this is what shipped and why:

- **The saved line is smaller than planned:** `cs: { course, line, kind, uci[], queue[], help, missed, done, fb }`. `wrong`, `at` and `log` were dropped: a wrong move is simply the last move on the board that isn't the line's (`moves[i] !== uci[i]`), so it can't disagree with the board, and when a save is adopted with one still there (`settleCourse`) it is taken back, because its takeback was due. Nothing reads a log, so none is kept.
- **A drill shows no notes before your move, and none of the opponent's.** After a right move, its own note shows, so the reason comes back once you've remembered the move. In Learn, the opponent's last note is shown dimmed in front of the note for your move, which keeps both in the three-line box. The longest pair is now about 127 characters, and an e2e test measures every note of every line in the box at 393 and at 375 pt.
- **Help after a wrong move comes in two steps.** While the wrong move is still on the board, the note reads "Not Nc3. Try again." Once it's taken back (the puzzle's 850 ms), the help the miss earned shows: first the lit piece, then after a second miss the arrow and the note. That is the plan's help, just split across the takeback so the words match the board.
- **Learn never counts against you.** A wrong move in Learn is taken back and the note names the line's move, but the line isn't marked missed: you haven't been asked to remember anything yet.
- **A missed line goes to the end of the current drill** (the plan's rule), and Retry restarts the line in front of you with the rest of the queue kept.
- **Next is on the bar throughout, disabled until the line ends** (its VoiceOver label is "Next, after this line"), so the bar doesn't change shape mid-line. When the line ends it lights up and its label names what it does: "Next: drill this line", "Next line" or "Back to the course".
- **Play here sits in the second slot after a line ends** (Options, Play here, Retry, Plan, Next), where it sits after a game (§26). The plan put it in Hint's place. This way the bar after anything finished has the same shape.
- **The start button's labels use " · "**: "Learn · Two Knights: 4.d3", "Drill 2 due lines", "Drill all 3 lines", "Continue · Advance: 3.e5". A line's name often has a colon of its own, so "Learn: Two Knights: 4.d3" read badly.
- **The game report's link is a button,** styled like Puzzle of the day under the report's table ("Opening: Italian Game" / "Open the course"), and it says when the course teaches the other side. It shows only for games from the starting position. The match starts at a course's key moves, or one move after a line leaves them, so 1.e4 c5 isn't called an Italian. The Ruy Lopez finds no course, and a test checks that.
- **A fix outside Courses: a board that stopped taking taps after a rematch (Chromium).** duo.spec's rematch test failed 4 of 4 on this branch and 1 of 2 on main (`3babd0f`), always the same way. After Rematch, Alice's tap on e7 landed on the board's frame, not the square. The cause:
  - The result card makes the game screen `inert`.
  - Chromium then animated the board's scene (the turn) from a cached style that still carried that `inert`, although the card had closed.
  - So no square was hit-testable or focusable until something restyled the scene.

  The fix: every animation of the scene now goes through one helper (`animateScene`), which first changes a custom property on the scene itself, forcing a fresh style. Four places use it: the turn, the reduced-motion fade, the puzzle start and the course start. The test then passed 5 of 5, twice. Whether iOS Safari has the same fault isn't known; the change is harmless there.
- **The layout helper's "scrolled out of view"** (`test/e2e/helpers.js`, `reachable`) now also counts a control whose centre has scrolled above its screen's scrolling area, under the header. It used to count only the window's top edge. With GitHub's fonts and large text, a course row is up to 270 px tall, and scrolled to the end its centre sits behind the header, where nobody can tap it, while its visible part works. Nothing on screen is exempted that wasn't before.
- **Two notes were shortened** to fit three lines at 375 pt in GitHub's fonts (DejaVu is wider than iOS's): the London's 7.Bg3 and its 4…Qb6 and 5.Qb3.
- **The Courses screen** shows each course's key position as a small board (the Story ladder's thumbnails). Each line's row has a **Learn again** button beside it, and with large text the row wraps instead of squeezing.

**Measured** (precache is every file the service worker caches; gzip at level 9, images and sounds counted raw):

| | before (3babd0f) | after | change |
|---|---|---|---|
| Precache | 25 files, 777,995 B (299,867 B gzip) | 26 files, 827,759 B (314,654 B gzip) | +49,764 B (+14,787 B gzip) |
| JavaScript | 369,169 B (102,194 B gzip) | 414,850 B (116,301 B gzip) | +45,681 B (+14,107 B gzip) |
| of which `course.js` (new) | – | 18,032 B (6,516 B gzip) | |
| of which `app.js` | 144,066 B (45,305 B gzip) | 171,701 B (52,891 B gzip) | +27,635 B (+7,586 B gzip) |

**Tests added:** `test/courses.test.mjs` (every line legal and checked by the engine, with controls that a bad move fails it; the repertoire is consistent; parsing, the schedule, the report's match, the progress merge across two tabs, the course key's revision guard, and the old store ignoring both keys). `test/e2e/courses.spec.js` (the full flow with every other key byte for byte the same, leaving partway and coming back, Home's Continue card, notes fitting their box, the Courses screen at SE and 393 with and without large text, Play here, the report link, reduced motion). `test/e2e/course-old.spec.js` (the release before this one over these saves). A Courses case in `test/e2e/responsive.spec.js` (tap response after each Courses screen change).

## 33. Stockfish is the engine (supersedes §2)

- **Asked for:** replace the house engine's search and evaluation with Stockfish, for everything the engine does: the eight opponents and the Story rungs, hints, the post-game review and its categories, move feedback, Try again, puzzle verdicts and the Courses check. Licensing doesn't matter (private play only). The levels keep their identities and roughly their measured strengths and steps; Pip still plays like a beginner; Neutro gets stronger. No dead buttons, offline, no save format change. Not wanted: a multi-threaded build, the full network, engine settings, an evaluation bar.

### The build, and how it's loaded

- **Stockfish 19, the "lite" single-threaded WebAssembly build** from nmrugg/stockfish.js (npm `stockfish` 19.0.1), in `src/stockfish/` exactly as published: a 28 KB loader and a 1.85 MB `.wasm` with the small network built in. No CDN: it's in the repo, precached by the service worker like every other file, and found by a relative path, so the Pages subpath and offline both just work.
  - **Single-threaded,** because threads need `SharedArrayBuffer`, which needs COOP/COEP headers GitHub Pages can't send (§2's reason still holds). It's also the one that runs the same on every phone.
  - **The lite network, not the full one:** the full net is tens of megabytes to download and cache on a phone, and the brief rules it out. The lite build at these budgets is already far stronger than anything a level needs (Neutro, below).
- **The worker is Stockfish's own loader** (`new Worker('./stockfish/stockfish-19-lite-single.js')`), created 250 ms after first paint as the old worker was (§11.2). The wasm is fetched and compiled inside the worker, so the main thread never waits for it. A request made before it's ready is queued behind `uci`/`isready` and answered once Stockfish says `readyok`. Measured below: launch, the first tap and the first computer move.
- **What runs on the main thread:** `Engine` in `src/engine.js`, the module that speaks UCI. It turns a request into a few lines of UCI and Stockfish's `info … pv` lines back into moves and scores. That's string splitting: Stockfish prints one line per depth per line of MultiPV, a few dozen per search. The level's choice (below) and the opening book (§19) also run here, and the book is now built in slices of 100 lines with a `setTimeout` between, so building it never makes a long task (it took 114 ms in one piece in Node).
- **The scores** are converted to the scale the rest of the app has always used: centipawns from the side to move, clamped inside ±30,000, and mate in n as 31,000 − (2n − 1) (being mated: −(31,000 − 2n)). So `review.js`, `puzzle.js`, the saved games and every threshold read Stockfish's scores unchanged.

### Two instances, and stopping a search

- **Two Stockfish instances, as there were two workers** (§20): the opponent's (its moves, hints, puzzle verdicts, Try again's check) and the coach's (the post-game review and move feedback). Each needs to run without cancelling the other: feedback rates your move while the opponent thinks, and the review must not take the opponent's hash. The coach is still started only when something needs analysing.
- **Memory**, measured in WebKit (below): the page's process went from 340 MB to 463 MB once both instances had started, and peaked at 482 MB with both searching (376 before). I didn't break that down; each instance holds a 16 MB hash, the network and its compiled code.
- **Stopping:** UCI `stop`, not terminating the worker. The old engine was killed and restarted because a JS search can't be interrupted; Stockfish reads `stop` between nodes and answers within a few milliseconds, and a terminated worker would have to fetch and compile the wasm again. The answer to a stopped search is dropped (each request carries an epoch). The watchdog (§11.5) still terminates a worker that errors or doesn't answer in time, and the next request starts a fresh one.
- **Strength doesn't depend on the device.** Every search is limited by depth or by nodes, never by time; the hash is 16 MB everywhere; a new game id sends `ucinewgame`, as the old engine cleared its memory. Time only caps: 8 s for anything (6 s for Neutro, 2 s for a hint, 0.4 s per position for the review, 0.5 s per move for a puzzle verdict), so an unusually slow phone plays weaker rather than stalling. On this machine's WebKit the caps never bind (below).

### How each level is weakened

*§39 changes this: Tomasz's tunnel vision now sees a recapture; from Aiko up there's no tunnel vision, a 150 cp margin, and Aiko searches to depth 4. The levels choose from Stockfish's last complete iteration.*

The model is §4's, run on Stockfish's scores instead of the house search's:

- **Stockfish's best `top` moves** (MultiPV), searched to the level's depth or node limit.
- **A softmax pick among them** at the level's temperature (centipawns, scores clamped at ±1,500 so a mate isn't infinitely attractive). Below a temperature of 25, only moves within 4 × temperature of the best are considered, so the strong levels' "second choices" stay sensible.
- **Tunnel vision:** with the level's per-move probability, the move comes from a 1-ply look at material and piece-square tables instead (temperature at least 60). It doesn't see the recapture, which is what makes a beginner's mistakes look human: a piece left hanging, a capture that loses the queen to a simple reply.
- **Style** (§4): an aggressive character leans up to 40 cp toward checks and moves next to the enemy king among the moves it was choosing between anyway; a positional one leans away.
- **Opening variety:** the strongest settings (temperature under 12) pick from the best three at temperature 12 in the first five moves.

**Rejected: Stockfish's own weakening.** `UCI_Elo` stops at 1320 (the bottom five levels are below it) and `Skill Level` weakens by picking among its multi-PV moves with random noise added to the scores, which gives the unnatural blunders §2 warned about: random losing moves rather than a hanging piece.

**Kept of the house engine:** its material and piece-square tables (in `src/engine.js`), for tunnel vision's 1-ply look. Stockfish has no cheap static evaluation to ask for, and the old tables are what made the low levels' tunnel-vision mistakes human-looking in §12. Everything else is deleted: the search, the evaluation terms, the transposition table, `engine-worker.js`, and the null move it needed in `chess.js`.

### Recalibration

**Method.** `tools/calibrate.mjs`, rerun on the new engine in Node, with the same Stockfish wasm the app ships (`tools/sf-node.mjs` runs it in Node). The old engine is rebuilt from git (`101ea79`) in a temporary folder, so every level plays **its old self** head to head: the most direct test of "roughly its old strength". Openings and colours alternate as in §12, and a drawn-out game with a rook or more up is scored as a win.

**The band:** a new level is within band if it scores **30–70% against its old self**, about ±150 Elo. That's the noise §12 already lives with (16–20 games leave ±150–170 points), so a level inside it is as close to its old strength as the old calibration could tell. Every level was tuned until it was inside, then aimed at 50%.

| Level | Old setting (house engine) | New setting (Stockfish) | New v old | Games |
|---|---|---|---|---|
| L1 Pip | depth 1, temperature 300, top 99, tunnel vision 40% | depth 1, 300, top 99, 40% | 49% | 80 |
| L2 Rosa | depth 1, 230, top 8, 30% | depth 1, 210, top 8, 28% | 54% | 80 |
| L3 Marco | depth 2, 160, top 7, 18% | depth 2, 160, top 7, 18% | 56% | 80 |
| L4 Priya | depth 2, 80, top 5, 9% | depth 2, 120, top 5, 13% | 48% | 80 |
| L5 Tomasz | depth 3, 55, top 4, 4.5% | depth 3, 75, top 4, 6% | 49% | 80 |
| L6 Aiko | depth 6, 30, top 3, 1.5% | depth 6, 70, top 3, 3% | 48% | 30 |
| Captain (Ines) | depth 7, 130k nodes, 25, top 3, 1.2% | 2,500 nodes, 42, top 3, 2% | 48% | 30 |
| L7 Dr. Ofori | 200k nodes, 20, top 3, 1% | 3,500 nodes, 34, top 3, 1.5% | 42% | 30 |
| Champion (Emil) | 450k nodes, 10, top 2, 0.4%, 5 s cap | 8,000 nodes, 26, top 3, 1.2% | 58% | 30 |
| L8 Neutro | 1.2M nodes, best move, 6 s cap | 600,000 nodes, best move, 6 s cap | 100% (8–0) | 8 |

(The old levels also had a node budget beside their depth; it never bound at depths 1–3.)

- **The higher the level, the more weakening Stockfish needed** to come down to its old self. L6 needed more than twice the temperature and the tunnel vision; Dr. Ofori searches 3,500 nodes where the house engine searched 200,000. With the old settings, L4 to L6 scored 67–81% against their old selves (L4 73%, L5 81%, L6 67%), and L7 and the captain at the first settings tried 83–85%.
- **Neutro got stronger, as asked,** with the least work that does it. A million nodes was tried first: 7–0 against the old Neutro and 9–0 against the champion. 600,000 nodes won every game too (above), so more nodes would only lengthen its think and the phone's work; at 600,000 its middlegame reply takes 1.84 s here against the old Neutro's 2.08 s (below).
- **Story's last step is now a wall.** The champion scored 31% against the old Neutro and 0 of 12 against the new one. That follows from the brief (Neutro stronger, the champion unchanged) and from §24's rule that the boss is Neutro at full strength. If beating the ladder should stay within reach, the fix is a Story-only Neutro at about the old strength (§24 rejected it, so I didn't).
- **Settings tried and rejected** (new v old unless stated): L2 at 230/30% (33%, too weak); L4 at 80/9% (73%); L5 at 55/4.5% (81%); L6 at temperature 30 (67%), 45 (58%) and 50 (64%); L7 at 20,000 nodes and 20 (85%), 6,000 nodes and 25 (69%), 4,000 nodes and 32 (70% over 33 games: the band's edge) and 3,000 nodes and 35 (25%); the champion at 60,000 nodes, top 2, 10 (9 wins in 9) and 12,000 nodes, 22 (80% of 10); the captain at depth 5 and 35 (76%), and at depth 7 with 45 (63%) and 52 (63%). That last one was inside the band but **beat Dr. Ofori 60–40**: a depth-7 search with three lines is 7,000–25,000 nodes in a middlegame, more than Dr. Ofori's 3,500, so "depth 7" was the bigger search however it looked. The captain is now limited by nodes, below Dr. Ofori's.

**Pip still plays like a beginner.** Tactical awareness, measured as §12 did over many trials in fixed positions (25 mate-in-one and 25 free-queen positions from the puzzle set, 8 trials each):

| Level | Mate in one, old → new | Free queen, old → new |
|---|---|---|
| L1 Pip | 59% → 63% | 60% → 55% |
| L2 Rosa | 71% → 78% | 71% → 71% |
| L3 Marco | 84% → 84% | 81% → 85% |
| L4 Priya | 94% → 89% | 88% → 87% |

(These are a different, harder set of positions than §12's, so compare across, not with §12's table.) Pip still misses a mate in one a third of the time and leaves a free queen nearly half the time, and its mistakes come from the same 1-ply tunnel vision.

**The steps, new engine against itself** (the ladder, 20 games each), beside §12's and §24's:

| Pair | Old | New |
|---|---|---|
| L2 v L1 | 95% | 88% |
| L3 v L2 | 98% | 90% |
| L4 v L3 | 90% | 83% |
| L5 v L4 | 94% | 95% |
| L6 v L5 | 88% | 93% |
| L7 v L6 | 78% | 73% |
| Captain v L6 | 80% | 55% |
| L7 v captain | 75% | 65% |
| Champion v L7 | 88% | 65% |
| Neutro v champion | 69% | 100% (12–0) |

**Labels:** the levels kept their strength, so they keep their labels (§12, §24): 200 to 2000, and 1750 and 2250 for the captain and the champion. **Neutro: 2700, up from 2400.** It won all 8 games against its old self and all 12 against the champion. With 95% confidence, 8–0 is at least about 140 points: above 2,540 on these labels, or about 2,730 on §12's Stockfish scale, where the old Neutro was ≈ 2590 (its 2400 label was the conservative one). The matches can't say how far above, because nothing in the app scores against it. 2700 is a round label at that floor, not a measurement.

### The review, feedback, Try again and puzzles

- **The thresholds stay as they were.** The categories' cut-offs (0.10, 0.20, 0.30 of win chance) and the win-chance curve are Lichess's, fitted to Stockfish's centipawns. The house engine was read through them as an approximation; Stockfish is what they were made for. Accuracy (Lichess's formula) likewise.
- **Budgets:** the review and feedback search each position to 50,000 nodes with the two best lines (`ANALYSE`, as before); a hint 300,000 nodes (the old hint searched 600,000 house nodes); a puzzle verdict or Try again's check searches both moves side by side in one search, 100,000 nodes each (`PUZZLE`, as before). Stockfish at 50,000 nodes reaches depth 12–14 in a middlegame; the house engine reached about 7.
- **One change to the rules: any checkmate is a Best move.** Stockfish sometimes prefers a different mate in one from the one played (in G1a it picks 4.Bxf7#, the game played 4.Qxf7#), and calling a mate "Excellent" read as a criticism. It's one line in `classify`, unit-tested.
- **Label changes on the fixed games.** `node tools/calibrate.mjs labels` reviews the four fixed games (REVIEW.md's G1a, Légal's mate, G2 and G3: 154 moves) with the old engine and the new, and a referee: the same Stockfish at 2,000,000 nodes per position, 40 times the review's budget. 82 of 154 moves keep their category. Of the 72 that change, **the referee agrees with the new label on 45 and with the old on 13**; in the other 14 it disagrees with both, mostly by one step (Good/Excellent, Inaccuracy/Mistake). Accuracy (White/Black), old → new → referee: G1a 81.9/30.6 → 86.9/21.4 → 89.9/20.6; Légal's mate 98.6/54.7 → 95.8/53.7 → 96.5/54.7; G2 70.2/80.8 → 73.4/83.7 → 73.8/83.6; G3 85.9/94.6 → 81.4/87.8 → 78.6/85.4.
  - **The house engine missed tactics Stockfish sees.** G3's 12.Qxe4 was "Best" and is now a Blunder: 12.Qh6 or Qf4 keeps White about +5.5, and after Qxe4 it's +1.7 (the referee agrees, at depth 22). 24.Bb4 (Good → Blunder), 33.Rd2 (Inaccuracy → Blunder) and G2's 12…Bd7 (Inaccuracy → Blunder) are the same kind.
  - **And saw ghosts.** G2's 15.Qxc7 (Blunder → Inaccuracy), G3's 36.Ne4 (Mistake → Good) and 22…Bg4+ (a Missed mate in 3 → Excellent) were horizon effects of the house search.
  - **Slower mates aren't missed chances.** G2's 24…Nf3+ was "Missed chance, mate in 1" (24…Nd3# was there). Stockfish sees that 24…Nf3+ still mates, so by §19's rule ("still mating, just slower") it's Excellent, as the referee says.
  - **Moments REVIEW.md named, and what they are now:** G1a's 3…Bb7 is still a Blunder (allows mate in 1); Légal's 5.Nxe5 is still Brilliant and 5…Bxd1 a Blunder (allows mate in 2); G2's 19.Nxe4 is still a Blunder, but 19…dxe4 is an Inaccuracy, not a Missed chance, and 20.c4 a Mistake, not a Blunder (the referee: an Inaccuracy); G3's 37.fxe4 is a Mistake, not a Blunder (the referee agrees), 38.Kf2 still "allows mate in 2, Re1 was better", and 25.Rxe6 is still fine. `test/review.test.mjs` asserts the new labels.
- **Puzzle verdicts:** §22's measurement rerun on Stockfish (`node tools/calibrate.mjs puzzles`): every solver move of every tenth shipped puzzle (300 puzzles, 703 moves), and for each the three most plausible other moves (checks, then captures: 2,091 in all), each judged beside the puzzle's move in one search, as the app judges.
  - **No wrong move was accepted: 0 of 2,091**, and still 0 without the "sees" rule, which the house engine needed to stop it accepting 11 (§22). The rule stays: it costs nothing, and it's the guard if a puzzle is ever deeper than the search.
  - **Every mate in the lines was found** (312 of 312), as before.
  - **It sees the puzzle's move as clearly winning in 330 of the 391 winning-line moves (84%), and 141 of 158 last moves (89%)**. §22 reported about half for the house engine, counted over a differently defined set of steps, so compare loosely: an equally good second solution is now recognised far more often.
  - **Time:** a verdict (one search, 200,000 nodes for the two moves) took 418 ms at the median, 633 ms at the 95th percentile and 1.5 s at worst in Node (on a core shared with another match for part of the run), against about 0.2 s for the house engine's two shorter searches. The cap is 1 s (0.5 s a move), the watchdog 6 s; "Checking…" shows a little longer.
- **Courses:** every line passes the check against Stockfish, with one change. In the Italian's …d6 line, the review at 50,000 nodes calls 7.O-O an Inaccuracy (it wants 7.h3), with or without the earlier positions in its hash; at 2,000,000 nodes 7.O-O is Excellent. A course move your own review then marks as an error is what §32 rules out, so the line now plays 7.h3, 8.O-O, 9.Nc3 (all Best or Excellent). The notes follow the new order, with one new note for 7.h3 (it stops …Bg4 pinning the knight), short enough for the iPhone SE's note box. The test's controls changed too: the Caro-Kann's 6…Nf6 is now an Inaccuracy (it was a Mistake), so the Mistake control is 2…f6 against the Italian, and the Queen's Gambit Declined, which §32 left out because the house engine called 2…e6 an Inaccuracy, passes (it's all book).

### Measured in WebKit

**Setup.** `tools/perf.mjs`: Playwright's WebKit (the engine iOS Safari uses), 393×852, touch, the installed app served from its service worker, pinned to two CPU cores with `taskset`. An iPhone 14 Pro's A16 has two performance cores (and four efficiency cores); this machine's cores are 2.1 GHz Xeons, which I expect to be slower per core than the A16's 3.46 GHz cores, so these times should be on the slow side of the phone's. That's an approximation, not a measurement of an iPhone: it can't show thermal throttling, iOS's memory limits, or Safari's own WebAssembly speed. Run on both builds:

| | Before (house engine, `101ea79`) | After (Stockfish) |
|---|---|---|
| Launch: Options opens after the first tap, at | 434 ms | 443 ms |
| Launch: worst input delay / worst response, 8 taps over 3 s | 34 / 22 ms | 81 / 25 ms (one run; the other five 6–10 ms) |
| First computer move after launch, Tomasz (you're Black) | 1.19 s | 1.13 s |
| First computer move after launch, Neutro | 2.87 s | 2.83 s |
| Hint, middlegame | 1.32 s | 1.31 s |
| Neutro's reply, middlegame | 2.08 s | 1.84 s |
| Full-game review, G3 (78 moves) | 6.6 s (6.3–6.9) | 11.3 s (10.9–11.9) |
| Memory, the page's process: first frame / engine ready / both searching | 285 / 340 / 376 MB | 286 / 463 / 482 MB (496 at most) |

Medians: six runs each, four for the review and memory, in two rounds that alternated the builds on the same two cores (1 and 3) while calibration matches ran on the other two. "After launch" counts from navigation. Offline (step 6, the server stopped): the computer's first move came at 1.0–1.2 s on both builds.

- **Everything the player waits on is the same or quicker,** except the review: Stockfish's 50,000 nodes with two lines take about 1.7 times as long as the house engine's search did. The review fills in move by move as you read it; the whole game takes 11 s here. I kept the budget: at fewer nodes the Courses check and the labels above would need redoing, and the review is the one thing nobody is waiting on to make a move.
- **The first tap isn't blocked.** Stockfish's loader and wasm load in the worker, after first paint; the 81 ms delay was one tap in one run (the old build had 34 ms once), inside the 100 ms budget (§15).
- **Memory is about 110–120 MB more** with both instances running (see "Two instances" above).

**Sizes** (every file the service worker caches; gzip at level 9, images and sounds raw):

| | Before (`101ea79`) | After | Change |
|---|---|---|---|
| Precache | 26 files, 827,759 B (314,654 B gzip) | 27 files, 2,689,579 B (1,516,761 B gzip) | +1,861,820 B (+1,202,107 B gzip) |
| of which the Stockfish wasm | – | 1,845,971 B (1,194,302 B gzip) | |
| JavaScript | 414,850 B (116,301 B gzip) | 430,699 B (124,106 B gzip) | +15,849 B (+7,805 B gzip) |

- **That breaks §15's 500 KB first-install budget by more than §22 did.** The first install goes from about 315 KB to about 1.5 MB over the wire, or 2.2 MB if Pages doesn't compress wasm (I couldn't check before it's deployed). That's a few seconds on 4G. The brief asked for Stockfish in the app and offline from the start, and the lite build is the smallest Stockfish with its network; the full one is tens of megabytes.
- **Every update downloads it again:** the service worker's install fetches every file fresh into the new version's cache (`cache: 'reload'`, so a version is never stitched from stale files). That's about 1.2–1.85 MB per update, depending on whether Pages compresses it. Rejected: carrying the wasm over from the old cache, which saves that download but adds a path where a stale file could survive an update; worth it only if updates over mobile data become a problem.

### Not verified (needs the phone)

- **Heat and battery.** Two Stockfish instances searching at once is more sustained work than the house engine did. Neutro's 600,000 nodes a move and the review's 79 searches are seconds of one core each; I couldn't measure how warm the phone gets over a long session.
- **Memory limits.** 482 MB is WebKit's figure on Linux; iOS kills a web page that uses too much, at a limit I can't see from here.
- **Speed on the A16.** The table above is a stand-in. If Neutro or the review is slower on the phone than here, the caps keep it bounded (Neutro 6 s, the review 0.4 s a position).

### Rejected

- **One instance shared by everything.** Feedback would stop the opponent's search or wait for it, and the review would take the opponent's hash, changing its play (§20's reasons, unchanged).
- **Terminating the worker to stop a search** (the old way). It would mean fetching and compiling the wasm again each time.
- **`UCI_Elo` / `Skill Level`:** above.
- **Time-limited levels:** strength would depend on the phone.

## 34. Home, reorganised: five ways to play, reached one way

- **Asked for:** players say Home is "difficult to navigate and very disorganised". Reorganise Home and the navigation around it so every mode is easy to find and the screen reads in a clear order, on an iPhone 14 Pro installed from Safari (393×852 pt, 59/34 pt safe areas). Not a restyle: §23's warm charcoal, portraits, brass for the start button and what's chosen, and ivory focus stay. No feature lost, no common path slower than §23's table, saves and settings unchanged. Written after a diagnosis on the shipped build and before the code; the measured parts were filled in at the end.

### Diagnosis (the shipped build, `0d4c460`, Chromium at 393×852 with 59/34 insets: `review/nav/before/`)

The brief's four readings, checked against the build:

1. **Five ways to play, reached three ways: confirmed.** Computer, Two players and Puzzles are tabs; Story is a 11.6 px icon button in the header beside Records and Settings; Courses is the third row inside the Puzzles tab. Nothing on Home says there are five, or that Story and Courses are peers of the other three.
2. **Resume cards fill the first screen: confirmed, and worse with large text.** Measured with a game, a puzzle, a Story game and a course drill all in progress: the cards run from 119 to 448 px (39% of the screen), the tabs start at 464, and the second row of opponents ends at 743, under the start button's fade (718). At iOS's first accessibility text size the cards end at 822: the first screen is nothing but cards, and the tabs are off it.
3. **Two start buttons compete: confirmed.** The first card has a brass round play button, the same brass as the start button at the foot, so the screen offers two primary actions. §23 kept brass for "the start button and whatever is chosen"; the card broke that rule.
4. **Unclear labels: confirmed.** "Rated 1401" is the puzzle's rating, set as a title in the same serif as "1,350 Puzzle rating" (yours) in the Puzzles tab. "Line complete" appears when a finished course line is on the board, with a play button that goes back to a line that's over.
5. **The nameplate behind the start button: confirmed with one card,** not with none. With one game in progress the plate is in view but Move feedback (724–777) is under the fade; with none, everything down to Move feedback is above it (feedback ends at 671).
6. **Also found:** the header's three labels at 0.68 em are the smallest text on Home, though they lead to whole screens; with large text the header wraps onto two lines and the three tabs onto two rows (215 px).

**The history.** §23 counted taps and kept three tabs over a hub. §24 and §32 then each needed a home for a new mode and, to avoid a fourth tab on an SE, put Story in the header and Courses inside Puzzles. That's how five peers ended up in three places. PR #20 (§24 as first numbered, reverted in `9cbdd18`) went the other way: a hub, a bottom tab bar, pushed set-up screens, a new display font (Nunito), redrawn portraits and a puzzle world, modelled on a commercial app's screenshots. It was reverted because it looked worse and felt machine-made. Its own notes record the costs: more art, a slower first tap, and one more tap for move feedback.

### Benchmarks

I couldn't install apps here, and both publishers' pages refused automated fetches, so this is from search-engine extracts of their own announcements and help pages.

- **Chess.com (iOS/Android, v4 onwards):** a navigation bar always at the bottom, with **Play, Puzzles and Lessons** as separate entries; bot games are reached from **Play Bots** on Home or from **Play**, then a bot list with the colour chosen just above the start button ([v4 announcement](https://www.chess.com/news/view/chesscom-v4-ios-android), [Play bots help](https://support.chess.com/en/articles/8614091-how-can-i-play-against-the-chess-com-bots)). **Taken:** lessons (here, Courses) are a peer of puzzles, not inside them; colour sits by the start button (already §23). **Not taken:** the bottom bar, and two routes to the same mode.
- **Lichess mobile:** its July 2025 changelog lists "New learn tab and revamp menus": learning material moved out of other menus into a section of its own; ongoing games are marked on Home, and the May 2026 changelog has "Make settings / inbox more discoverable" ([official release post](https://lichess.org/@/Lichess/blog/mobile-app-official-release/wiwu6goO), [changelog, May 2026](https://lichess.org/forum/lichess-feedback/lichess-changelog-may-2026)). A 2024 critique of its iOS app counted "twelve various ways to launch a game" on one screen ([Pratt IXD](https://ixd.prattsi.org/2024/09/design-critique-lichess-ios-app/), cited in §23). **Taken:** learning as its own section; what's in progress shown compactly at the top of Home; one entry per mode. **Not taken:** a customisable Home (a setting nobody asked for).
- **Apple's Human Interface Guidelines** (as in §23): tabs switch between peer sections at the same level. All five modes are peers, so they're one set of tabs.

Nothing is copied: no layout, artwork, wording or colour from either app.

### Navigation model

**One Home, read top to bottom: what's in progress, the five ways to play, the one you've chosen, and its start button.** Records and Settings stay as the two labelled tools in the header. Nothing else changes level.

1. **In progress** (only when something is): one quiet grouped list, a row per thing you can go back to, each with its small board, who or what, and where you are. No brass and no play buttons: a chevron says the row goes somewhere; the brass start button at the foot is the only primary action on the screen. What's on the board comes first, then the rest in tab order.
2. **The five ways to play, as five tabs in one row:** **Computer, Two players, Story** (games), then a wider gap, then **Puzzles, Courses** (practice). Each tab's panel holds what that mode needs before it starts, and the start button starts it:
   - **Computer:** the line-up, the nameplate, You play, Move feedback (unchanged).
   - **Two players:** the names, the head-to-head, who plays White, Turn the board (unchanged).
   - **Story:** where you are ("6 rungs climbed. Ines is next."), the club rules in one line, and the **room you're climbing in**, as the ladder's own plates (beaten ones ticked, the next marked, those above dimmed). A plate opens its challenge, as on the ladder. **The Ladder** row opens the whole ladder, its own screen as before. Start: "Play Ines as White · Rung 7 of 10 · club rules", or "Continue against Ines".
   - **Puzzles:** your puzzle rating ("Your puzzle rating"), Puzzle of the day, Theme, Difficulty, How your rating changes. Courses moves out.
   - **Courses:** what's due, the four courses as the rows the Courses screen had (key position, side and moves, progress, "1 due"), and the explanation. A course row opens that course (its lines) on the Courses screen, as before. Start: what the Courses screen's button said: "Drill 1 due line · Italian Game", "Learn · Giuoco Piano: c3 and d4".
3. **The start button,** fixed at the foot as in §23, naming what it starts.

**Story's and Courses' cards don't play on a tab switch.** Selecting a tab (by tap, or by arrow keys, where selection follows focus) never opens an overlay. The prologue and a first win's words play when you press Story's start button or open the ladder, as they did when the ladder opened.

**Launch:** unchanged (§22, §24, §32): something in progress opens on the board; otherwise Home on the tab you used last. With Courses last and no line in progress, Home opens on the Courses tab (it used to open the Courses screen over the Puzzles tab).

**Why five tabs fit now, when §24 and §32 rejected a fourth.** Both rejections were about an iPhone SE: seats squeezed to about 80 px and Move feedback pushed under the start button. The target is now an iPhone 14 Pro, and the seats change shape: the art stays, the labels drop to 0.7 em, and "Two players" takes two lines. At 393 pt each seat is about 66 pt wide; on an SE about 62. Where the words don't fit (wider fonts, large text), the row breaks between the two groups (games, practice), never in the middle of one.

### Mock-up (settled before building; `review/nav/after/` is the result)

```
Everything in progress (393×852)              Story tab                                 Courses tab
┌─────────────────────────────────────┐      ┌─────────────────────────────────────┐   ┌─────────────────────────────────────┐
│ ♞ NeutroChess       🏆Records ⚙Settings│      │ ♞ NeutroChess       🏆Records ⚙Settings│   │ ♞ NeutroChess       🏆Records ⚙Settings│
│ ┌─────────────────────────────────┐ │      │ ┌☺ ┐┌♔♚┐┌ ╪ ┐  ┌♞★┐┌ 📖┐             │   │ ┌☺ ┐┌♔♚┐┌ ╪ ┐  ┌♞★┐┌ 📖┐             │
│ │▦ You v Tomasz                  ›│ │      │ └Com┘└Two┘└Sto┘  └Puz┘└Cou┘           │   │ (Courses chosen)                    │
│ │  Your game · Move 3 · Your move │ │      │       ▔▔▔ (Story chosen)            │   │ 1 line due for a drill.             │
│ │▦ Mate in 3                     ›│ │      │ 6 rungs climbed. Ines is next.      │   │ OPENINGS                            │
│ │  Puzzle · Rated 1401 · White..  │ │      │ Club rules: no takebacks, no hints. │   │ ┌▦ Italian Game   [1 due]──────────┐│
│ │▦ You v Ines                    ›│ │      │ II. THE LONG TABLES                 │   │ │  White · 1.e4 e5 2.Nf3 Nc6 3.Bc4 ││
│ │  Story · Rung 7 · Move 2 · …    │ │      │ ┌ 7 (☺) Ines   Rated 1750  [Next] ┐ │   │ ├▦ London System ──────────────────┤│
│ │▦ Giuoco Piano: c3 and d4       ›│ │      │ ├ 6 (☺) Aiko   Rated 1500     ✓ ─┤ │   │ ├▦ Caro-Kann Defence ──────────────┤│
│ │  Drill · Italian Game · Move 4… │ │      │ └ 5 (☺) Tomasz Rated 1100     ✓ ─┘ │   │ └▦ Nimzo-Indian Defence ───────────┘│
│ └─────────────────────────────────┘ │      │ ┌ The Ladder                     › ┐ │   │ Learn a line move by move, then …   │
│ ┌☺ ┐┌♔♚┐┌ ╪ ┐  ┌♞★┐┌ 📖┐             │      │ └ All ten rungs. Replay any you've … ┘ │   │                                     │
│ (Pip)(Rosa)(Marco)(Priya)            │      │                                     │   │                                     │
│ ((Tomasz))(Aiko)(Dr. Ofori)(Neutro)  │      │ [   Play Ines as White            ] │   │ [   Drill 1 due line              ] │
│ [   Play Tomasz as White          ]  │      │ [   Rung 7 of 10 · club rules     ] │   │ [   Italian Game                  ] │
└─────────────────────────────────────┘      └─────────────────────────────────────┘   └─────────────────────────────────────┘
```

### Wording

- **In progress rows** name the thing, then what it is and where you are, in one quiet line: "You v Tomasz / Your game · Move 3 · Your move"; "Mate in 3 / Puzzle · Rated 1401 · White to play"; "You v Ines / Story · Rung 7 · Move 2 · Ines to move"; "Giuoco Piano: c3 and d4 / Drill · Italian Game · Move 4 of 11". "Rated 1401" now follows the word Puzzle in small type, and Home's rating reads **Your puzzle rating**, so the two numbers say whose they are.
- **Finished things on the board** say so: "Last game · You lost · 20 moves" (as before), "Last puzzle · Solved", "Last drill · Italian Game · Finished". A chevron, not a play button: the row goes back to the board, it doesn't start anything.
- **VoiceOver** labels keep their wording ("Continue your game against Tomasz. Move 3 · Your move.").
- **Options:** Home's line under it becomes "Play anything" (was "Games & puzzles", which left out Story and Courses).

### What doesn't change

Every id the tests and other screens use for these controls, the start button, the line-up, the nameplate, the colour control, the two-player names, Records, Settings, the ladder screen and its cards, the Courses screen's course view, the import sheet, the Options sheet, the result card, and launch. No new colours, fonts, images or components: the In progress list is the resume cards' parts in one tray; the Story panel is the ladder's plates; the Courses panel is the Courses screen's rows; the tabs are §23's seats. The one new drawing is a 24-unit open-book glyph for the Courses tab, in the header tools' stroke style; the Story tab uses the ladder glyph that was its header button.

### Saved data

Nothing new. `settings.mode` gains no values: it already held `'story'` and `'course'` (§24, §32), and now the Story and Courses tabs write them too, as the Puzzles tab writes `'puzzle'`. The release before this one reads `'story'` with no Story game as the Computer tab, and `'course'` as the Puzzles tab with the Courses screen, so a revert opens Home somewhere sensible and loads every save.

### Tap counts, before and after

Counted as in §23: "from Home" starts on Home, "from a game" on the board, "at launch" where the app opens with nothing in progress (Home, on the tab you used last). `nav.spec.js` walks every "after" path by tap and counts the taps.

| Path | Before | After |
|---|---|---|
| Resume a game, from Home | 1 (its card) | 1 (its row) |
| Resume a puzzle, from Home over a game | 1 | 1 |
| Resume a Story game or a course line, from Home | 1 | 1 |
| Back to a game, from a puzzle | 3 (Options, Home, the game's card) | 3 |
| Rematch the last opponent | 1 from the result card; 1 at launch | 1; 1 |
| Today's puzzle | 2 at launch (Puzzles, Puzzle of the day), 1 on the Puzzles tab; 4 from a game | 2, 1; 4 |
| New game against a chosen opponent | 2 at launch; 5 from a game in progress; 3 from the result card | 2; 5; 3 |
| Two-player game / a puzzle, from the Computer tab | 2 | 2 |
| Change colour or feedback, then play | +1 each | +1 each |
| A setting | 2 at launch (Settings, the setting); 2 from a game | 2; 2 |
| Records | 1 from Home; 2 from a game | 1; 2 |
| **Story: the next rung** | 2 at launch (Story, Play); 4 from a game | 2 (Story, Play), **1** when Story was your last tab; 4 |
| **Story: replay a beaten rung** | 3 from Home (Story, the plate, Play) | 3 in the room you're climbing in (Story, the plate, Play); **4** in an earlier room (Story, The Ladder, the plate, Play) |
| **Courses: the next drill** | 3 at launch (Puzzles, Opening courses, Start), 1 when Courses was last (it opened the Courses screen); **5** from a game | **2** (Courses, Start), 1 when Courses was last; **4** (Options, Home, Courses, Start) |
| **Courses: a chosen line** | 4 from the Computer tab (Puzzles, Opening courses, the course, the line) | **3** (Courses, the course, the line) |
| **Start from a position** | 2 and the paste, from the Computer or Two players tab | 2 and the paste |

**One path is a tap longer: replaying a rung in an earlier room** (for example Pip, once you're on the long tables). I accepted it. Replays never move you up, so they're the rarest thing Story offers; the room on Home holds the rungs you're most likely to replay (the ones just beaten, and the one you're stuck on); and the whole ladder is one row away, labelled. Showing all ten plates on Home to save that tap would make the Story tab about 800 pt long, most of it plates you can't play yet.

### Alternatives rejected

- **PR #20's hub and bottom tab bar.** It was reverted for looking worse, and §23 had already counted its cost: every mode one level down, a tap more to choose an opponent. A bottom bar would also be a second navigation system above the home indicator, beside the start button.
- **Courses as a fourth header button beside Story.** Cheap, but it keeps two of the five modes looking like utilities, in the smallest text on Home, and at SE width the header would wrap.
- **A Story banner or a Courses card above the tabs.** That's a third kind of entry again, and it would sit where In progress sits, competing with it.
- **The whole ladder in the Story tab.** About 800 pt of plates, most of them locked; the room you're in carries the decision, and the ladder is one row away.
- **A horizontal carousel for In progress.** One row in view, the rest hidden behind a swipe that VoiceOver users find by accident. A vertical list shows all four in 241 pt.
- **One In progress row plus "2 more".** Saves space but makes resuming the second thing 2 taps, against §23's one.
- **Tabs as a text-only segmented control.** It fits easily, but loses the seats' art (the Computer seat shows who you picked) and reads as a filter, not as five places.
- **Puzzles and Courses as one Practice tab with sub-tabs.** Nested navigation: the "row inside another tab" this section set out to remove.

### Why this doesn't repeat PR #20

PR #20 changed the structure and the look at once, and the look is what players rejected: a new font, new portraits, new colour, a layout borrowed from another app. This changes only where things are. Every part on the new Home already shipped: §23's seats are the tabs, the resume cards' boards and words are the In progress rows, the ladder's plates are the Story panel, and the Courses screen's rows are the Courses panel. There's one new drawing (the book glyph, in the header tools' stroke). The brass rule is tighter than before: the start button, the chosen seat's bar, the chosen opponent and colour, and, inside the Story and Courses tabs, the plates' own Next, ticks and "1 due", exactly as on the ladder and Courses screens they came from. No path an existing player uses got longer, except the replay above. The before and after stills are side by side in `review/nav/` at the iPhone 14 Pro's size, with its insets, so the comparison is the one players will make.

### Built (measured at the end)

**Measured** in Chromium at 393×852 with 59/34 insets (`review/nav/after/`), before → after:

| | Before | After |
|---|---|---|
| Four things in progress: the list | 119–448 (329 pt, 39% of the screen) | 119–360 (241 pt) |
| Four in progress: the tabs | 464 → | 376–464 |
| Four in progress: the line-up's second row ends | 743, under the start button's fade (718) | 664, above it |
| One in progress: the nameplate | in view; Move feedback under the fade | 500–605, in view, and the colour control too (619–700); Move feedback (712–764) meets the fade and scrolls up |
| Nothing in progress | everything to Move feedback above the fade | the same (Move feedback ends at 680) |
| Large text, four in progress: the list ends | 822 (the first screen is only cards) | 632 (the tabs start on the first screen) |
| The tabs at 393 / 375 pt | three, about 112 / 106 pt wide | five, 66–67 / 62–64 pt wide, 88 / 84 pt tall, one row |
| The tabs with large text | two rows, 215 pt | games then practice, two rows, 204 pt |

With four things in progress the page scrolls: the nameplate starts above the fade and continues under it, as any list continues. Nothing is out of reach: at the end of the scroll every control is above the start button (the layout tests check it at the top and the bottom of every tab).

**Changed while building:**

- The Courses screen now shows one course; its back button goes back to where you came from (Home or the game). It used to hold the list too, and back went from a course to the list; the list is Home's Courses tab now.
- The club rules on Home's Story tab are the ladder's full sentence ("no takebacks, no hints, no move feedback"), not the mock-up's shorter one: Story ignores move feedback, and that's the one rule a player might not expect.
- With Story as your last tab and no Story game, launch opens Home on the Story tab, as the Puzzles tab does (§22).
- Options' Home line reads "Play anything", not the plan's "Every way to play": with GitHub's wider fonts that wrapped to two lines beside Records' one, and the two titles stopped lining up (`home.spec.js` caught it).
- The In progress separator between what a row is and where you are ("Puzzle · Rated 451") is drawn by CSS between two spans; VoiceOver reads each row's own label, which is unchanged.

**Tests:** `nav.spec.js` walks every path in the table above and counts the taps (8 tests). `home.spec.js`: the five tabs by name, the header's two tools, arrow keys across both groups and wrapping, and a new test for the tab row at SE, 393×852 and large text (one row, or two split between games and practice; every tab at least 44 pt with its label whole); the large-text and SE layout tests now cover all five tabs. `story.spec.js` and `courses.spec.js` reach Story and Courses through their tabs, and check the Story tab's status, room and start button, and the Courses tab's status, rows and start button. `responsive.spec.js`'s dead-button checks now include the Story and Courses tabs, Home's room plates and the Courses tab's rows.

**Sizes:** `app.js` +21 lines net (the Story and Courses panels, mostly moved from the ladder and Courses screens), `styles.css` +5, `index.html` +17. No new assets apart from the 24-unit glyph.

## 35. Two more opening courses: the Scotch Gambit and the King's Indian

- **Asked for:** add the Scotch Gambit (for White) and the King's Indian Defence (for Black) to the courses.
- **Content only.** §32's courses are generic: Home's Courses tab, each course's screen, Learn, Drill, the schedule, the saves and the game report's link all read `COURSES` in `src/course.js`. So this adds two entries there and changes no code. The list now runs White's courses, then Black's: Italian, London, Scotch Gambit, Caro-Kann, Nimzo-Indian, King's Indian. Existing progress is keyed by course and line ids, which are unchanged.

  | Course | Side | Lines |
  |---|---|---|
  | **Scotch Gambit** (1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4) | White | 4…Bc5 5.c3 Nf6 6.e5; 5…dxc3 and the f7 trick; 4…Nf6 5.e5 |
  | **King's Indian Defence** (1.d4 Nf6 2.c4 g6) | Black | Classical (5.Nf3 and 6.Be2); Sämisch (5.f3); Four Pawns (5.f4); Fianchetto (3.Nf3 and 4.g3) |

- **Why these lines.**
  - **Scotch Gambit:** 4…Bc5 and 4…Nf6 are Black's two main replies.
    - After 4…Bc5 5.c3, the line teaches both answers: 5…Nf6, met by 6.e5, and the pawn grab 5…dxc3.
    - Against 5…dxc3, White plays 6.Bxf7+ Kxf7 7.Qd5+ and wins the bishop on c5 back with check. The review rates Bxf7+ Brilliant and Qd5+ Great. After 9.Qxc3, material is level and Black can't castle.
  - **King's Indian:** the four set-ups a club player meets most. The Classical teaches the closed-centre plan: …Ne7, …Nd7 and …f5.
- **Checked by the engine, as §32 requires, now Stockfish (§33):** the unit test's check at the review's 50,000 nodes passes for all 7 lines (135 plies).
  - **Scotch Gambit, White's 31 moves:** 18 Book, 8 Best, 3 Excellent, 1 Great and 1 Brilliant. Black's 28 are 17 Book, 8 Best, 2 Excellent and 1 Good.
  - **King's Indian, Black's 38 moves:** 31 Book, 3 Best, 3 Excellent and 1 Good. White's 38 are 32 Book, 3 Best, 2 Excellent and 1 Good.
  - Neither course has an Inaccuracy by either side.
- **Rejected by the engine, not by taste:**
  - **The gambit accepted the classical way** (5…dxc3 6.Nxc3 d6 7.Qb3 Qd7 8.Ng5): the review calls 8.Ng5 an Inaccuracy. With 8.Nd5 instead, White's natural 9.O-O is one too. The f7 trick replaced it.
  - **4…Bb4+ 5.c3 dxc3:** the review calls 6.bxc3 and then 7.e5 Inaccuracies. It wants 6.O-O, which leads to sharp lines with pieces hanging on both sides, too sharp for a club course.
  - **7…Ke8 in the f7 trick:** the review then wants 8.Qh5+, not 8.Qxc5. The course teaches 7…Kf8, the move the engine plays.
- **Not covered, and why:**
  - In the Scotch Gambit: 4…Bb4+ (above), and 4…Be7 (quiet; 5.Nxd4 wins the pawn back).
  - In the King's Indian: the Averbakh (5.Be2 and 6.Bg5). It was checked and is clean, but was left out to keep four lines like the other Black courses. Also anything deeper in the Classical: the Bayonet (9.b4) and the Petrosian (7.d5).
- **A transposition between two courses, kept on purpose.** After 1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4 Bc5 5.c3 Nf6, the position is the same as the Italian's Giuoco Piano after 5…exd4.
  - The Italian takes back (6.cxd4); the Scotch Gambit pushes (6.e5). The review marks both as Book.
  - §32's rule that a course never asks for two moves in one position is per course, and each course teaches its own repertoire, so both stay. The note at 6.e5 says so ("Your Italian course takes on d4 in this same position").
  - The game report's link follows the game: 6.cxd4 leads to the Italian, 6.e5 to the Scotch Gambit.
- **The notes**: the longest pair shown together (the opponent's note, then yours) is 111 characters, against 127 for the longest that already fitted three lines at 375 pt in GitHub's fonts (§32). The e2e note test measures every note of every line. Concrete claims were checked on the board, for example: Bb5 pins the c6 knight to the king (d7 is empty after …d5); Qc2 attacks e4 a second time; after …exd5 and cxd5, the rook on e8 and the knight on f6 both hit e4, which only the c3 knight guards.
- **Tests:** the unit tests cover the new lines unchanged (legal, engine-checked, consistent, found from a game). The e2e Courses tests count six courses and name them in order. A new e2e test learns a line of each through the UI to its summary: the Scotch Gambit's f7 trick as White, the King's Indian's Four Pawns as Black. Screenshots: `review/courses/393-02` (the list), `-10` to `-13` (each course, and Learn before 6.Bxf7+ and before 10…f5).
- **Size:** only `course.js` grows, from 18,007 to 23,678 B (6,500 to 8,057 B gzip). The precache is the same 27 files, now 2,699,790 B (+5,671) or 1,519,596 B gzip (+1,552).

## 36. More lines in each opening course

- **Asked for:** more lines in each of the six opening courses, so a player meets fewer positions the course didn't prepare. How many, and which, was mine to decide.
- **Decided:** two or three lines more per course, six lines each (22 → 36 opening lines, 249 new plies). Each answers the reply NeutroChess's own opponents play most often that the course didn't cover. Added lines come after the first ones, so ids, line numbers, moves and progress are unchanged. A course finished before keeps its tick, and its new lines show as new.

### How coverage was measured

`tools/course-coverage.mjs` (new, dev-only) asks: of what the ten computer opponents play against a course (the eight, plus Story's captain and champion, weighted equally), how much does the course prepare you for? You play the course's move wherever a line has one, transpositions included.

- **Repertoire:** the opponents' opening book (`repertoire.js`), walked exactly at each opponent's deepest preparation. Covered = the course has your move until the book or a line ends.
- **Played:** 200 games per opponent per course through the engine, as in the app: book, then Stockfish at the opponent's level. Two measures: the share of games that reach the end of a line, and the mean number of your moves the course had before the opponent left it.
- Only games whose first reply the course answers count (1…e5 for the Italian, 1.e4 for the Caro-Kann). The rest are other openings.

| Course | Side | Lines | Repertoire covered | Played: reached a line's end | Played: your moves prepared (mean) |
|---|---|---|---|---|---|
| Italian Game | White | 3 → 6 | 82% → 100% | 23% → 32% (of 850) | 5.6 → 6.4 |
| London System | White | 4 → 6 | 92% → 100% | 52% → 52% (of 1,947) | 5.6 → 5.8 |
| Scotch Gambit | White | 3 → 6 | 82% → 100% | 23% → 24% (of 866) | 5.6 → 6.0 |
| Caro-Kann | Black | 4 → 6 | 60% → 100% | 27% → 29% (of 1,329) | 4.0 → 5.5 |
| Nimzo-Indian | Black | 4 → 6 | 66% → 96% | 38% → 38% (of 531) | 4.6 → 5.1 |
| King's Indian | Black | 4 → 6 | 69% → 100% | 29% → 29% (of 531) | 5.4 → 6.6 |

- **Reading it:** the book is now covered everywhere except the Nimzo-Indian's Catalan (3.Nf3 d5 4.g3, 4% of its book). The played numbers move less. Once the book runs out, Stockfish at club levels scatters over many moves, so most games still leave the course before a line ends, but later: the moves-prepared column shows it. The Caro-Kann gained most (2.Nf3 was 40% of its book and left the course at move 2). The London gained least. Its new 1…Nf6 line follows the book's 5…g6, but in play most opponents are past their preparation by then (it's cut off per game), and Stockfish often picks 5…Qb6 (32 games), 5…Bf5 (25) or 5…Bd7 (15) instead.
- The numbers are for NeutroChess's opponents, not for people. They're what a player of this app meets.

### Lines added, and why

| Course | Line (name in the app) | Where it leaves the course's other lines, and its moves | Measured before |
|---|---|---|---|
| Italian | Petrov: 2…Nf6 | 2…Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.d4 d5 6.Bd3 Nc6 7.O-O Be7 8.Re1 | 18% of the book; 153 of 850 games left at move 2 |
| Italian | Giuoco Piano: 10…Na5 | the Giuoco to 10.Qb3, then 10…Na5 11.Qa4+ c6 12.Bxd5 Qxd5 | the most common exit from the Giuoco line (14 games) |
| Italian | Two Knights: 6…Bb6 | 3…Nf6 4.d3 Bc5 5.O-O d6 6.c3 Bb6 7.a4 a6 8.Bb3 O-O 9.Nbd2 | 13 games |
| London | Against 1…Nf6 and 3…c5 | 1…Nf6 2.Bf4 d5 3.e3 c5 4.c3 Nc6 5.Nd2 g6 6.Ngf3 Bg7 7.dxc5 O-O 8.Nb3 | 8% of the book; 154 games |
| London | Against …Qb6 after …Nc6 | the main line to 6.Ngf3, then 6…Qb6 7.Qb3 c4 8.Qc2 Bd7 9.e4 | 21 games |
| Scotch Gambit | Petrov: 2…Nf6 3.d4 | 2…Nf6 3.d4 Nxe4 4.Bd3 d5 5.Nxe5 Nd7 6.Nxd7 Bxd7 7.O-O Bd6 8.c4 c6 9.cxd5 cxd5 10.Nc3 Nxc3 11.bxc3 O-O 12.Qh5 | 18% of the book; 159 games left at move 2 |
| Scotch Gambit | Petrov: 3…exd4 | 2…Nf6 3.d4 exd4 4.e5 Ne4 5.Qxd4 d5 6.exd6 Nxd6 7.Bd3 Nc6 8.Qf4 g6 9.O-O Bg7 10.Re1+ | Black's other reply to 3.d4 |
| Scotch Gambit | Against 4…Nf6 5.e5 Ne4 | 4…Nf6 5.e5 Ne4 6.O-O d5 7.exd6 Nxd6 8.Bb3 | 18 games |
| Caro-Kann | 2.Nf3, and 6.g4 | 2.Nf3 d5 3.Nc3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.g4 d4 7.Ne2 c5 8.Bg2 Nc6 | 40% of the book; 488 of 1,329 games left at move 2 |
| Caro-Kann | Advance: 8.Nxd4 | the Advance to 7…cxd4, then 8.Nxd4 Nxd4 9.cxd4 Ne7 10.Nc3 Nc6 | 16 games |
| Nimzo-Indian | 2.Nf3, then 4.e3 | 2.Nf3 e6 3.c4 d5 4.e3 Be7 5.Nc3 O-O 6.Bd3 dxc4 7.Bxc4 c5 8.O-O a6 | 26% of the book; 123 of 531 games |
| Nimzo-Indian | London: 2.Bf4 | 2.Bf4 d5 3.e3 c5 4.c3 Nc6 5.Nd2 e6 6.Ngf3 Bd6 7.Bg3 O-O 8.Bd3 b6 | 5% of the book; 28 games |
| King's Indian | 2.Nf3, then 7.d5 | 2.Nf3 g6 3.c4 Bg7 4.Nc3 O-O 5.e4 d6 6.Be2 e5 7.d5 a5 8.Bg5 h6 9.Bh4 Na6 10.Nd2 Qe8 | 26% of the book; 134 games |
| King's Indian | London: 2.Bf4 | 2.Bf4 g6 3.e3 Bg7 4.Nf3 O-O 5.Be2 d6 6.O-O c5 7.c3 Nc6 8.h3 Qb6 | 5% of the book; 19 games |

- **Move orders are most of the gain.** 2.Nf3 in the Caro-Kann, Nimzo-Indian and King's Indian, and 2…Nf6 against the Italian and the Scotch Gambit, took players out of the course at move 2. Each new move-order line joins the course's own ideas where it can:
  - The Caro-Kann's 2.Nf3 d5 3.Nc3 is the Two Knights line's position (its note says so). After 5…e6, 6.d4 is that line again, so the new line teaches the other plan, 6.g4 (see below).
  - Against 2.Nf3 the Nimzo-Indian can't pin a knight that isn't on c3, so it plays …d5 (a Queen's Gambit Declined, like its line 4). The course's description says so.
- **The Petrov is answered differently in the two 1.e4 e5 courses, on purpose.** The Italian takes the pawn (3.Nxe5), the main line. The Scotch Gambit is a d4 course, so it plays 3.d4. That measured lower (after 3.d4 the opponents scatter: 3…Nc6, 3…d6, then 5…Bd6 or 5…Bb4+), but teaching 3.Nxe5 there would repeat the Italian's line word for word. As in §35, each course teaches its own repertoire.
- **Descriptions** were extended so a course still says what it's for: the Italian and Scotch Gambit "…then 2…Nc6 or 2…Nf6"; the King's Indian "1.d4, then 2.c4, 2.Nf3 or the London's 2.Bf4"; the Nimzo-Indian adds Nf3 and the London.

### Checked by the engine (the rule in §32)

- **The unit test passes for all 39 lines** at the review's 50,000 nodes. The 14 new lines, 249 plies, by course (your moves | the opponent's):

  | Course | Your moves | The opponent's |
  |---|---|---|
  | Italian (3 lines) | 21 Book, 5 Best, 3 Excellent | 19 Book, 4 Best, 3 Excellent, 1 Inaccuracy |
  | London (2) | 6 Best, 5 Book, 5 Excellent, 1 Good | 6 Best, 6 Excellent, 2 Book, 1 Good |
  | Scotch Gambit (3) | 15 Book, 11 Best, 4 Excellent | 12 Book, 11 Best, 3 Excellent, 1 Good |
  | Caro-Kann (2) | 7 Book, 7 Best, 4 Excellent | 8 Book, 6 Best, 2 Excellent, 1 Good, 1 Inaccuracy |
  | Nimzo-Indian (2) | 6 Book, 6 Best, 4 Excellent | 8 Book, 7 Best, 1 Excellent |
  | King's Indian (2) | 9 Book, 7 Excellent, 2 Best | 9 Book, 6 Excellent, 2 Best, 1 Good |

- **The two Inaccuracies are the opponent's,** which the rule allows: 11…c6 in the 10…Na5 line (after it the review has White about +0.6), and 6.g4 in the Caro-Kann's 2.Nf3 line.
- **6.g4 is a judgement call.** Probed 30 times per opponent after 5…e6, the opponents play 6.d4 41% (the Two Knights line, already taught), 6.h4 14%, 6.g4 10% and 6.g3 8%. 6.h4 is a little more common; I kept 6.g4 because it's a kingside pawn push a beginner needs a concrete answer to (…d4, then …c5 and …Nc6), and it's an Inaccuracy the course shows how to meet. 6.h4 is the first line to add next.

### The brief's leads, checked against the measure

- **Italian, 3…Bc5 4.c3 Nf6 beyond the Giuoco:** the measured exits were 10…Na5 (14 games), 9…Qe7+ (11), 9…Ne7 (11) and 10…Nce7 (10). 10…Na5 is added; 9…Qe7+ is rejected by the engine (below).
- **2…d6 (Philidor):** 1 of 850 Italian games and 5 of 866 Scotch Gambit games, all Pip's. Not added.
- **Giuoco 7…Nxe4:** 2 of 850. Not added.
- **Caro-Kann 3.f3:** 1 of 1,329, and 4 more by 2.Nc3 d5 3.f3. Not added.
- **King's Indian Averbakh (5.Be2 and 6.Bg5):** 1 of 531. Still clean (§35), still not added.
- **One path per line:** kept. Every new line is a single path, and no position asks you for two different moves within a course (the unit test).
- **The review's "Open the course" link** reads every line, the new ones included; the unit test that a game reaching each line's end links to that line passes for all of them.
  - **Changed:** the new answers to the London (the Nimzo-Indian's and King's Indian's 2.Bf4 lines) share up to 15 plies with the London's own lines, so courses for both sides now hold the same positions. The link took the first course on a tie, so a Black player following the Nimzo-Indian's line was sent to the London ("it teaches White's side") until the last move. `findCourse` now takes the player's side and prefers a course for it; with two players, or where only the other side's course has the position, it's as before. Unit-tested both ways.

### Rejected

- **By the engine:**
  - **Giuoco 9…Qe7+ 10.Qe2 Qxe2+ 11.Kxe2 Nxd5 12.Rhe1:** the review calls 11…Nxd5 a Blunder and the natural 12.Rhe1 another (it wants 12.Bxd5). Too sharp to teach as an answer.
  - **Scotch Gambit 4…Qf6 5.O-O Bc5 6.c3:** 5…Bc5 is a Mistake and 6.c3 a Blunder by White. 4…Qf6 (15 games) stays uncovered.
  - **London, 1…Nf6 with …g6, then 7.Bd3:** an Inaccuracy by White. The line takes 7.dxc5 instead, then guards the pawn with Nb3.
  - **London, 5…Qb6 6.Qb3 c4 7.Qxb6:** an Inaccuracy by White (it wants 7.Qc2). The 1…Nf6 line follows the book's 5…g6 instead, and the course already had six lines.
  - **London, …e6 and …Qb6, 7.Qb3 c4 8.Qxb6 axb6 9.e4:** 9.e4 is an Inaccuracy there. With 8.Qc2 Bd7, 9.e4 is Excellent; that's the line.
  - **London, …Qb6 met by 7.Rb1:** after 7…Bd6 the review marks four moves in a row as Blunders or a Missed chance.
  - **The 10…Na5 line to 13.O-O:** 25 plies, over the unit test's limit of 10 to 24; it ends at 12…Qxd5.
- **By choice** (six lines per course: the Nimzo-Indian's screen, the longest, already scrolls about a third of a screen past the button):
  - London 6…Nh5 (19 games), the Italian's 6…a6 (12) and 5…h6 (10) in the Two Knights, and 9…Ne7 (11) in the Giuoco: all engine-clean.
  - King's Indian 7.dxe5 after 2.Nf3 (11 games): clean at 24 plies.
  - Caro-Kann Advance 6.Be3 and 5.Be3: clean, fewer games than 8.Nxd4.
  - Nimzo-Indian Catalan 4.g3 (13 games, 4% of the book), 2.Nf3 e6 3.e3 and 3.Bf4: clean. 3.c4 is the book's move, so it won.

### Still not covered

The biggest exits after this change, in games out of 200 per opponent:

- **Italian:** Two Knights 6…a6 (12), Giuoco 9…Qe7+ (11) and 9…Ne7 (11), 5…h6 (10).
- **London:** after 1…Nf6 …c5 …Nc6 5.Nd2: 5…Qb6 (32), 5…Bf5 (25), 5…Bd7 (15). After 1…d5 …e6 4.Nd2: 4…Bd7 (20), 5…Bd7 (20), 6…Nh5 (19), 5…a6 (18).
- **Scotch Gambit:** 2…Nf6 3.d4 Nc6 (16), 4…Qf6 (15), 3…d5 (14), 4…Na5 (13).
- **Caro-Kann:** after 2.Nf3 (or 2.Nc3) … 5…e6: 6.h4 (62) and 6.g3 (35); and the Two Knights' 7th moves other than 7.Bd3: 7.exd5 (47), 7.Bg5 (44), 7.e5 (26).
- **Nimzo-Indian:** 2.Nf3 e6 3.e3 (32), 3.Bf4 (18), 3.Bg5 (13), and the Catalan (13).
- **King's Indian:** 7.Be3 (21) and 7.dxe5 (11) in the 2.Nf3 order, the Bayonet 9.b4 (13).
- **The weakest opponents** (Pip, Rosa) leave their small books early with moves no course would list (3…Nge7, 4…Rb8, 2.h3).
- **The opponents' book was not regenerated.** `make-repertoire.mjs` reads the courses into the book, but it needs the Lichess archive, and a rebuild would also change what the opponents play. So `repertoire-data.js` is unchanged, and the opponents play exactly as before.

### A finished course mustn't look failed

- Added lines carry `added: true`. They come after the course's first lines, so line 1 is still line 1, and no line is renamed or reordered. The unit test pins the first lines' ids and order, and a digest of their moves.
- `courseProgress` gains `earlier`: every line the course had before is learnt, and an added one isn't. Then:
  - Home's Courses tab keeps the course's tick and reads "3 lines learnt · 3 new".
  - The course screen reads "The first 3 lines are learnt. 3 new lines to learn." Each new line reads "New", with its count of moves ("New · 8 moves to learn" for the Petrov).
  - The start button offers the first new line: "Learn · Petrov: 2…Nf6", "Italian Game · line 4 of 6". Lines due for a drill still come first.
  - Learning every new line makes the course "Complete" again.
- No dates: the state comes from the lines, not from when this shipped. Someone who learns the first three lines from now on sees the same thing. That's accepted: it's true, and it reads as progress.
- Home's count "3 of 39 lines learnt" counts the new lines. That's a fact, not a failure.

### Saves

- **No format change.** Progress on a new line is a `course/line` entry like any other. A drill of a new line in progress is saved as before, with its moves.
- **The release before this one** (`de67eaa`, built from git) loads saves written by this one (`course-lines-old.spec.js`): progress on the new lines, and a drill of one in progress. It resumes that drill from its saved moves, finishes it, records it, and leaves every other entry alone. It shows the Italian as Complete (it knows three lines).
- **One limit, on rollback only:** if Next or Retry in the old release would start a new line (one queued by a drill), its `startLine` ignores line ids it doesn't know, so the button does nothing. The player can choose another line. Nothing is lost.

### The notes

- Every note was written for this change, in plain Australian English, for beginner to club level.
- **Fit:** the e2e note test measures every note of every line in GitHub's fonts (`tools/runner-fonts.conf`). Four line summaries didn't fit at first and were shortened. The longest new pair shown together is 123 characters (10…Na5); the longest new summary 124.
- **Claims checked on the board** with a script: what attacks, pins and guards what. It caught one false claim, now fixed: the London note at 6…Bg7 said the bishop "has left f8" so c5 was loose, but the f8 bishop never guarded c5 behind the e7 pawn. It now says "Nothing guards the pawn on c5."
- **Not checked by anyone but me:** whether the plans are the best advice for a club player, for example "bring the queen to h5" in the Scotch Gambit's Petrov, or "…a5, …h6, …Na6 and …Qe8" against 7.d5. They're standard theory as I know it. No coach or strong player has read them.

### Size

`course.js` grows from 26,499 to 35,737 B (9,040 to 11,345 B gzip); `app.js` by 316 B (138 B gzip). The precache is the same 28 files, now 2,749,629 B (+9,554), or 1,525,128 B gzip (+2,443).

## 37. Home as five modules, with a bottom bar

- **Asked for:** redesign Home so each of the five ways to play (Computer, Two players, Story, Puzzles, Courses) is its own module, with its own place, its own screen and one clear main action, using four Chess.com screenshots as the reference for structure and feel. Fixed: the iPhone 14 Pro installed from Safari (393×852 pt, 59/34 pt safe areas); NeutroChess's look (warm charcoal, brass for the main action and what's chosen, ivory focus, its own portraits and pieces); no feature lost; resuming anything and replaying the last computer setup one tap from Home; saves and settings unchanged; offline, updates never mid-game; VoiceOver, large text, reduced motion. Written before the code, with the mock-ups; the measured parts were filled in at the end.

### This reverses two earlier calls, on purpose

§23 and §34 both rejected a bottom tab bar: §23 because the bar and the start button together take about a fifth of the screen, §34 because PR #20 (a hub with a bottom bar) was reverted. This brief asks for the bar, so it supersedes those two rejections. What PR #20 got wrong was the look, not the structure: it brought a new display font, redrawn portraits, a new colour and illustrated worlds, and players said it looked worse and machine-made. So the rule here is **change the structure, keep the look**: no new font, colour, portrait or illustration. Every surface below is made from parts that already ship (§23's seats, the resume rows, the ladder's plates, the Courses rows, the game's action bar, the real board). The one new drawing is a 24-unit house glyph, which already exists in the Options sheet.

The cost §23 counted is real and accepted: the bar (56 pt plus the 34 pt home indicator) and the pinned button take about 170 pt, a fifth of the screen. The layout tests check that nothing scrolls hidden behind them.

### What's taken from Chess.com, and what isn't

**Taken (structure and feel):**

- **A persistent bottom bar** to move between places, always in the same place, with the chosen one marked.
- **Each area is a module:** a title, a hero, and one big action pinned above the bar.
- **Home is entry rows and stats,** not a settings form: what you can continue, what's next in each module, and how far you've got.
- **Set-up lives in the module:** the line-up, colour and feedback move to Computer; theme and difficulty stay in Puzzles.
- **Big, readable rows** with a picture on the left (a portrait or a real board) and a chevron.
- **One full-width main button above the bar,** naming what it starts.

**Not taken:** any artwork, character, logo, colour, font or name. No coach and no "Coach"; no green; no illustrated path, world or mascot (Story's hero is the real portraits, Puzzles' is the real board); no carousel; no Watch, Friends, Tournaments or More; no streaks, levels or rewards; no "View all" or game history list (Records already is one); no dropdowns for set-up. Chess.com's labels ("Play Bots", "Solve!", "Learn", "Lessons", "Next Lesson") aren't used: the modules keep NeutroChess's own names.

### Navigation model

**A bar of six at the foot of Home: Home, Computer, Two players, Story, Puzzles, Courses.** It's one tablist: tap, or arrow keys with selection following focus, as §34's tabs did. Each item is its picture and its name: a house; the chosen opponent's portrait (it shows who you'll play, as §23's seat did); two kings; the ladder; a knight with a star; the book. The chosen item's name and glyph are brass, and its portrait ringed in brass, like the game's action bar marks a pressed button.

(§38 replaced the portrait and the knight with line glyphs in the text's colour, and the bar's label "Two players" with "2 players".)

- **Six, not five.** Home has to be a place you can go back to, and the five modes are peers; merging Computer and Two players into one "Play" item would make one of the five a sub-choice again (the §34 problem). Six items at 393 pt are 65 pt each; "Two players" takes two lines.
- **Records and Settings stay in Home's header,** labelled as now (and in Options during a game). They're not ways to play, and a seventh or eighth item would shrink every item below a comfortable width.
- **The bar's text doesn't grow with large text,** like iOS's own tab bars and the game's action bar (§23): six items can't hold 28 pt labels. Everything above it grows. VoiceOver reads each item's full name ("Computer, Aiko", "Story", "Home") and its position ("tab, 2 of 6").
- **One pinned main button for every module,** above the bar, as §23's start button. Below the button sits the bar, and below the bar the home indicator's 34 pt.

**Launch:** something in progress opens on the board, as now (§22, §24, §32). Otherwise **Home**, not the last module: Home is now where "your usual" is one tap. Tapping a module no longer writes `settings.mode`; it keeps meaning what you last started, so boot still knows which kind of thing to resume.

**Where Home goes from elsewhere:** Options' Home opens Home. The result card's "New opponent" opens Computer (two players: "New game" opens Two players; Story: "The ladder" as now). Records, Settings, the ladder and a course open over Home as before, and their back button names where it goes back to.

### What each screen holds

| Screen | Hero | Below it | Main action (pinned) |
|---|---|---|---|
| **Home** | Continue: the resume rows (game, puzzle, Story game, course line), as §34 | **Up next**, a row per module with something to start: today's puzzle (or the next puzzle once it's solved), the next Story rung (portrait), the next course step (its key position). A module's row hides while that module has something in Continue. **Your progress:** puzzle rating, Story rungs climbed, opponents beaten, course lines learnt | Your last computer set-up: "Play Aiko as Black · Move feedback on" |
| **Computer** | The eight portraits, ticks and records (the line-up) | The nameplate, You play, Move feedback, Start from a position | "Play Aiko as Black" |
| **Two players** | The two names and the head-to-head | Who plays White, Turn the board, the note, Start from a position | "Play Steve v Bob" |
| **Story** | "6 rungs climbed. Ines is next." over **the ladder as ten portraits** in one strip: climbed ones with a brass tick, the next ringed in brass, the rest greyed, a gap between rooms | The club rules, the room you're climbing in (its plates), The Ladder | "Play Ines as White · Rung 7 of 10 · club rules" |
| **Puzzles** | Your puzzle rating, streak, best, solved | Puzzle of the day, now with **today's puzzle on a real board**; Theme; Difficulty; How your rating changes | "Start a puzzle" / "Continue the puzzle" |
| **Courses** | What's due ("9 lines due for a drill.") | Middlegame and Openings, each course with its key position and what's due | "Drill 3 due lines" |

Every module opens with its name as a heading in the serif. Home keeps the knight, the name and the two tools.

### Mock-ups (settled before building; `review/modules/after/` is the result)

```
Home, everything in progress (393×852)          Story module
┌───────────────── 59 pt ─────────────────┐     ┌───────────────── 59 pt ─────────────────┐
│ ♞ NeutroChess         🏆Records ⚙Settings│     │ Story                                   │
│ ┌─────────────────────────────────────┐ │     │ 6 rungs climbed. Ines is next.          │
│ │▦ You v Aiko                        ›│ │     │  ✓ ✓ ✓ ✓   ✓ ✓ ◉   ○ ○ ◇                │
│ │  Your game · Move 21 · Your move    │ │     │ (Pip…Priya)(Tomasz Aiko Ines)(…Neutro)  │
│ │▦ Find the win                      ›│ │     │ Club rules: no takebacks, no hints,     │
│ │  Puzzle · Rated 1418 · White to play│ │     │ no move feedback.                       │
│ │▦ You v Ines                        ›│ │     │ The long tables                         │
│ │  Story · Rung 7 · Move 2            │ │     │ ┌ 7 (☺) Ines    Rated 1750    [Next] ┐ │
│ │▦ Giuoco Piano: c3 and d4           ›│ │     │ ├ 6 (☺) Aiko    Rated 1500        ✓ ─┤ │
│ │  Drill · Italian Game · Move 4 of 11│ │     │ └ 5 (☺) Tomasz  Rated 1100        ✓ ─┘ │
│ └─────────────────────────────────────┘ │     │ ┌ The Ladder                         › ┐ │
│ Up next                                 │     │ └ All ten rungs. Replay any you've … ─┘ │
│ ┌▦ Puzzle of the day                  ›┐│     │                                         │
│ └  Mate in 2 · White to play          ─┘│     │                                         │
│ Your progress                           │     │                                         │
│  1418      6 of 10    3 of 8    12 of 39│     │                                         │
│  puzzle    Story      opponents lines   │     │                                         │
│  rating    rungs      beaten    learnt  │     │                                         │
│ ░░░░░░░░░░░░░░░ fade ░░░░░░░░░░░░░░░░░░ │     │ ░░░░░░░░░░░░░░░ fade ░░░░░░░░░░░░░░░░░░ │
│ [        Play Aiko as Black           ] │     │ [        Continue against Ines        ] │
│ [         Move feedback on            ] │     │ [     Rung 7 of 10 · club rules       ] │
│  ⌂     (☺)     ♔♚     ╪     ♞★    📖    │     │  ⌂     (☺)     ♔♚     ╪     ♞★    📖    │
│ Home Computer  Two   Story Puzzles Cour.│     │ Home Computer  Two   Story Puzzles Cour.│
│ ▔▔▔▔ (brass)  players                   │     │                      ▔▔▔▔▔ (brass)      │
└──────────── home indicator 34 pt ───────┘     └──────────── home indicator 34 pt ───────┘
```

With nothing in progress, Home's first screen is Up next (three rows: Puzzle of the day, "Play Pip · Rung 1 of 10 · The prologue", "Learn · Italian Game: line 1") and Your progress, with "Play Pip as White" pinned.

### Saved data

**Nothing new: no key, no field, no value.** `settings.mode` is written only when something starts (as before §34), not when a module is chosen; "home" is never stored. The release before this one reads every save and setting this one writes. Rolling back opens Home on whichever tab `settings.mode` names, as it always did.

### Tap counts, before and after

Counted as in §23 and §34: "from Home" starts on Home (the hub, after this change), "from a game" on the board, "at launch" where the app opens with nothing in progress. Before is §34's build (launch opens Home on the tab you used last). `nav.spec.js` will walk every "after" path by tap and count the taps.

| Path | Before (§34) | After (planned) |
|---|---|---|
| Resume a game, a puzzle, a Story game or a course line, from Home | 1 | 1 (its row) |
| Back to a game, from a puzzle | 3 (Options, Home, the game's row) | 3 |
| **Replay your last computer set-up** | 1 at launch on the Computer tab; 2 from another tab | **1** from Home, whatever you did last |
| Rematch | 1 from the result card; 1 at launch | 1; 1 |
| **Today's puzzle** | 2 at launch (Puzzles, Puzzle of the day), 1 on the Puzzles tab; 4 from a game | **1** from Home (its Up next row); **3** from a game |
| A puzzle (not today's) | 1 at launch when Puzzles was last, 2 otherwise | 1 from Home once today's is solved (the row becomes "Next puzzle"); 2 otherwise (Puzzles, Start) |
| **Story: the next rung** | 2 at launch, 1 when Story was last; 4 from a game | **1** from Home; **3** from a game |
| Story: replay a beaten rung | 3 in your room; 4 in an earlier room | 3; 4 |
| **Courses: the next step** | 2 at launch, 1 when Courses was last; 4 from a game | **1** from Home; **3** from a game |
| Courses: a chosen line | 3 (Courses, the course, the line) | 3 |
| New game against a different opponent | 2 at launch; 5 from a game in progress; 3 from the result card | **3** (Computer, the opponent, Play); **6**; 3 |
| Change colour or feedback, then play | +1 each, on the Computer tab | +1 each, on Computer (3 from Home for one change) |
| Two-player game | 1 at launch when Two players was last; 2 otherwise | **2** (Two players, Play) |
| Start from a position | 2 and the paste, from the Computer or Two players tab | 2 and the paste from those modules; 3 from Home |
| A setting | 2 at launch; 2 from a game | 2; 2 |
| Records | 1 from Home; 2 from a game | 1; 2 |

**Faster:** today's puzzle, the next Story rung and the next course step are one tap from Home (they were two, or one only if that tab was last), and a tap shorter from a game. Your last computer set-up is one tap from Home whatever you did last.

**A tap longer, accepted:** choosing a *different* opponent, a different colour or feedback, starting from a position from Home, and a two-player game for someone whose last tab was Two players. All of these were short because launch landed on the last tab; now launch lands on Home, where the usual thing (resume, replay, the next step of each module) is one tap. Set-up is one tap away, in the module that owns it, which is what the brief asks for ("Setup lives on the module's screen, not on Home").

### Alternatives rejected

- **Five items, merging Computer and Two players into "Play"** (Chess.com's Play screen). It fits the bar more easily, but makes one of the five modes a choice inside another, the problem §34 removed.
- **No Home item; the bar is the five modules and Home is behind the knight.** Home would stop being a place you can see you're in, and reaching it would be a hidden tap.
- **Records and Settings in the bar, or a More item.** Eight items don't fit; More hides them a level deeper than the header does now.
- **Pushed module screens without a bar** (Home as a list of five big rows, each opening a screen with a back arrow). It's one more tap to leave every module, and the brief asks for persistent navigation.
- **Launching on the module you used last** (§34's rule). It shortens the path for that module but hides Continue and Up next behind a tap; Home now holds the one-tap paths for every module.
- **A carousel of feature cards on Home.** One card in view, the rest behind a swipe VoiceOver users find by accident (§34). Up next is a vertical list.
- **Illustrated heroes** (a path for Puzzles, a scene for Story, a picture for Courses). The brief warns against images that would look cheap beside Chess.com's, and PR #20's illustrations are why it was reverted. The heroes are type, the real board and the portraits.
- **A large portrait of the next Story opponent as the hero.** The portraits are drawn for 40–70 pt; at full width they'd be the "cheap next to Chess.com" image. The strip shows the whole climb at their size.
- **Making the ten portraits in Story's strip buttons.** Ten 44 pt targets don't fit in 361 pt. The room's plates and the ladder are the buttons.
- **Bar labels that grow with large text.** They wouldn't fit six across; iOS's tab bars don't grow either.
- **Remembering the chosen module across launches.** It would need a new value in `settings.mode` or a new key, and launch now opens Home anyway.

### As built (measured at the end)

**Where it differs from the plan above, and why:**

- **Story's strip marks the climbed rungs with a brass ring, not a tick.** At 28 pt a tick badge overlapped the next portrait; a ring reads at that size. The next rung is drawn larger (38 pt) with a thicker ring, the rungs ahead are greyed, the boss ahead has a steel ring, and each room's door is a gap.
- **The puzzle row in Up next** shows Puzzle of the day until today's is solved, even while another puzzle is in Continue: today's is a different puzzle, and it's the row most worth a tap. Once it's solved the row reads "Start a puzzle" (the button's own words, not the planned "Next puzzle"), and only then does a puzzle in progress hide it.
- **The Story row also goes once the story is complete:** there's no next rung, and the replays are in Story.
- **The chosen bar item's brass mark is on its top edge,** not under its label as the mock-up drew it: at the foot it sat beside the home indicator and read as part of it.
- **"Update ready" also shows on the bar's Home** while you're in a module. Settings, which carries the dot, is only on Home's hub now; `offline.spec.js` found the dot out of sight.
- **VoiceOver names the Computer item "Computer",** not "Computer, Aiko" as planned. A tab's name shouldn't change with a set-up choice; the opponent is read by the line-up and by the button.
- **Home's hub is built in the background** 1.2 s after a launch that opens on a game. Measured first: the first open of Home after launch ran 105–127 ms of script at 4× CPU in Chromium (main: about 50 ms), most of it drawing the hub's portrait and boards for the first time. Built in advance, that open takes 25–37 ms, less than main's; later opens are 20–30 ms either way.
- **The header's fit check** (a forced layout, about 25 ms at 4×) runs on resize, and on returning to the hub after a resize, instead of on every hub redraw.
- **A module resets its scroll position before it's redrawn,** not after. After the redraw, setting it forced a full layout inside the tap. Squeezed WebKit (below) showed the switch at 56–122 ms against main's 1–53; done first, it's 1–33 ms.
- **Every redraw of an open hub keeps your place.** When another tab saves, or the puzzle set arrives for Puzzle of the day's board, the redraw goes through the same code as the Continue rows (§25), which holds what you're reading still. The first version redrew Up next directly, and the page jumped 24 pt in WebKit. Chromium's scroll anchoring had hidden that, so Home now turns scroll anchoring off and both engines behave the same.
- **After an update installs from the result card's New opponent,** the app reloads onto Home, not Computer: one extra tap, once per update. Accepted (carrying the module across the reload would need a saved value, which this change avoids).

**Tap counts:** every "after" number in the table above was walked by tap in `nav.spec.js` and came out as planned. That's 11 tests: the four resume rows and back from a puzzle; the last computer set-up from Home whatever was last, and a rematch; a different opponent at launch, from a game and from the result card; two players, a puzzle, and colour and feedback at launch; today's puzzle from a game and in Puzzles; a puzzle once today's is solved; a setting and Records; Story's next rung, the climb strip and replays; Courses from a game and a chosen line; Courses at launch; Start from a position in each module that has it. The "before" column is §34's, whose `nav.spec.js` passed on `main` before this change.

**Layout at 393×852 with the 14 Pro's insets** (`home.spec.js` checks these at SE, 393×852 and with large text):

- The bar's six items are 65.5 pt wide by 68 pt tall ("Two players" takes two lines). They end at 818 pt, so the 34 pt home indicator below them is clear.
- The pinned button is 686–739 pt, 10 pt above the bar. Home's scroll view ends at the button's top edge, so nothing scrolls behind the button or the bar.
- The button and the bar take 166 pt together, 19.5% of the screen. With large text (AX1) the button grows to 75 pt and the bar stays the same.

**The first tap after opening Home or switching modules** (`responsive.spec.js`, new test). Home is opened from a game. Then, for each of the six bar items in turn: switch to it, and at once make a tap inside it. The taps are an opponent, a colour, The Ladder, a difficulty, a course, and Settings. Each answer is timed from the click to the attribute or screen it changes.

- **Chromium at 4× CPU** (the gate in CI):
  - Answers in 5–63 ms: opening Home 29–63, Records from Home 16–50, a module switch 6–30, the first tap in the module 5–23.
  - Worst input delay 17 ms; longest main-thread gap 134 ms.
  - Budgets: 100 ms for an answer, 250 ms for a gap.
  - The test also logs the next frame after each tap: 14–128 ms. The ones over 100 are full screens sliding in (a course, Records). Main's tests never timed frames, so it's logged, not gated.
- **WebKit, squeezed:** Playwright's WebKit and its test runner on one core shared with a busy loop (`taskset`), budgets strict. This build and `main` were run alternately, twice each; `main` ran the same test without the Home item. Answer, then next frame, in ms:

  | | This build | `main` |
  |---|---|---|
  | Open Home from a game | 53–66 / 189–205 | 106–160 / 201–291 |
  | Records, first tap on Home | 19–26 / 162–166 | 76–113 / 305–408 |
  | Switch to Computer, Two players | 1–9 / 90–102 | 13–20 / 88–127 |
  | Switch to Story, Puzzles | 3–16 / 116–251 | 6–25 / 148–561 |
  | Switch to Courses | 25–33 / 108–137 | 46–51 / 140–159 |
  | First tap in a module (opponent, colour, difficulty) | 1–14 / 21–74 | 1–67 / 18–221 |
  | Opening The Ladder, or a course, from its module | 17–288 / 186–500 | 14–391 / 482–650 |

  Neither build meets 100 ms everywhere under this squeeze, which roughly emulates a much slower device than an A16 (VERIFICATION.md, "Checked in real WebKit"); how much slower isn't measured. This build is as fast as `main` or faster at every step. The slow cases are the same in both: a full screen sliding in, and one stall of 0.3–0.6 s per run, at a different step each time, which VERIFICATION has recorded before for squeezed WebKit. On GitHub, WebKit runs unsqueezed with a 1 s dead-button limit, as for every timing test in `responsive.spec.js`.
- **Idle Home** requests no animation frame and runs no animation over a second.

## 38. The design review: every action says what it does

- **Asked for:** fix the issues in `Design Review.md` (Steve Logan's review of six iPhone screenshots of §37's build). Its first finding is the one that matters most: with a game in progress against Aiko, Home's big brass button said "Play Aiko as Black" and started a *new* game, behind a confirmation, while the outlined row above it continued the old one. Puzzles and Courses had the same fault in smaller ways (a button described by settings it doesn't use; a check where work was due), and four more screens had cues competing at the point of choice.

The rule taken from the review: **a control's words describe what it does, at the moment you can tap it.** Nothing new is stored; no setting or save key changes.

### Fix first

| Where | Was | Now |
|---|---|---|
| **Home, a game in progress** | The button: "Play Aiko as Black · Move feedback on" (a new game, after the "Start a new game?" sheet). The row: "You v Aiko · Your game · Move 21 · Your move". | The button continues: **"Continue against Aiko · Move 21 · Your move"**, the row's own words (two players: "Continue Steve v Bob · Move 9 · Bob to move"). A new game is its own row, first in Up next: **"New game against Aiko · Computer · as Black · Move feedback on"**, with Aiko's portrait. It still asks before replacing the game. With nothing in progress the row goes and the button replays your last set-up, as before. |
| **Puzzles, a puzzle in progress** | "Continue the puzzle · Harder · any theme": the sub followed the Difficulty and Theme controls, which only choose the *next* puzzle. | **"Continue the puzzle · Rated 1418 · White to play"**, as Home's row names it, whatever the controls say. Theme and Difficulty sit under a **Next puzzle** heading. Puzzle of the day keeps its own "Done today". |
| **Courses** | The right edge showed "1 due" on some rows and a check on others; the Italian and the Scotch Gambit, each with three due, had the check (§36 keeps a finished course's check after lines are added). The headline said "14 lines due for a drill." while the button said "Drill 3 due lines". | **Every row with work due shows its count at the right edge**; the check (and the brass edge) only shows when nothing is due. A course finished before its new lines says so in its detail: **"Complete · 3 lines added · 3 due"**. The headline: **"14 lines due across all courses."** The button names its scope: **"Drill 3 Scotch Gambit lines · Due for a drill · most overdue first"**, on Home's Up next row too. |

**"Continue", not the review's "Resume".** The review suggests "Resume game against Aiko". The app's word for going back to something is already "Continue" everywhere: the game's row, "Continue the puzzle", Story's "Continue against Ines", a course's "Continue · Giuoco Piano". The button uses it too, so the button and the row it repeats read the same.

**Where the new game went.** Not under the button as a second button: two brass buttons is the original problem again. Not in the abandon sheet only: replaying your last set-up has to stay one tap from Home (§37). Up next is where Home already lists "things you can start", one row per module, so the computer game joins it while it has a game to replace. It's first because it's the one the button used to start.

### Reduce noise at the point of choice

- **Computer.** The beaten ticks stay on the portraits and get a **key under the line-up: "✓ Beaten: 7 of 8"**, shown once you've beaten someone. The ring and the brass name stay the only selection cue. The six lit squares (the level, already printed as "Level 6 · 1500") are gone from the plate, and the record is **"Your record: 7 wins · 38 losses"**. Each portrait's VoiceOver label says "Beaten." too.
- **Story.** The heading is progress alone, **"6 of 10 rungs climbed."** (on the Ladder too). The strip no longer singles out the next rung: beaten portraits ringed in brass, the rest greyed, all one size. Ines is named by her plate ("Next") and the button ("Play Ines as White"), which the review asked to keep.
- **Two players.** Under the button: **"Bob moves first as White"** (Steve plays Black), "Steve moves first as White", or "Colours drawn at random". "The board turns" went: the toggle above says it. The note names the measure: "after the game each gets an accuracy score". For an imported position the sheet works out who moves first from the position: **"Steve moves first, as Black, at move 9."**
- **Import a position.** "Start from a position" looked like a caption. It's now **"Import a position · Paste a FEN or a PGN game"** with the chevron The Ladder's row has, in Computer and Two players, and the sheet's title matches. (§26's name for the feature is unchanged in the code and older sections.)

### The bar

Six **line glyphs in the text's colour**: a house, a monitor (Computer), two people (2 players), the ladder, a jigsaw piece (Puzzles), the book. Before, Computer showed the chosen opponent's coloured portrait and Puzzles a knight with a green star, both bright even when not chosen, competing with the brass that marks the chosen tab. Now the chosen tab is the only coloured one (brass name and glyph, brass bar on its top edge) and the other five are the same dim grey.

**"2 players"**, not "Two players", in the bar only: it fits on one line at 65 pt per item. The module's own title, back buttons ("Two players"), Records and the README keep the words. The review asks to check larger text before adopting it: the bar's text is fixed at 11 px (§37, as iOS tab bars), so large text doesn't change it; the test checks every name is one line at normal and at 28 px root text.

The chosen opponent's portrait in the bar (§37: "it shows who you'll play") is the cost. Computer's own screen shows it, ringed, first thing.

### Tap counts

| Path | Before (§37) | After |
|---|---|---|
| Resume the game in progress, from Home | 1 (its row) | 1 (its row, or Home's button) |
| Replay your last computer set-up, nothing in progress | 1 (Home's button) | 1 |
| Replay your last computer set-up over a game in progress | 1 + "New game" in the sheet (Home's button) | 1 + "New game" in the sheet (the New game row) |
| Continue a puzzle in progress | 1 from Home (its row); 1 in Puzzles (the button) | 1; 1 |
| Drill what's due | 1 from Home (Up next); 1 in Courses (the button) | 1; 1 |
| Import a position | 2 and the paste from Computer or Two players | 2 and the paste |

No path got longer. `design-review.spec.js` walks the changed ones.

### Alternatives rejected

- **Two buttons in the footer** (Continue and New game side by side). Two big brass targets with the same opponent's name is the confusion the review found, and two buttons don't fit at large text.
- **Keeping "Play Aiko as Black" on the button and making the confirmation clearer.** The review's point is that the most prominent control should be the likely intent; with a game half-played, that's continuing it.
- **Hiding the beaten ticks on Computer.** They're the only at-a-glance record of who you've beaten. A key keeps them and says what they mean.
- **Moving beaten status into the plate instead of a key** (the review's other option). The plate is one opponent; the key explains all seven ticks at once. The plate's record already implies it ("Your record: 7 wins").
- **A smaller next portrait in Story's strip, still ringed.** Still a fourth cue; the review asked for progress alone.

### Checks (the review's, and how they're done)

- **Resume the move-21 game from Home, then start a new one:** `design-review.spec.js` checks the button's and the row's labels name what each does, continues the same saved game, then starts a new one through the sheet (Cancel keeps the old one), and that the button reverts when the game ends.
- **Today's puzzle done, another unfinished, change difficulty and resume:** the button's description stays "Rated 1418 · White to play" through a difficulty and theme change, and the puzzle that opens is the saved one.
- **Scan one edge for every course with work due:** the counts' right edges are equal to the pixel for every row with lines due, and no row with work due has a check.
- **The last course row clears the footer at normal and enlarged text:** scrolled to the end, the last row's bottom is above the pinned button's top, and a tap at its centre opens it, at 16 and 28 px root text.

Screenshots: `review/design-review/` (after) beside §37's `review/modules/after/` (before), the same 22 views.

## 39. Why the computer gave away pieces, and the fix

- **Asked for:** players say the bots "make random blunders such as trading a queen for a bishop". Find the cause with evidence, fix it at the root, and prove it, without changing what a level is. Each level keeps its label and roughly its strength (30–70% against its current self, §33's method). Pip and Rosa keep their human mistakes. Strength stays device-independent (nodes or depth). No save change, no `Skill Level` or `UCI_Elo`, no new levels or settings.

**Answer.** The queen for a bishop was **tunnel vision**: a small per-move chance (Tomasz 6%, Aiko 3%, the captain 2%, Dr. Ofori 1.5%, the champion 1.2%) that a level's move comes from a one-move look at material instead of from Stockfish. That look takes the biggest piece on offer and doesn't see it taken back.

- From Aiko up, every queen-for-a-minor the referee confirmed came from tunnel vision, each played from a level position (6 of 6).
- Counted over 120 games per level, Tomasz to the champion gave the queen for a minor 4.2–10.8 times per 100 games. Lichess rapid players at the same ratings do it 0.1–1.4 times: about 8 to 50 times less often.

Two smaller faults added material blunders of their own:

- **The `info` parser** let the node-limited levels choose from a half-searched batch of scores, in about half their searches. That caused 2 of the captain's 14 material blunders.
- **No score margin:** §4 gives a level with a temperature of 25 or more (every level) no margin, and Aiko twice played a move its own search had scored 1.5 pawns down.

**The fix:**

- Every level chooses from Stockfish's last complete iteration.
- From Aiko up there's no tunnel vision, and a 150 cp margin. Aiko searches to depth 4 instead of 6, to stay as strong.
- Tomasz keeps his tunnel vision, but it now sees a piece taken back on the square it moved to.

**After the fix:**

- Over 120 games each, Tomasz, Aiko, Dr. Ofori and the champion gave the queen for a minor 0 times (referee-confirmed). The captain did once: 0.8 per 100 games, against 0.5 for humans at its rating.
- Every changed level scores 44–59% against its current self, and the Story ladder keeps its order.
- Pip, Rosa, Marco, Priya and Neutro play exactly the same moves as before.

### How it was measured

- **The runs** (`node tools/calibrate.mjs blunders <level> <opponent> <games>`, new here).
  - Every level and Story rung played the rung above it and Stockfish at 50,000 nodes a move: 24 games against each from Aiko up, 12 for Tomasz, 6 below.
  - Neutro played 8 games each against Stockfish at 1,000,000 nodes and against the champion.
  - Each level is the shipped `src/engine.js` with its character's style, in Node, with the app's Stockfish 19 lite wasm. It records the lines it chose from and Stockfish's last two batches of `info` lines.
  - "Before" is `c0c7023` (main before this section), "after" is this build.
- **The referee** is a different engine, so the levels aren't judged by the Stockfish they use: native Stockfish 16 with its full network (`/usr/games/stockfish`), 64 MB hash.
  - Every position is screened at 60,000 nodes.
  - A move the screen says drops 1.5 pawns and 2 points of material is searched again at **1,500,000 nodes**, before and after the move.
- **A material blunder** meets both of these:
  - The line after the move ends **3 points of material or more** (a minor piece) behind the best move's line. Each line is 10 plies of the referee's PV, then captures played out.
  - The score drops 2 pawns or more.
  - Counted only while the mover wasn't already 3 pawns down ("live" moves).
  - **Hung:** captures alone, starting with the reply, take the 3 points.
- **Queen for a minor** (the complaint) is the queen capturing a pawn, knight or bishop and losing 5 points or more. It's counted two ways:
  - (a) among the judged runs' material blunders;
  - (b) over many more games (`node tools/calibrate.mjs patterns`): a quick scan finds every queen capture of a pawn or minor that loses 5 points to captures alone, played while no more than 2 points down, and the referee confirms each one. For the levels, that's 120 unjudged games each against a neighbouring rung (the one above; for Dr. Ofori and the champion, the one below), with the same scan and referee.
- **Causes** are read from what the level saw:
  - *tunnel vision:* the move came from it;
  - *softmax:* the scores the level chose from put the move 1.5 pawns or more below their best;
  - *parser:* they didn't, but the last complete iteration did, or didn't list the move;
  - *horizon:* neither did, because the level's search didn't see the loss;
  - *book* and *mate clamp*.
- **The human reference** is Lichess's open database, October 2026: the first 245,488 games, of which 40,164 are rapid or slower (10 minutes or more). A band counts games where **both** players are in it.
  - (1) The same judge, on 20 games per band (40 players), every move, with the mover's clock. Moves made with 2 minutes or more left are reported separately, so time trouble doesn't count against the humans.
  - (2) Queen for a minor by method (b): up to 1,500 games (3,000 players) per band.
  - Lichess's floor is 400, and only 494 of the 40,164 games have both players under 700. So the lowest band is 400–700, Marco's, and Pip and Rosa have none.
  - **Ratings aren't the same scale.** The labels are §12's, anchored to Stockfish's engine-list Elo at the top; Lichess rapid runs above FIDE at club level. So a same-number band is probably a weaker pool than the label means. It makes more mistakes than the level's true peers would, which makes comparing with it the lenient choice.

### Diagnosis, lead by lead

**Before:** material blunders per game (the level's moves; Neutro's games are against Stockfish at 1,000,000 nodes and the champion), by cause.

| Level | Games | Per game | Tunnel vision | Softmax | Parser | Horizon and other | Hung to captures | Queen for a minor |
|---|---|---|---|---|---|---|---|---|
| L1 Pip | 12 | 1.50 | 0.83 | 0.67 | – | – | 7 | 0 |
| L2 Rosa | 12 | 0.67 | 0.25 | 0.42 | – | – | 2 | 1 |
| L3 Marco | 12 | 0.92 | 0.50 | 0.08 | – | 0.33 | 3 | 0 |
| L4 Priya | 12 | 0.75 | 0.42 | 0.17 | – | 0.17 | 4 | 0 |
| L5 Tomasz | 24 | 0.38 | 0.17 | – | – | 0.21 | 4 | 2 |
| L6 Aiko | 48 | 0.44 | 0.25 | 0.04 | – | 0.15 | 8 | 3 |
| Captain | 48 | 0.29 | 0.08 | – | 0.04 | 0.17 | 4 | 0 |
| L7 Dr. Ofori | 48 | 0.25 | 0.15 | – | – | 0.10 | 6 | 1 |
| Champion | 48 | 0.17 | 0.06 | – | – | 0.10 | 2 | 2 |
| L8 Neutro | 16 | 0 | – | – | – | – | 0 | 0 |

**Humans** (the same judge, per player-game, moves with 2+ minutes left): 1000–1200 0.90, 1400–1600 1.07, 1650–1850 0.75, 1900–2100 0.65, 2150–2350 0.35. Per 40 live moves: 1.70, 1.59, 0.95, 0.92, 0.40.

So from Tomasz up, where there are human bands to compare with, the levels dropped material less often than humans of their rating. They dropped it in the wrong way.

**1. Tunnel vision: confirmed, and it's the queen for a bishop.**

- Every queen-for-a-minor from Aiko up in the judged runs came from tunnel vision, all six from level positions (−0.93 to 0.00 for the mover): Aiko 3, Dr. Ofori 1, the champion 2.
- Tomasz's two were one tunnel vision (10…Qxd3, from −0.36) and one horizon (a poisoned pawn, from −3.15, which still happens after the fix).
- In a fixed position with a defended bishop to take (`QXB` in the tests), each level from Tomasz up played Qxg4 0.8–5.8% of the time over 1,000 tries. Whenever tunnel vision fired there, it took the bishop 74–100% of the time.
- It's also the largest single cause of material blunders at Aiko (12 of 21) and Dr. Ofori (7 of 12).
- Over 120 games per level (method b):

| Level (label) | Queen for a minor per 100 games | Humans of that rating (band) | Ratio |
|---|---|---|---|
| L4 Priya (800) | 5.8 (7 of 120) | 2.8 (700–900; 68 of 2,466 players) | 2.1× |
| L5 Tomasz (1100) | 10.8 (13) | 1.4 (1000–1200; 41 of 3,000) | 7.7× |
| L6 Aiko (1500) | 5.8 (7) | 0.6 (1400–1600; 18 of 3,000) | 10× |
| Captain (1750) | 4.2 (5) | 0.5 (1650–1850; 14 of 3,000) | 8× |
| L7 Dr. Ofori (2000) | 7.5 (9) | 0.3 (1900–2100; 9 of 3,000) | 25× |
| Champion (2250) | 5.0 (6) | 0.1 (2150–2350; 1 of 714) | ≈ 50×, on one human case |
| L1 Pip (200), L2 Rosa (400) | 5.0, 9.2 | no data below 400 | – |
| L3 Marco (600) | 10.0 (12) | 6.5 (400–700; 50 of 772 players) | 1.5× |

**2. The parser: confirmed, a bug, a smaller share of the pieces.**

How Stockfish prints scores:
- One batch of `info` lines (one per MultiPV line) at the end of each iteration.
- One more batch when a node limit stops it partway through the next iteration. That last batch isn't a set of scores:
  - lines it has searched at the new depth sit beside lines from the depth before;
  - the line it was searching carries `upperbound` or `lowerbound` (a fail-low prints the aspiration window's edge, kinder than the truth);
  - lines below it can carry stale bounds printed as plain scores.
- Past 3 s of search, it also prints a batch after each line it finishes.

`Engine.line` kept the last line printed for each slot and ignored all of that. So the node-limited levels (the captain, Dr. Ofori, the champion) in effect always chose from the stop batch.

- In the runs, **their final batch had a bound line in 45–50% of searches and mixed depths in 53–55%**.
- The scores they chose from differed from the last complete iteration's in 85% of searches. The move at the top differed in 22–27%.
- Against the referee (`node tools/calibrate.mjs lines`: 150 captain positions, every move in its last two batches searched alone by the referee), the share of lines 1.5 pawns or more too kind was:

| Lines | Too kind |
|---|---|
| The last complete iteration | 6.8% |
| The stop batch's bound lines | 15.9% |
| The stop batch's older-depth lines | 9.6% |
| The stop batch's current-depth lines | 9.0% |

- **Blunders it caused: 2 of 14** (the captain's). The clearest is 13…f5 (`captain-parser-f5.pgn`). The stop batch had f5 at depth 4 beside depth-5 scores for the bishop's retreats, so f5, which leaves the bishop on g4 attacked, looked best. The complete depth-4 iteration had it 2.4 pawns down.
- **Aiko and the levels below** search to a depth, which they always reach. Their last batch is a complete iteration, so the bug never touched them (0% bound, 0% mixed).
- **Neutro** plays one line (MultiPV 1) and always played the line printed last, which was Stockfish's own `bestmove` in all 99 positions checked. Its moves were right; only its reported score came from the stop batch.

**3. Softmax without a margin: confirmed at Aiko, a hole above it.** §4 gives a level with a temperature of 25 or more no margin, and every level's is: any of its top lines can be chosen.

- Below Aiko that's the design. Pip, Rosa, Marco and Priya's softmax blunders (0.08–0.67 a game) are the loose moves they're meant to make.
- At Aiko it played a move its own search scored 1.5 pawns down twice in 48 games: one Bxh3, `aiko-softmax-bxh3.pgn`, and one more.
- The captain, Dr. Ofori and the champion had no such blunder in 144 games. Their temperatures (26–42) give a line 1.5 pawns down 0.3–3% of the best line's weight, so it was possible, just rare.

**4. The smaller suspects: ruled out.**

- *Style lean:* added up over the blunders (the share each move's chance owed to the lean), it accounts for 0.10 of Aiko's 21 and 0.10 of Marco's 11.
- *Book and repertoire:* no material blunder came from a book move.
- *Mate clamp:* one blunder had a mate score among its lines, at Pip, and it's in character.
- *Stale result:* the app applies a computer move only if the request's token, game id and ply still match (`src/app.js:198`). The engine drops a stopped search's answer (§33's epochs).

**5. Neutro: no material blunders** in 16 games (823 live moves), 8 against Stockfish at 1,000,000 nodes and 8 against the champion. Its moves are the same after the fix in 99 of 99 middlegame positions.

### What counts as out of character

My rule: **a kind of blunder at three times the rate of humans of the level's rating, or more**, measured as above.

- That makes the queen for a minor out of character from Tomasz up (7.7–50×) and in character at Priya (2.1×).
- Marco is in character too: 1.5× the rate of players rated 400–700.
- Pip and Rosa have no human below them to compare with, and the brief keeps their mistakes.

Material blunders in general weren't out of character: from Tomasz up, every level made fewer than humans of its rating. So the fix removes the queen for a minor and leaves the levels' own search to make their mistakes.

### The fix

- **The parser (`Engine.go`).** It keeps every batch and returns **the last complete iteration**: the last batch whose lines are all at one depth with no bound, leaving out the batch a limit's stop printed.
  - A depth-limited search that reached its depth ends on a complete batch, so that batch counts.
  - It also leaves out the batches Stockfish prints after each line once a search passes 3 s, so what a level chooses from doesn't depend on the device.
  - The result also carries Stockfish's `bestmove` (`.best`), which **Neutro plays**, and the last batch (`.last`), which the review, hints, puzzle verdicts, Try again and Courses read, exactly as before (below).
- **From Aiko up, no tunnel vision.** It was the source of every queen for a minor there. Their mistakes now come from their own shallow searches: horizon errors, a tactic two or three moves deep missed.
- **From Aiko up, a 150 cp margin**, a new per-level setting (`margin`). A move the level's own search scores 1.5 pawns or more below its best isn't among its choices. It's applied before the style lean, so a lean can't bring one back. Below Aiko the rule is unchanged.
- **Aiko searches to depth 4 instead of 6**, to stay as strong without its blunders.
- **Tomasz's tunnel vision sees a recapture** (`recapture`, a new per-level flag). For each move, its one-move look also plays every reply that lands on the moved piece's square, and scores the move by the worst of those.
  - It still doesn't see what a move leaves behind (a defender walked away, a pin, a fork), so Tomasz still hangs pieces: 1.39 per 40 moves to captures alone, 1.46 before (method b).
  - What it no longer does is take a defended piece with the queen.
- **Unchanged:**
  - Pip, Rosa, Marco and Priya play exactly as before: the same move in 411 of 411 positions each, with the same random numbers. So their hanging pieces, missed mates and §33's tactics table stand.
  - Neutro plays the same moves.
  - Searches stay node- or depth-limited. No save, setting or label changes.

### Settings

| Level | Before (§33) | After |
|---|---|---|
| L1–L4 Pip, Rosa, Marco, Priya | §33's | unchanged |
| L5 Tomasz | depth 3, temperature 75, top 4, tunnel vision 6% | the same; its tunnel vision sees a recapture |
| L6 Aiko | depth 6, 70, top 3, 3% | **depth 4**, 70, top 3, **no tunnel vision, margin 150** |
| Captain (Ines) | 2,500 nodes, 42, top 3, 2% | 2,500 nodes, 42, top 3, **none, margin 150** |
| L7 Dr. Ofori | 3,500 nodes, 34, top 3, 1.5% | 3,500 nodes, 34, top 3, **none, margin 150** |
| Champion (Emil) | 8,000 nodes, 26, top 3, 1.2% | 8,000 nodes, 26, top 3, **none, margin 150** |
| L8 Neutro | 600,000 nodes, best move, 6 s cap | unchanged |

### Before and after

Material blunders per game, by cause. Pip to Priya and Neutro play the same moves, so their rows are the before table's.

| Level | Games | Before: per game (tunnel, softmax, parser, other) | After: per game (tunnel, softmax, parser, other) | Queen for a minor per 100 games, before → after (method b, 120 games) | Humans |
|---|---|---|---|---|---|
| L5 Tomasz | 24 | 0.38 (0.17, 0, 0, 0.21) | 0.50 (0.04, 0, 0, 0.46) | 10.8 → **0** | 1.4 |
| L6 Aiko | 48 | 0.44 (0.25, 0.04, 0, 0.15) | 0.23 (0, 0, 0, 0.23) | 5.8 → **0** | 0.6 |
| Captain | 48 | 0.29 (0.08, 0, 0.04, 0.17) | 0.31 (0, 0, 0, 0.31) | 4.2 → **0.8** | 0.5 |
| L7 Dr. Ofori | 48 | 0.25 (0.15, 0, 0, 0.10) | 0.25 (0, 0, 0, 0.25) | 7.5 → **0** | 0.3 |
| Champion | 48 | 0.17 (0.06, 0, 0, 0.10) | 0.06 (0, 0, 0, 0.06) | 5.0 → **0** | 0.1 |

- **What's left is horizon:** moves the level's own search didn't see lose. Three of those were a queen capture (Tomasz's Qxd5, and Dr. Ofori's Qxb7 and Qxg7), all pawn grabs from positions already 2.3–3.2 pawns down against Stockfish, where the queen was trapped several moves later. Method (b), which needs the loss to come from captures alone, doesn't count them, and humans make that mistake too.
- **Tomasz** loses material a little more often in the judged runs (12 blunders in 24 games against 9). That's within the noise of so few events, and method (b) counts it hanging pieces about as often as before (1.39 against 1.46 per 40 moves). Its blunders moved from the queen-for-a-minor kind to the horizon kind.

### Strength

Against its current self, §33's method, 48 games each:

| Level | Score | Games |
|---|---|---|
| L5 Tomasz | 59% | +28 =1 −19 |
| L6 Aiko | 48% | +22 =2 −24 |
| Captain | 44% | +20 =2 −26 |
| L7 Dr. Ofori | 54% | +24 =4 −20 |
| Champion | 50% | +19 =10 −19 |

Pip to Priya and Neutro play the same moves, so their score against their current selves is 50% by construction.

**The steps**, each rung against the one below. This is 72 games per pair, before and after played the same way (seeds 7 and 8), so the comparison is like for like. §33's own 20-game numbers are given for reference.

| Pair | §33 | Before | After |
|---|---|---|---|
| L5 v L4 | 95% | 88% | 92% |
| L6 v L5 | 93% | 94% | 95% |
| Captain v L6 | 55% | 56% | 66% |
| L7 v L6 | 73% | 67% | 81% |
| L7 v captain | 65% | 64% | 72% |
| Champion v L7 | 65% | 85% | 89% |
| Neutro v champion | 100% (12–0) | – | 100% (24–0) |

The order holds and the steps keep their shape. The new Aiko and captain are a little softer against the rung above: each scores about its old self's 50%, but loses more to stronger searches, as a shallower search would. Every step moved by 10 points or less except Dr. Ofori over Aiko (+14).

### The review, hints, puzzles and Courses: unchanged, on the evidence

They read the same `info` lines, so the parser bug touched them too. I tried switching them to the last complete iteration as well, and ran §33's checks on both:

| Check | Reading the last batch (as before; kept) | The last complete iteration (tried) |
|---|---|---|
| Review labels, the four fixed games (154 moves), against the review before this section; referee Stockfish 19 at 2,000,000 nodes | 154 of 154 keep their label | 20 change; the referee sides with the old label on 10, the new on 8 |
| Courses: every line passes the review | passes | fails: the Italian's 8.O-O becomes an Inaccuracy, and the Caro-Kann control changes. The referee calls both moves fine |
| Puzzle verdicts (§33's 300 puzzles, 2,091 wrong moves) | 0 accepted, 312 of 312 mates; sees the solution winning in 330 of 391, as in §33 | 0 accepted; 321 of 391 |

- **My first label comparison was wrong:** the referee shared an engine with the new review, so the two reviews' hash tables saw different histories. That alone changed 32 labels with the code unchanged. `labels` now makes each game a new game for every engine, as each review is in the app, and the table is from that.
- Run side by side from fresh engines, the kept review gives the same move, score, second score, depth and node count as before in all 154 positions.

The 8.O-O case shows why. Before it, the complete depth-9 iteration had 8.Nc3 at +1.14 and 8.O-O at +0.56. The stop batch at depth 10 had O-O at +0.64 (an upper bound) and Nc3 at +0.63.

So for scoring a position, which is all the review, a hint and a puzzle verdict ask for, Stockfish's latest numbers, bounds and all, are as good as the last complete iteration or better. A bound from one iteration deeper is usually nearer the truth than the exact score from the iteration before. What the bug breaks is a *choice between moves* by their scores, which only the levels make.

**So only the levels read the complete iteration.** The review, hints, puzzle verdicts, Try again and Courses read the last batch exactly as before, and `review.test.mjs`, `puzzles.test.mjs` and `courses.test.mjs` pass unchanged.

### The tests

They fail if the cause returns: run against the pre-fix engine, 11 of them fail. The three marked *(as before)* pin behaviour that was already right, so they pass there too.

- Scripted `info` batches (`engine.test.mjs`):
  - a node-limited search answers with its last complete iteration;
  - the per-line batches after 3 s are left out;
  - a depth-limited search that reached its depth uses that iteration *(as before)*;
  - the review still reads the last batch *(as before)*;
  - Neutro plays `bestmove` *(as before)*;
  - no level chooses a queen-for-a-bishop that a stop batch made look fine;
  - from Aiko up, no level plays a move its own search scored 1.5 pawns down.
- **From Tomasz up, no level takes a defended bishop with its queen** in `QXB`: 400 tries each.
- **The example games** in `test/fixtures/blunders/`. Each PGN has the level, the ply, the move and its cause in its tags, and a comment with the referee's numbers:

| File | Level | Move | Cause |
|---|---|---|---|
| `tomasz-tunnel-queen-for-bishop.pgn` | Tomasz | 10…Qxd3 | tunnel vision |
| `aiko-tunnel-queen-for-bishop.pgn` | Aiko | 15.Qxg4 | tunnel vision |
| `aiko-tunnel-qxd5.pgn` | Aiko | 7…Qxd5 | tunnel vision |
| `aiko-tunnel-hangs.pgn` | Aiko | 15.Nf3 (hangs a piece) | tunnel vision |
| `dr-ofori-tunnel-queen-for-bishop.pgn` | Dr. Ofori | 13…Qxc4 | tunnel vision |
| `aiko-softmax-bxh3.pgn` | Aiko | 21…Bxh3 | softmax |
| `captain-parser-f5.pgn` | Captain | 13…f5 | parser |
| `captain-horizon-h6.pgn` | Captain | 13…h6 | horizon |

  - For each tunnel-vision game, the level as it is now never plays that move there in 200 tries, with any tunnel vision it has left firing on every try.
  - The other causes depend on the hash a game's earlier searches left, which a fresh engine doesn't repeat. The scripted tests cover them.
- The level settings are pinned (`story.test.mjs`), and the ladder-order test still holds: every knob of each rung is at least as strong as the rung below.

### Alternatives rejected

- **A smaller tunnel-vision chance from Aiko up.** The queen for a bishop would be rarer, but still the same kind of blunder: when it fires in a position with a defended piece to take, it takes it 74–100% of the time.
- **The recapture-aware look from Aiko up as well, instead of removing it.** It still plays moves no search has looked at. At 1500 and over the human reference makes the queen for a minor rare (0.1–0.6 per 100), and its other blunders are search-shaped: a missed tactic, which a shallow search produces by itself.
- **Tomasz without tunnel vision.**
  - Depth 2: 88% against his current self. Depth 3 at temperature 120: 75%. Both out of the band (24 games each).
  - Depth 1 scored 50%, but that searches less than Priya's depth 2. It breaks the ladder's rule that every knob is at least as strong as the rung below's (`story.test.mjs`), and turns Tomasz into a different player.
  - The recapture look changes only the move that was out of character, and he scores 59%.
- **Aiko at depth 6 without tunnel vision:** 81% against its current self, out of the band. Depth 5 at temperature 100 scored 65%, at the band's edge. Depth 4 scores 48%.
- **Smaller node budgets for the strong levels, to pay for strength they gained:** they didn't gain measurable strength (44–54%), so there was nothing to pay for.
- **The review, hints and puzzles on the complete iteration too:** measured worse or no better (above).
- **Using the stop batch's finished lines** (the ones above the line being searched, which are exact at the new depth). Telling them apart needs Stockfish's internal search order, which the output only implies. The last complete iteration is one rule, and it costs one iteration of depth on scores Stockfish's own move doesn't use.
- **`Skill Level` / `UCI_Elo`:** rejected in §33 (random losing moves rather than human ones; `UCI_Elo` stops at 1320).
- **Time limits:** strength would depend on the phone.

### Speed and memory (WebKit, two cores)

`tools/perf.mjs` (§33's setup), the build before (`c0c7023`) and this one, alternated, three runs each on cores 0 and 1 while the matches ran on the other two. Medians of 9 samples (review and memory: 6):

| | Before | After |
|---|---|---|
| Options opens after the first tap at launch | 347 ms | 323 ms |
| Worst input delay / response, 8 taps while the engine starts | 6 / 27 ms | 7 / 25 ms |
| First computer move after launch: Tomasz / Neutro | 1.03 / 0.81 s | 1.13 / 0.77 s |
| Hint, middlegame | 0.80 s | 0.81 s |
| Neutro's reply, middlegame | 1.28 s | 1.32 s |
| Full-game review, G3 (78 moves) | 8.5 s | 8.2 s |
| Memory, the page's process: engine ready / both searching | 463 / 481 MB (497 at most) | 461 / 483 MB (501 at most) |

- **The differences are noise:**
  - Tomasz's first move is a book move, whose code is unchanged (only `src/engine.js` changed, and not its book path). Its samples overlap: 0.97–1.31 s before, 0.90–1.26 s after.
  - Neutro's reply runs the same 600,000-node search as before. Its samples overlap too: 1.12–1.49 s before, 1.18–1.62 s after.
  - Timed in Node instead, where nothing else varies, the same 12 middlegame searches took 12.8 s before and 12.0 s after for Neutro, and 5.9 s and 6.1 s for a hint.
- **The levels that changed only get cheaper:** tunnel vision and the margin cost nothing, and Aiko's depth 4 searches less than depth 6. The parser keeps each search's batches, a few hundred small objects.
- **One review stalled** in the first round, on this build: the review gave up after three failed searches, and the tool timed out at 300 s. Repeating the review step five times on each build, the build before stalled once in the same way (the game's last moves never labelled), so it isn't this change. I didn't find its cause.

### Doubts

- **The rating scales differ** (above). The ratios are big enough that a band either side wouldn't change the verdict, except at Priya: against 1000–1200 players (1.4) she'd be at 4×. I kept her as she was, since her label is 800 and the brief keeps the weak levels' mistakes.
- **The human games are online rapid,** and the bots' opponents are bots, so neither like-for-like position nor like-for-like pressure. The comparison is per kind of mistake, not per position.
- **Samples:** 24–48 judged games per level, 120 per level for the queen for a minor, and 20 human games per band for the judged rates. Rates are rounded to what those support.
