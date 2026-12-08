# NeutroChess review · 7 December 2026

## Implementation status

| Rank | Status | PR | Notes |
|---|---|---|---|
| 1 | Open | | |
| 2 | Open | | |
| 3 | Fixed | [#32](https://github.com/strikeadeal/neutrochess/pull/32) | DECISIONS §30. B1: marks show on dark 2D squares in every palette. B2: the 3D promotion tray fits on every file, either side, either way up. B6: Flip says which colour is at the bottom, once. B7: the seven-tag roster, a standard Termination, and the reason as a comment. |
| 4 | Fixed | [#27](https://github.com/strikeadeal/neutrochess/pull/27) | DECISIONS §25. The game and puzzle cards had the same gap, and so did a reply saved by this tab while Home is open; all are covered. |
| 5 | Fixed | [#28](https://github.com/strikeadeal/neutrochess/pull/28) | DECISIONS §26. Play here in review (solo, two players, Story → casual), then FEN and single-game PGN import. Games from a set position keep their history and aren't recorded; the release before plays them and keeps the field. |
| 6 | Fixed | [#30](https://github.com/strikeadeal/neutrochess/pull/30) | DECISIONS §28. Try again, in Hint's place after the game, at your Mistakes, Blunders and Missed chances once a deeper search confirms them. The engine's move or one as good is accepted. Nothing is saved, and the puzzle rating and history are untouched. |
| 7 | Fixed | [#29](https://github.com/strikeadeal/neutrochess/pull/29) | DECISIONS §27. See the board on the result card; a Result pill under the board reopens it with Review, Rematch, New opponent and Share. |
| 8 | Fixed | [#31](https://github.com/strikeadeal/neutrochess/pull/31) | DECISIONS §29. A refused tap or drop that the piece could make, but only into check, says "Your king would still be in check." (or "That would put your king in check.") on the toast, a polite live region. Only with move feedback on, in puzzles and in Try again. Every other refusal and game stays quiet. |

**Fix cross-tab saves and updates before adding another mode.** A second tab can erase a hint already counted on disk. An idle Home tab can reload a live Story game in another tab. The moves survived my update, but my active plan did not. Both defects need two clients sharing the same storage and worker registration. Safari tabs are a relevant case. Whether the installed app shares either with Safari on the owner's phone needs a separate check (§11 documents separate storage).

Of November's seven bugs, **B1, B2, B6 and B7 remain open. B3, B4 and B5 are fixed.** The best next learning feature is to play again from a reviewed position. The player has already seen what the engine recommends there and can immediately try to defend or convert the position.

## Scope and evidence

Reviewed main at `e8d8700`, production build `a251cc2280`, served at `/neutrochess/`. Linux Playwright WebKit 2359, 393×852 CSS pixels, touch, device scale factor 3. Screenshots are at CSS resolution. Issue probes used the app's 59/34 pt debug insets. Rotated captures use 852×393 and simulated 0/21 pt vertical insets. The manifest requests portrait. Landscape captures check the responsive page and cannot establish Dynamic Island clearance. Linux screenshots can flatten CSS 3D. Use the geometry log for promotion and the computed transform for zoom.

The selected browser tests exercised both computer views, plan drawing, a pass-and-play mate, a rated puzzle, post-game analysis and reviewing key moments, Story resume and the older executable release. Some cases start from seeded games. The probes used clean browser contexts, and the promotion probe seeded a legal endgame to make the edge case repeatable. No installed Safari session, native safe areas, calibrated A16 CPU throttle, native speech or ProMotion measurements were available. This review makes no device timing or tap-latency claim. [Run evidence](review/2026-12/evidence.txt)

All 89 unit tests and all 14 selected mode, compatibility and lifecycle tests passed. A separate six-test run targeting the reported flakes had three passes and three failures, detailed below. These are targeted runs, not a full browser-suite result.

**Story playthrough.** I used the repository’s touch-play approach with an external Stockfish process choosing my moves. All four games ended by checkmate on the board, with no injected results. Pip took 19 plies, Rosa 46, Marco 39 and Priya 44. Continue then showed “The long tables” and introduced Tomasz. This verifies the first room transition and alternating colours. It does not measure the ladder’s difficulty for a human. [Second-room challenge](review/2026-12/room-two.jpg)

## Changes since 29 November

| Area | What the player gained |
|---|---|
| Review and feedback | Move categories, accuracy, key moments, a suggested continuation and optional live ratings. Review now opens a report before stepping back onto the board. See `e2cb21c`, `0c67711`, `1b208bf`. |
| Local play | Two people can play and swap seats on one phone. The puzzle board supports solutions, hints, ratings and daily practice across 3,000 bundled positions. See `0b3fd12`, `7b00ffd`. |
| Home | §23 puts saved sessions and setup on Home. PR #20 added a tab bar, hub and separate setup screens. Commit `9cbdd18` restored §23 and says saves are compatible. Neither its message nor the brief supplies a specific reason for dissatisfaction. PR #20 itself documents an extra tap for initial opponent selection and feedback configuration. Retain the current paths and correct the stale card in place. |
| Story | Ten rungs, three rooms, separate game and progress keys, alternating colours and club rules. Recent changes share move-history operations, isolate update eligibility and derive Home thumbnails from the replayed position (`adebac9`, `756df0d`, `7929975`). `890d1fb` avoids recounting two-player records per row. These changes solve local problems. Cross-client coordination remains incomplete. |

## Ranked work

Effort is relative to this codebase. Small means one local behavior plus regression coverage. Medium crosses several lifecycle or interaction paths.

| Rank | Evidence and player impact | Effort / risk | Direction |
|---|---|---|---|
| 1 | A stale client rewrote the stored hint count from 1 to 0. The same resync shortcut compares move counts without comparing moves. The hint loss is observed. Loss of a same-length alternative line is a risk to test. | Medium / high, every resume path touches storage | Tie write authority to the snapshot actually adopted. Verify metadata and same-length branches as well as longer lines. |
| 2 | Idle Home activated a worker and interrupted a live Story plan in a sibling tab. The game reopened with its two plies. | Medium / high, offline assets and suspended pages | Coordinate activation across controlled clients and keep a busy client on a coherent release until it reaches a safe boundary. |
| 3 | Four November defects remain, including an invisible mark and clipped promotion choice. Existing tests count marks and check picker buttons without checking these visual outcomes. | Small / low, except promotion across views | Ship a focused board, speech and PGN fix pack. |
| 4 | Home displayed no Continue Story card while the shared Story save had two plies. The ladder has its own storage listeners. | Small / medium, focus and stale saves | Refresh the visible resume summary on the relevant storage events and foreground return. Preserve focus, scroll and current game. |
| 5 | Review already identifies the turning point. Starting the same position against the computer still requires reconstructing it. | Medium / medium, side to move, history and save replacement | Add “Play from here” in review first. Carry castling rights and en passant, preserve the original result, then add validated FEN and single-game PGN import. |
| 6 | The general puzzle set and post-game categories exist separately. An error the player just made is personally relevant. | Medium / medium, shallow engine verdicts | Offer a local retry at a verified tactical mistake, with the alternative accepted when equally good. Keep practice outside rated puzzle history. |
| 7 | The result sheet covers the finish. Opening Review changes the player's task from looking at the mate to reading a report. | Small / low | Add a way to inspect the final board and return to the result, preserving the report and rematch actions. |
| 8 | Ordinary illegal destination taps can still deselect silently. Live move ratings explain some completed moves. | Small–medium / medium, inaccurate explanations | Begin with “your king would still be in check” when provable, including a polite announcement. Keep other games quiet. |

**Quick wins.** The dark-square CSS correction and the missing Round tag can each ship independently. Announce orientation when a manual flip completes, including when a tap finishes the orbit early. A Home refresh should update the affected card only, so choosing an opponent or reading a ladder card stays uninterrupted.

## Bug reproductions

Each recipe starts from fresh storage. For multi-tab cases open the second page in the same browser context. “Log” refers to the captured values in [evidence.txt](review/2026-12/evidence.txt).

**N1 · A stale tab can erase a counted hint.** Start a White game against Pip in A. Open the app in B at the same position. Request a hint in A and wait for the arrow. In B share the game, then navigate B away. Expect both tabs and the saved game to count one hint. A persisted one, B's PGN generator reported zero, then the stored count returned to zero on B's departure. In `resync()`, reading the revision precedes an early return for the same game ID, move count and result presence. B can now persist an older game with the newly acknowledged revision. The screenshots show the hint state, the log establishes the overwrite. [Portrait](review/2026-12/hint-portrait.jpg) · [Landscape](review/2026-12/hint-landscape.jpg)

The standalone reproduction fails on the reviewed revision with actual 0, expected 1. It is kept on a separate branch. [Reproduction script](https://github.com/strikeadeal/neutrochess/blob/73537432a1ff470fefc3e787b1c7710509b5e6c5/tools/reproduce-hint.mjs)

**N2 · A waiting update can interrupt Story in another tab.** Open the current release in A and B and let both acquire a controller. Leave B at first-launch Home. In A enter Story, start Pip, play e4, wait for the reply, then enable Plan. Publish a differently stamped copy on the same test origin and trigger B's normal registration update check. Expect the board and Plan to stay put. B accepted the waiting worker, A changed builds and Plan went from pressed to unpressed. The saved position survived. The worker claims all clients and each already-controlled page reloads on controller change. Single-page eligibility does not express that interaction. [Before](review/2026-12/update-before-portrait.jpg) · [After](review/2026-12/update-after-portrait.jpg) · [Landscape before](review/2026-12/update-before-landscape.jpg) · [Landscape after](review/2026-12/update-after-landscape.jpg)

**N3 · An open Home misses a new Story resume card.** Follow N2 through Pip's reply, before staging an update. Look at B. Expect Continue Story with the new position. B had no visible card even though it could read the two-ply Story save. The storage handler refreshes the ladder and its challenge, but does not call the Home resume renderer for this event. [Portrait](review/2026-12/home-stale-portrait.jpg) · [Landscape](review/2026-12/home-stale-landscape.jpg)

| November bug and status | Reproduce, expectation and December evidence |
|---|---|
| **B1 · Open** | Start Pip as White, choose 2D, enter Plan, mark d4 and e4. Both should tint. Both buttons said “marked”, but the computed background image on d4 was `none`. The later dark-square background shorthand clears the mark gradient. [Portrait](review/2026-12/plan-portrait.jpg) · [Landscape](review/2026-12/plan-landscape.jpg) |
| **B2 · Open in portrait** | In a fresh two-player game turn automatic rotation off, use 3D with White below, play 1.h4 a5 2.h5 a4 3.h6 a3 4.hxg7 axb2 5.gxh8, then inspect the picker. The measured probe used an h7 pawn promoting straight to h8. Expect four fully visible choices. The tray ran from x=131 to 403 on a 393 pt viewport. In landscape its right edge was 423, inside the viewport. The width estimate omits 18 px of padding/gaps in total. [Portrait](review/2026-12/promotion-portrait.jpg) · [Landscape](review/2026-12/promotion-landscape.jpg) |
| **B3 · Fixed** | Review a completed game, step to a White move and its Black reply. Expect full-move number and colour. The review test checked the actual announcement at ply 75 (“Move 38, white: king to f2…”). `plyText` includes starting side. Native pronunciation remains a device check. |
| **B4 · Fixed** | Deliver Scholar's mate in 3D, wait for the zoom, tap Review. Expect the camera to reset immediately. The report handler cancels the zoom before opening the sheet. See the before/after transform in the log. |
| **B5 · Fixed** | Start as Black, inspect the panels, flip in Options in each view. Both targeted regression tests passed, checking panel positions against board bounds. Commit `48052de` remains effective. |
| **B6 · Open** | Start a game, enter and exit Plan, then choose Options → Flip board. Expect an announcement identifying the bottom colour. The board flipped and the dedicated announcer still read “Plan mode off.” No orientation text is emitted by the flip completion path. Actual VoiceOver speech is unverified. [Portrait](review/2026-12/flip-portrait.jpg) · [Landscape](review/2026-12/flip-landscape.jpg) |
| **B7 · Open** | Start a game, resign, share PGN and inspect its header. Expect all seven roster tags and a standard Termination value. The same generator used by Share produced six roster tags and `[Termination "resignation"]`. The observed output is in the log. Native sharing and strict importer behavior are unverified. [Portrait result](review/2026-12/result-portrait.jpg) · [Landscape result](review/2026-12/result-landscape.jpg) |

## Disposition of all fourteen November recommendations

| Old rank | Status today | What is worth doing next |
|---|---|---|
| 1 Review | Landed, §§18–19 | Protect key-moment navigation and the spoken alternative. |
| 2 Say why | Partial, §20 | Feedback grades completed moves. Illegal taps and bare hint arrows remain. See rank 8. |
| 3 Seven fixes | Partial | Three fixed. Rank 3 covers the remaining four. |
| 4 Final position | Open | Rank 7. The current sheet shows statistics and actions. |
| 5 Reactive opponents | Partial in spirit | Story gives opponents individual introductions and replies between games. Ordinary opponent lines still cover greetings and outcomes. Defer mid-game commentary until a small set of reliable chess events warrants it. |
| 6 Honest progress | Partial | Story wins enforce no hints or takebacks. Ordinary records combine assisted and unassisted play, and confirmed replacement can bypass recording a loss. Fix the counter first. Preserve casual play and label completed assisted games before considering abandonment penalties. |
| 7 Alternate rematch colours | Partial | Story alternates and duo swaps the people. Solo repeats the chosen colour or rolls Random again. Low-effort later improvement for solo, with a clearly labelled next colour. |
| 8 Play from any position | Open | Rank 5. Build the internal review handoff before exposing arbitrary text import. |
| 9 Personal puzzles | Open | Rank 6. Bundled Lichess puzzles serve a different purpose. |
| 10 L6–L8 thinking time | Open for position-sensitive presentation | Search can naturally finish at different times. The minimum presentation delay is an opponent constant with jitter. Extra waiting has little demonstrated benefit. |
| 11 Pass-and-play | Landed, §21 | Protect per-player attribution, fixed orientation and turn handover. |
| 12 Time controls | Open | Defer. Backgrounding, interrupted searches and flag falls introduce significant rules and lifecycle costs on a single phone. |
| 13 3D captures tray | Open | Captured pieces are already drawn beside names. Spending board area on another representation has little value here. |
| 14 Haptics | Parked | No verified Safari implementation on the target device in this review. Do not allocate a control to it. |

**README order.** Keep the first two learning ideas in that order after the reliability fixes. Put the final-position action ahead of an evaluation graph. Key-moment navigation already supplies a direct route to consequential moves. Defer downloading more puzzles until the player's local history demonstrates exhaustion near their rating. An iPad face-to-face layout gives this player no additional phone capability. Additional themes, a free camera, network accounts, online rankings and an engine replacement would each increase maintenance without solving the reproduced problems. No exclusion merits reopening.

## Code and test health

**The 2,769-line controller matters at three specific boundaries.** In N1 a store read acknowledges a revision while the controller decides the position is equivalent. In N2 the controller decides an update is safe for one page while the worker activates for every page. In N3 the storage listener refreshes the ladder but omits the Home card backed by the same key. These are concrete reasons to define who owns a revision, an activation decision and a visible saved-game summary. There is no basis here for estimating time lost to file size. Keep rendering and control wiring where they are unless a regression test shows a reason to move them. The shared position/history helpers and pure eligibility predicate already make their individual rules inspectable.

Both actual pre-Story-release browser tests passed. That executable loaded the normal game beside Story data and refused an incompatible game envelope. Current-code tests passed for relaunching Story beside a normal save, completing progress after an interrupted settlement, and updating an open challenge in another tab. These checks explain how the new failures can coexist with healthy old-release compatibility. [Store](src/store.js) · [Historical-release tests](test/e2e/story-old.spec.js) · [Lifecycle tests](test/e2e/story.spec.js)

| Flaky check | Judgment | How to resolve it |
|---|---|---|
| Pip, 3D → 2D → 3D | **Test design.** Pip can capture or give check. A fixed 32-piece count or a scheduled Nf3 can be wrong after a perfectly legal reply. | Compare the position immediately before and after switching, derive the expected occupied squares from replay, then play a legal move in the resulting position. Include a captured-piece fixture. |
| Throttled duo handover | **Real performance signal with unresolved attribution.** The historic 33 ms p95 violates the test's 17.5 ms target on that host. That result alone cannot establish a dropped A16 frame. | Record an idle frame baseline on the same runner beside the turn trace. Keep hit testing, long tasks and the interrupted-turn check independent. Measure actual frame cadence during the same handover on the phone at 60 and 120 Hz. |
| Update during a puzzle | **Unresolved lifecycle signal.** The historic timeout was after Next, while waiting for the new version. A passing eligibility truth table and shared release fixture do not prove the browser installed, activated and reloaded in order. N2 is a distinct confirmed defect. | Trace install, waiting, Next's new puzzle ID and durable save, activation request, controller change, navigation and restored ID. Assert a single navigation at the boundary and a single recorded attempt. Keep a deadline for genuine hangs. |
| Feedback tap count | **Test design for the count.** The window ends when search finishes, so a faster search can permit fewer taps. Historical measurements did not show a timing-budget failure in the cited cases. | Control the worker completion signal for the interaction test, acknowledge a known sequence of taps, then release the reply. Keep a separate real-worker overlap test and report latency per accepted input. |

**December rerun of the four leads.** View switching and the puzzle update both passed once, as did search with feedback off. Feedback-on failed the host main-thread-gap assertion, a different failure from November’s tap count. Both duo handover cases failed while waiting to observe the temporary spinning class, before reaching their final frame checks. Instrument the class transition before triggering the move so browser polling cannot miss the entire turn. Then run the frame test independently. The Linux host was shared with other probes, and WebKit does not use the spec’s Chromium-only CPU throttle. Treat these results as test diagnostics. The two-worker impact and handover smoothness on the A16 remain unverified.

## What to protect

The app can replay legal positions locally, show both sides' move histories and explain a turning point with a square, a move and an alternative. The shared rules core keeps puzzle, board and engine legality aligned. Pass-and-play turns the same board without needing an account. Story's club rules give its progress a clear meaning, and its separate slot allows a casual game to survive a ladder session. Keep the relative Pages paths, precached assets, first-install controller guard, accessibility buttons on all 64 squares and reduced-motion behavior when changing lifecycle code.

## Installed iPhone 14 Pro checklist

- [ ] Install from Safari at the Pages subpath. After the first online launch, enable Airplane Mode, kill the app and cold-launch each mode. Confirm art, puzzle pack, engine replies and review load.
- [ ] At default and maximum Dynamic Type, inspect Home with all three resume cards, a Story challenge, promotion and the result/report sheets. Check the Dynamic Island, last visible action, home indicator, scroll reach and any supported rotation.
- [ ] With VoiceOver, play and undo a move, flip, mark both board colours, underpromote, open the report and step through both colours. Record exact utterances, focus after closing sheets and duplicate announcements.
- [ ] Compare 3D moves, captures, flips and interrupted two-player handovers with Limit Frame Rate enabled and disabled. Record the actual display cadence and missed frames against 16.7/8.3 ms budgets. Check the first tap after every screen change.
- [ ] Time review of the same 78-ply game used by the review spec, from card opening to final accuracy. Repeat a strong-opponent game with feedback on and off. Measure input during simultaneous analysis and opponent search, and record heat over sustained play.
- [ ] Lock during search, an incoming puzzle reply and a Story transition. Resume immediately and after termination. Compare the actual moves, turn, progress and first playable input. Try sound after a user tap with the silent switch in both positions.
- [ ] Stage an update on a private copy at the same subpath. Check first installation, a single busy client, an idle sibling, explicit restart and a suspended client. Record each version, transient plan and resumed position. Check which contexts share saves before interpreting a Safari/standalone comparison.

## Build briefs

### 1. Preserve the last adopted game revision

**Goal.** In `strikeadeal/neutrochess`, prevent a stale client from silently replacing valid saved game data. Reproduce N1 from this report against main. Start with `src/store.js` (`loadGame`, `saveGame`, per-key seen revision) and `src/app.js` (`persist`, `resync`, `adopt`, Home thumbnail reads, pagehide and visibility handlers). Compare a hint-only edit with an undo followed by a different move at the same ply.

**Fixed constraints.** Offline plain ES modules, existing schema envelopes, separate solo/duo, puzzle and Story slots, synchronous durable moves and newer-schema write refusal. Preserve pending puzzle verdict handling and club rules. No whole-controller rewrite.

**Yours to decide.** Choose how to distinguish a preview read from adopting write authority, how to avoid unnecessary rerenders, and when a changed snapshot should cancel pending engine work.

**Done when.** Two same-origin pages preserve hint/undo counters, moves and results across stale departure, divergent same-length lines and relaunch. Reading a thumbnail gives no authority to save an older game. Re-run the previous release against the updated saves and check engine replies still apply only to the intended position.

**Deliverables.** A small fix, deterministic regression cases that fail on the current build, and a before/after trace of revisions and the resulting PGNs.

### 2. Keep a busy client alive through a sibling's update

**Goal.** In `strikeadeal/neutrochess`, reproduce N2 with two controlled pages under `/neutrochess/`. Leave one at Home, the other in Story with a move played and Plan active. Stage a worker using the fixture in `test/e2e/offline.spec.js`. Read DECISIONS §§11, 13 and 24, `registerSW`, `applyUpdateIfWaiting`, and the activate handler in `src/sw.js`.

**Fixed constraints.** Offline first, coherent cached releases, first-install taps preserved, zero mid-game automatic reloads, no servers and no changed save format. A suspended or closed tab is part of the lifecycle. Preserve the existing local restart choice.

**Yours to decide.** Choose when clients may authorize activation, how an old page retains the assets it needs, and how closed or suspended pages affect eventual updating. Make the semantics of a manual restart in one tab explicit.

**Done when.** A busy page retains its document, selection or plan and exact saved position while another page becomes eligible. Verify open Story cards, live puzzles, finished games at Home, first install, explicit restart, offline resume and eventual upgrade after busy clients leave. Capture worker states and navigation counts and run against the real worker.

**Deliverables.** Implementation, a failing-before two-client integration test, and a short record of the activation and cleanup rules with an installed-device verification recipe.

### 3. Close the four remaining November defects

**Goal.** In `strikeadeal/neutrochess`, reproduce B1, B2, B6 and B7 using this report. Read DECISIONS §§10–11, 15–17 and 21. Inspect the 2D dark-square background, `showPromo` and tray CSS, `flipBoard` and the announcer, and the shared PGN generator.

**Fixed constraints.** Both board views, offline use, 393×852 standalone layout, manual orientation, two-player automatic turns, reduced motion, accessible names and existing save formats. Preserve underpromotion and the result reason players see in the UI.

**Yours to decide.** Choose the simplest CSS correction and tray sizing approach. Choose precise single-utterance flip wording. Keep the human-readable game-ending reason available while producing standard tags.

**Done when.** Compare actual rendered marks on light/dark squares in every board palette. Check every promotion choice fits and accepts input on every file for either side, including a flipped board. A manual flip announces the actual bottom colour once, even when the orbit is interrupted. Exported ongoing and finished PGNs include all seven tags, valid termination semantics and escaped player names. Replay exports with a strict parser. Re-run B3–B5.

**Deliverables.** Focused fixes, visual/geometry and semantic regression tests, a small collection of PGN fixtures and before/after phone-size screenshots. Record actual VoiceOver and safe-area checks separately.
