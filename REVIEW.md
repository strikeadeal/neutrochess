# NeutroChess play review · 13 December 2026

## Implementation status

| Rank | Status | PR | Notes |
|---|---|---|---|
| 1 | Fixed | [#54](https://github.com/strikeadeal/neutrochess/pull/54) | Records reopens recent games and keeps finished checks. |
| 2 | Fixed | [#55](https://github.com/strikeadeal/neutrochess/pull/55) | Checking… has no fill. The bar follows review in games played with it on. |
| 3 | Fixed | [#54](https://github.com/strikeadeal/neutrochess/pull/54), [#56](https://github.com/strikeadeal/neutrochess/pull/56) | First retry checked early, progress and waiting reason shown. Completed checks survive relaunch. |
| 4 | Fixed | [#57](https://github.com/strikeadeal/neutrochess/pull/57) | Report names the matched line and links to its course. |
| 5 | Fixed | [#58](https://github.com/strikeadeal/neutrochess/pull/58) | Returning tabs adopt counters, replacement lines and results. Previews grant no write access. |
| 6 | Fixed | [#59](https://github.com/strikeadeal/neutrochess/pull/59) | The waiting worker checks for other app windows before automatic or manual restart. |
| 7 | Fixed | [#60](https://github.com/strikeadeal/neutrochess/pull/60) | Home names the region from the activities shown. |
| 8 | Fixed | [#61](https://github.com/strikeadeal/neutrochess/pull/61) | Random rematches alternate and name the next colour. |

The play notes below describe the original build.

## Summary

I played every mode through the interface in Playwright WebKit at 393×852 with the iPhone 14 Pro's 59/34 pt insets, touch only: seven computer games from Pip to Neutro, a two-player game to mate, Story into the second room, ten puzzles, a course line learnt and drilled, and the lifecycle cases (kill, second tab, offline, an update mid-game). The core is solid. Nothing I did lost a move in a single tab, crashed, or left a dead button.

What hurts now is what happens **after** a game, because that is where the app teaches:

1. **Every finished game disappears when the next one starts.** Review, the report graph, Try again and Play here only ever cover your latest game. Records is a table of counts, not a list of games.
2. **The evaluation bar goes empty (all dark, "…") for about a second after every move.** That looks like Black winning outright. It also vanishes after the game, just when you step through the review.
3. **The post-game check takes about 10 s with move feedback off (the default), and Try again sits dimmed without saying why.** The whole check also starts again after every relaunch.

**N1 and N2 are still open**, unchanged in code and behaviour. Both need two clients sharing the same storage. My inference is that the installed app runs as one client, so I've moved them to ranks 5 and 6. The phone check below decides that.

Reproduction scripts and failing tests are on [`claude/exciting-maxwell-anr6e5-repro`](https://github.com/strikeadeal/neutrochess/tree/claude/exciting-maxwell-anr6e5-repro): [`test/e2e/review-2026-12.spec.js`](https://github.com/strikeadeal/neutrochess/blob/797714d38716282cebe042669cadd6bf51dda43c/test/e2e/review-2026-12.spec.js) fails 6 of 6 in WebKit and in Chromium on main (`3fc43b9`). The play harness is in [`tools/review-play/`](https://github.com/strikeadeal/neutrochess/tree/claude/exciting-maxwell-anr6e5-repro/tools/review-play). The play log is [review/2026-12-play/play-log.md](review/2026-12-play/play-log.md).

## How I played, and the limits

- **Build:** main at `3fc43b9`, production build `b0aabf5482`, served under `/neutrochess/` like Pages (`tools/serve.mjs`).
- **Browser:** Playwright WebKit 2359 on Linux at 393×852, device scale 2, `?debugsafe=59,34`, `isMobile`, `hasTouch`. Every move and button was a `tap` through the UI.
- **My moves:** chosen by the app's own Stockfish wasm in Node at a named level, then tapped on the board:
  - Pip's level for deliberate beginner moves;
  - Priya and Margit for "me" in casual games;
  - Aiko and Dr. Ofori against the strong opponents;
  - full strength in Story.
- **What I read:** game state from localStorage and the read-only `window.__nc` hook.
- **What I seeded:** one finished game, the first 14 plies of my Margit game, for one screenshot and two tests (findings 4 and 7). Nothing else.
- **What the browser can't show:**
  - This is WebKitGTK, not iOS Safari, so no ProMotion, no real Dynamic Type and no speech.
  - Large text is a 28 px root (about AX1).
  - VoiceOver was checked as accessible names and roles from the accessibility tree, not as spoken output.
  - "Background" was a faked `visibilitychange`. The computer's reply still arrived while "hidden"; real iOS suspends the page.
  - Offline means the server was killed after install, because Playwright WebKit can't reload under `setOffline`.
  - Drag input wasn't exercised: Playwright has no touch drag. The repo's own tests cover it.
  - My "player" was an engine, so this says nothing new about how the opponents feel to a person.

## Ranked findings

Player impact first, then effort and risk. Small means one code path plus a test; medium crosses saves, review and UI.

| Rank | Finding | Kind | Impact | Effort | Risk |
|---|---|---|---|---|---|
| 1 | Finished games vanish: no way back to an earlier game (**built**) | Feature gap | High: every game | Medium | Medium (new save key) |
| 2 | Evaluation bar empties while waiting, and disappears in review | Design bug | Medium: every move, for bar users | Small | Low |
| 3 | Post-game check: ~10 s, Try again dimmed silently, repeated after every relaunch (**repeat fixed**) | Design gap | Medium: every feedback-off game | Small–medium | Low–medium |
| 4 | The report calls the course your opening ("Nimzo-Indian" for a QGD) | Bug | Low–medium | Small | Low |
| 5 | N1: a stale tab overwrites the saved game (hint count, and now moves) | Bug, still open | High when it happens; rare when installed | Medium | High |
| 6 | N2: an idle tab's update reloads a live game in another tab | Bug, still open | Low: transient plan lost, Safari tabs only | Small–medium | Medium |
| 7 | VoiceOver hears a finished game under "In progress" | Bug | Low | Small | Low |
| 8 | Rematch with Random re-rolls your colour (w b b w w) | Design gap | Low | Small | Low |

### 1. Finished games vanish (feature gap)

**Status, 13 December: built.** Records → Recent games keeps the last 50 finished games of every kind, with their review scores, and reopens any of them in review ([DECISIONS.md](DECISIONS.md#history), `test/e2e/history.spec.js`).

**What the player experiences.** I finished a 47-move game against Dr. Ofori, lost it, and found a mistake at 9.Nd4. Then I tapped Home's big **Play Dr. Ofori** card and the game was gone ([36](review/2026-12-play/36-home-after-finished-game.jpg)). Rematch, New opponent, Import and Play here replace it in the same way. Records ([44](review/2026-12-play/44-records.jpg), [105](review/2026-12-play/105-records-after-story.jpg)) shows wins, draws and losses per opponent and nothing to open. The same is true of Story wins and two-player games.

**Evidence.** Sessions 3–5 and 13 in the play log. In code, `records` entries hold `{ opp, res, color, plies, at }`, with no moves or start position. The `game` slot holds one game, and `story-game` holds one Story game.

**Why it matters.** The report, the graph, key moments, Try again and Play here are the app's best teaching features, and each covers one game. A player who loses three games to Joon in an evening can only study the last. README's next item 2, puzzles from your own blunders, needs exactly this store.

**History.** DECISIONS-HISTORY's design-borrowing notes say "no 'View all' or game history list (Records already is one)". Play shows that Records is not a list of games: no row opens anything. The analysis-cache rejection in §18 itself says to add the cache "if re-opening old games becomes common, for example with a game history". So this is new evidence against a borrowing note, not a reversal of a measured decision.

**Direction.** Keep the last few dozen finished games in their own capped key, with moves, start FEN and `from`, people, help counts and the computed scores. List them from Records, and open one read-only into the existing review. Brief 1 below.

### 2. Evaluation bar: empty while waiting, gone in review (design bug)

**What the player experiences.** With the bar on, it shows a score once the coach has checked the position. Until then it shows "…" over a completely dark bar. At the start of each of my turns against Dr. Ofori, the bar was "checking" in 14 of 14 samples, and had a score 1 s later (play log, session 4).

A completely dark bar is the bar's picture for "Black is winning outright". So after every move it flashes to that before settling ([13](review/2026-12-play/13-pip-feedback-after-weak-move.jpg) pending, [30](review/2026-12-play/30-ofori-bar-score.jpg) settled). When the game ends the bar disappears. In review ([18](review/2026-12-play/18-pip-after-graph-tap.jpg)), a sighted player sees the caption but no evaluation; only VoiceOver gets the score.

**Cause.**
- `renderEvaluation()` sets `--fill: 0%` when there is no score (`src/app.js`, about line 277).
- The bar's gradient paints White's share from the left (`src/styles.css` `#evaluation`), so 0% means all dark.
- `show = barGame() && !game.result && !trying` hides the bar once the game is over.
- `#review-score` is `sr-only`.

**History.** DECISIONS says "Pending positions show no stale score". That stays true if the pending state paints no value (neutral, dimmed, or unchanged with "…"). Hiding the bar after the game isn't recorded as a choice. The bar "follows the board when looking back", but only during play.

**Test.** "Finding 2" (26 pending states, all 0%).

**Direction.** Brief 2 below.

### 3. The post-game check: a 10 s wait, a silent Try again, and a repeat on relaunch (design gap)

**Status, 13 December: partly fixed.** Rank 1's build keeps each finished check with the game, so a relaunch no longer repeats it. The first check's wait and the unexplained dimmed Try again remain.

**What the player experiences.** With move feedback off (the default), the result card says "Checking the game for key moments…". At the two-core approximation that lasted:
- 9.7 s for a 109-ply game against Margit;
- 11.3 s for a 103-ply game against Pip.

Unthrottled, the 183-ply Margit game was still at "Checking move 119 of 183" after 9 s.

During that time **Start review** works, but **Try again** is dimmed at your own mistake, with no reason given ([26](review/2026-12-play/26-margit-start-review.jpg), at my 14…a5?). It looks exactly as it does where it can never apply, such as at the opponent's move.

After a relaunch, which includes iOS quietly evicting the app, opening the last game re-runs the whole check: 6.3 s unthrottled for 94 plies before accuracy and Try again (session 4c). With feedback on, the review is ready at once, because the live analysis is reused.

**Cause.** The analysis lives only in memory (DECISIONS, Review: "a persistent cache would add a schema and migration to save a few seconds"). `retryAt()` needs `checked`, which `verify()` fills only after the last position (`src/app.js` about lines 287 and 345). `#btn-try` is simply `disabled` (about line 1694).

**New evidence against the rejection.** "A few seconds" measures as about 10 s per game at this approximation. It repeats on every relaunch, and it gates Try again.

**Direction.** Brief 3 below. It also gives finding 1 its saved scores.

### 4. The report calls the course your opening (bug)

**What the player experiences.** As Black I played 1.d4 d5 2.Nf3 Nf6 3.c4 e6 4.Nc3 Be7, a Queen's Gambit Declined with no …Bb4. The report says **Opening: Nimzo-Indian Defence · Open the course** ([46](review/2026-12-play/46-report-opening-label.jpg); seeded with that game's first 14 plies). The match is real: the Nimzo course's line "3.Nf3: a Queen's Gambit Declined" reaches the position. But the label names the course as if it were the opening, and teaches the wrong name. The Dr. Ofori game's "Opening: Caro-Kann Defence" was right because there the two coincide.

**Cause.** `fillReport()` writes `Opening: ${c.name}` with the course's name (`src/app.js` about line 443). It already has the matched line from `findCourse`. The shipped book has no opening names (README), so the course line's own name is the honest label.

**Test.** "Finding 4".

**Direction.** Name the line and the course, for example "Queen's Gambit Declined · in your Nimzo-Indian course". Quick win.

### 5. N1: a stale tab overwrites the saved game (still open, and wider than reported)

- **Hint count.** The 7 December script, unchanged, still fails: the hint count goes 1 → 0 when the second tab leaves.
- **Moves, too.** I tested the "same-length line" risk the last review left open. Tab B is suspended, simulated by holding back its storage events. In A, I undo and play 1.d4 instead of 1.e4. B comes back: its `visibilitychange` resync sees the same id, ply count and result, takes the early return, and keeps showing 1.e4. When B is closed, the saved game becomes B's 1.e4 e5 instead of A's 1.d4 d5. Whichever tab leaves last wins. (WebKit run in the play log; then "Finding 5" in both browsers.)
- **Cause, unchanged.** `store.loadGame()` acknowledges a revision on every read (`src/store.js` lines 55–59). `resync()`'s early return compares only id, length and result (`src/app.js` about line 2829). `pagehide` persists (about line 3050), and `saveGame` then passes its conflict check.
- **Impact for this player.** It needs two clients sharing localStorage. README says Safari and the installed app keep separate storage. I infer that the installed app runs one client at a time, so this is a Safari-tabs problem, rare for someone who plays installed. That is why it drops from rank 1. If it happens it loses data, so it stays above the cosmetic items.
- **Direction.** The [7 December brief 1](https://github.com/strikeadeal/neutrochess/blob/3fc43b9^/REVIEW.md) still applies unchanged (`git show 3fc43b9^:REVIEW.md`, "Preserve the last adopted game revision"). Add this new move-overwrite case to its done-list.

### 6. N2: an idle tab's update reloads a live game elsewhere (still open)

- **What happened.** Tab A was in a Story game against Pip, 1.e4 played, Plan on with d4 marked. Tab B sat at Home. I staged a new release and B checked for it. A reloaded into the new version. Its moves were kept (2 plies) and Plan was off ([92](review/2026-12-play/92-n2-before.jpg) → [93](review/2026-12-play/93-n2-after.jpg)).
- **Single tab, by contrast.** An update arriving mid-game waited, showed **Update ready — restart now** in Options ([90](review/2026-12-play/90-update-ready-in-options.jpg)), and tapping it reloaded in 1.7 s straight back into the game ([91](review/2026-12-play/91-after-accepting-update.jpg)).
- **Cause, unchanged.** `canAutoUpdate()` judges one page. The worker's `activate` claims every client, and each already-controlled page reloads on `controllerchange` (`src/app.js` `registerSW`, `src/sw.js`).
- **Impact.** Safari tabs only, and it loses a plan or selection, not moves.
- **Direction.** The cheapest guard is to auto-activate only when the waiting worker sees a single window client, and otherwise wait for an explicit **Update ready**. The 7 December brief 2 is the full version. "Finding 6" fails today.

### 7. VoiceOver hears a finished game under "In progress" (bug)

**What happens.** With a finished game on Home, the accessibility tree reads region **In progress** → "Back to your last game, against Dr. Ofori. You lost." The heading is the sr-only `#resume-title` (`src/index.html` line 98). Sighted players see "Last game", which is right.

**Test.** "Finding 7".

**Direction.** Name the region for what it holds. Quick win.

### 8. Rematch with Random re-rolls your colour (design gap)

**What happens.** Starting with Random and tapping Rematch four times gave me w b b w w (session 13). A player alternating to practise both sides can't rely on it, and the button doesn't say which colour is next. This was partial in the 7 December disposition (old rank 7); it's still a low-effort improvement.

**Direction.** Either alternate from the last game, or keep Random but put the next colour on the button ("Rematch as Black").

## N1 and N2, re-tested

| | 7 December | Today (`3fc43b9`) |
|---|---|---|
| N1 | Hint count 1 → 0 when a stale tab leaves | **Still open.** Same result with the original script. **Changed:** a suspended stale tab also replaces a different line of the same length (moves, not just counters). |
| N2 | Idle Home tab let an update reload a busy Story tab | **Still open.** Same result: reloaded, plies kept, Plan lost. A single tab never reloads mid-game, and an explicit update resumes the game. |

DECISIONS.md's "Known gap" notes for both are accurate.

## Quick wins

- Report label: name the matched course line, not the course (finding 4).
- A pending evaluation bar that paints no value instead of 0% (first half of finding 2).
- A dimmed Try again that says why ("Checking your mistakes…") in its label and the status (the cheapest part of finding 3).
- The Home region's VoiceOver name for a finished game (finding 7).
- Rematch shows, or alternates, the next colour after Random (finding 8).

## Bugs, with steps to reproduce from a fresh install

Each starts from a fresh profile at `https://strikeadeal.github.io/neutrochess/` (or `npm run build && npm run serve`). Failing tests are in [`test/e2e/review-2026-12.spec.js`](https://github.com/strikeadeal/neutrochess/blob/797714d38716282cebe042669cadd6bf51dda43c/test/e2e/review-2026-12.spec.js) on the reproduction branch.

**B-2 · The evaluation bar shows Black winning while it waits.**
1. Computer → Pip → White → switch on **Evaluation bar** → Play.
2. Play 1.e4 and watch the strip above the board as Pip replies.

Expected: while the score is pending, "…" on a neutral or unchanged bar. Actual: "…" on an all-dark bar for about 1 s after each move, then the score ([13](review/2026-12-play/13-pip-feedback-after-weak-move.jpg)). Test: Finding 2.

**B-2b · The bar disappears in review.** Same game. Finish or resign, tap **See the board**, then step back with ‹. Expected: the bar follows the reviewed position. Actual: no bar; the score is in an sr-only element ([18](review/2026-12-play/18-pip-after-graph-tap.jpg)).

**B-3 · Try again is dimmed at your mistake with no reason.**
1. Computer → any opponent from Margit up, with Move feedback off.
2. Play a full game with at least one mistake.
3. On the result card, tap Review → Start review.

Expected: Try again either works or says it is still checking. Actual: dimmed for about 10 s (two-core WebKit) until the check finishes, with no explanation ([26](review/2026-12-play/26-margit-start-review.jpg)). Kill and relaunch, open the last game, and it starts over (6.3 s for 94 plies, unthrottled).

**B-4 · The report calls the course your opening.**
1. Computer → Margit → Black.
2. Reach 1.d4 d5 2.Nf3 Nf6 3.c4 e6 4.Nc3 Be7. Margit's book often plays this; I reached it by play in session 3.
3. Resign, then Review.

Expected: the QGD named, linked to the Nimzo course's QGD line. Actual: "Opening: Nimzo-Indian Defence" ([46](review/2026-12-play/46-report-opening-label.jpg)). Test: Finding 4, which uses a seeded save of those moves.

**B-5 · N1, hint count.** Start a game against Pip in tab A. Open the app in tab B. Tap Hint in A. Close B. Expected: 1 hint saved. Actual: 0. Test: Finding 5 (first).

**B-5b · N1, moves.** As above, but play 1.e4 first. Put B in the background before A undoes and plays 1.d4. Bring B back, then close it. Expected: the saved game is 1.d4 …. Actual: 1.e4 … from B. Test: Finding 5 (second). The background step is simulated by holding back B's storage events.

**B-6 · N2.**
1. Open tabs A and B, both controlled by the service worker.
2. In A start Story, play 1.e4, wait for the reply, tap Plan and mark a square. Leave B at Home.
3. Deploy a new version and let B check for it.

Expected: A keeps its document and plan. Actual: A reloads, the plan is gone and the moves are kept ([92](review/2026-12-play/92-n2-before.jpg), [93](review/2026-12-play/93-n2-after.jpg)). Test: Finding 6.

**B-7 · Finished game under "In progress".** Finish any computer game, then Options → Home. With VoiceOver, swipe to the last-game row. Expected: a heading that fits a finished game. Actual: "In progress", then "…You lost." Test: Finding 7.

## What not to recommend

- **A cross-tab coordination layer** (leader election, locks, BroadcastChannel) for N1 and N2. The installed app is, as far as I can infer, one client. A store-level "only an adopted revision may be written over" rule and a single-client activation guard cover the Safari-tab case at a fraction of the risk.
- **Analysing every game in the background during play** so the review is instant. DECISIONS rejected it for battery and heat. My evidence is a 10 s wait with a progress message, not a broken flow; saving the result (finding 3) removes the repeat without the cost.
- **Cloud sync or accounts for game history.** No server is in scope, and one phone doesn't need it.
- **Recalibrating opponents from this review.** My moves came from an engine, not a person, so this play adds nothing to §12 or §39's bot-against-bot measurements.
- **Time controls, online play, more board or piece themes, or a bigger puzzle pack.** Each is already decided, and play gave no new evidence. After ten puzzles I was nowhere near exhausting 3,000.
- **Splitting the 3,168-line `app.js`.** Nothing I hit traces to its size; the bugs sit at specific boundaries (store revision, worker activation, report label).
- **A first-launch tutorial.** First launch is one tap from a game, the Home rows explain themselves, and the two Pip rows already say "Computer" and "Story · Rung 1".
- **Moving review captions out of the opponent's speech bubble.** It does read as the opponent talking ("Dr. Ofori: *Nxc3: that's it.*"), but DECISIONS chose the bubble deliberately, and play gave no new evidence that it misleads.

## What's working well and must be protected

- **Resume.** Killing the app mid-game, even with my move saved and the reply still pending, brought it straight back. Joon replied 875 ms after relaunch. Story and normal games keep separate slots.
- **Two tabs that are both awake** stay in step both ways (moves in A appear in B, and the reverse; [22](review/2026-12-play/22-margit-tab-b.jpg)–[24](review/2026-12-play/24-margit-tab-a-after-b-moved.jpg)).
- **Offline after install.** Home appeared in 256 ms with the server dead. The computer replied, Hint drew its arrow, a puzzle verdict needing Stockfish came back, and a course opened.
- **Updates never interrupt a game in a single tab.** The explicit restart resumes the exact position.
- **Club rules held** with Move feedback switched on in Computer first: no Hint, no Undo, no bar and no rating in all four Story games.
- **Puzzles.** The verdict line, a wrong move taken back with its category ([71](review/2026-12-play/71-puzzle-wrong.jpg)), the idea → piece → move hints ([72](review/2026-12-play/72-puzzle-hint-3.jpg)), Solution, unrated Retry, and resuming a puzzle from Home.
- **Courses.** An off-book move in Learn is taken back with "Not Na3. In this line, play Bc4." Drill misses are named, and the line comes back as due.
- **Two players.** The turn waits for the move to land. Hints and takebacks are credited to the right person, and Rematch swaps the people.
- **Try again** accepts the engine's move ("Nxc3: that's it.") and refuses the move from the game ([38](review/2026-12-play/38-try-again-same-move.jpg), [39](review/2026-12-play/39-try-again-solved.jpg)).
- **Input latency.** The first tap after launch reached its second frame in 65–123 ms in all 21 samples (taps 0–3000 ms after Home appeared, two cores).
- **Accessibility names.** The board is 64 named buttons ("e2, white pawn"). Every Home row and start button says what it starts and with what. At 28 px the result and report sheets grow and keep Start review on screen (bottom at 802 of 852 pt).

## Timings (measured, approximate)

**Setup.**
- Playwright WebKit 2359 on Linux (Intel Xeon 2.3 GHz, 4 vCPU), pinned with `taskset -c 2,3` to two cores, sound on, local server, scale 1.
- WebKit has no CPU-throttle setting, so the approximation is the A16's two performance cores. I'm inferring from published single-core benchmarks that an A16 core is faster than this host core, so these numbers probably err slow.
- Wall-clock times include Playwright overhead of tens of milliseconds.
- Script: `tools/review-play/12-perf.mjs` on the reproduction branch.

| What | Result |
|---|---|
| Cold launch to Home | median 315 ms (n = 3) |
| First tap after launch, click → second frame | 65–123 ms (n = 21) |
| Pip reply, tap → reply saved (includes the app's pacing) | median 731 ms, p95 957 (n = 48) |
| Margit reply | median 666 ms, p95 783 (n = 51) |
| Neutro reply, middlegame | median 1,217 ms, p95 1,376 (n = 10) |
| Hint, tap → arrow | median 618 ms (n = 3) |
| Result card → accuracy shown, feedback off | 9.7 s (109 plies), 11.3 s (103 plies) |
| Same, after relaunch, unthrottled 4 cores | 6.3 s (94 plies) |
| Evaluation bar, start of my turn → score shown, unthrottled | "checking" at 0 s, scored by 1 s, in 14 of 14 turns |

## Check on the iPhone 14 Pro

- [ ] **Can the installed app ever be two clients?** Open the installed app, then open a link to the site from Notes or Messages. Does it open Safari (separate storage) or the app? Does iOS ever show two copies? This decides whether N1 and N2 stay at 5 and 6.
- [ ] **Evaluation bar.** Play ten moves against Margit with it on, at 60 and 120 Hz. Does the empty "…" flash read as "Black is winning"? How long does it last on the A16?
- [ ] **Post-game check.** Play a feedback-off game of about 50 moves and time the result card to accuracy. Note what VoiceOver says about the dimmed Try again. Then swipe the app away, reopen and time it again.
- [ ] **Real suspension.** Lock the phone during the computer's reply and during the post-game check, then come back. Does the reply arrive? Does the check resume where it was?
- [ ] **Sustained play.** Neutro reply times (1.2–1.4 s here), heat and battery over a long game with the bar on.
- [ ] **VoiceOver speech.** The report graph, the "In progress" heading over a finished game, and Try again at a mistake while dimmed and once ready.
- [ ] **Largest Dynamic Type.** The result card and report: is Start review reachable? Check the game screen's fixed labels.
- [ ] **Sound.** With the silent switch on and off, and after a call.
- [ ] **A real Pages update mid-game.** No reload; Options shows Update ready; the restart resumes the position.

## Build briefs

Each brief is self-contained for a cold session. If you build both 3 and 1, do 3 first: brief 1 reuses the saved scores.

### Brief 1: Recent games you can reopen

```markdown
# Brief: keep recent finished games so the player can reopen any of them in review

NeutroChess is an offline chess PWA (plain HTML, CSS and ES modules, no framework) in `strikeadeal/neutrochess`, served
from GitHub Pages at https://strikeadeal.github.io/neutrochess/ and played installed from Safari on an **iPhone 14 Pro**
(393×852 pt, about 59/34 pt safe areas in portrait, A16, ProMotion). Today a finished game survives only until the next
game starts in its slot: Rematch, New opponent, Home's featured Play card, Import and Play here all replace it, and
Records shows only win/draw/loss counts. The review, report graph, key moments, Try again and Play here therefore only
ever cover your latest game. The goal: the player can find a game they finished earlier (computer, Story or two
players) and open it in the same review, with Try again and Play here working as they do now. How you do it is your
call within this brief.

Read first: README.md (After the game, Play here, Records), DECISIONS.md (Review, feedback and trying again; Saves,
tabs and interruptions; Home), REVIEW.md (13 December, finding 1 and finding 3), `src/store.js`, and in `src/app.js`
`endGame`, `adopt`, `analyse`, `verify`, `fillReport`, `renderRecords`, the result card and `persist`.

## What I see / Leads (confirm or overrule each)
- `records` entries are `{ opp, res, color, plies, at }` (no moves); `records` and `duo-records` are maps capped at 500
  and merged across tabs at write time. A game history needs moves, the start FEN, `from` (Play here games), people,
  hints/undos/eval-bar use and the computed scores.
- The analysis lives in memory (`analysis`, keyed by game id); after a relaunch the review re-runs (6.3 s for 94 plies in
  WebKit). If REVIEW rank 3 (saving scores with the game) has landed, reuse its format; if not, saving each kept game's
  scores is part of this work.
- Try again needs `analysis.checked` (filled by `verify()`), so a reopened game must either carry those checks or re-run
  only them.
- DECISIONS-HISTORY once said "no game history list (Records already is one)"; REVIEW.md finding 1 explains why that
  doesn't hold. §18 says to add an analysis cache "if re-opening old games becomes common, for example with a game history".

## Fixed constraints
- iPhone 14 Pro, installed, offline-first, no server, no new runtime dependency, relative paths under `/neutrochess/`.
- Saves: a new key (older releases ignore unknown keys); never change the `game`, `story-game`, `records` or
  `duo-records` schemas; refuse newer schemas; merge across tabs like `records` (re-read at write time). Stay well inside
  localStorage limits; cap the list.
- A reopened game is read-only history: it must never replace the live game in `game` or `story-game`, never change
  records, Story progress or the puzzle rating, and Undo must not reopen it. Play here from it starts a new game as today.
- Club rules, help counts and "set position games aren't recorded" keep their meaning.
- Accessibility: 44 pt targets, VoiceOver names that say what opens, large text, reduced motion. No idle animation.
- Taps stay responsive: no main-thread work at launch or on screen changes beyond today's budget.

## Yours to decide
- How many games, which kinds, and where the list lives (Records, per opponent, Home) without crowding a small screen.
- What a row shows and how a game opens (straight to the board, the result card or the report).
- Whether scores are stored per game, and in what shape; what happens on a reopened game whose scores are missing.
- Deleting or pinning games; export of several games.
- What not to build (for example search, filters or tags for one player on one phone).

## Definition of done
- Play three computer games, a Story game and a two-player game through the UI; each appears in the list; each opens
  into review with accuracy, the graph, key moments, Try again and Play here, without re-running the full check when its
  scores were saved.
- Relaunch (kill and reopen) and the list and scores are still there; offline too.
- Two tabs finishing games at once lose none; the previous release (built from its commit, as the `*-old.spec.js` tests
  do) ignores the new key and its saves are untouched.
- Tests that fail if a reopened game can overwrite the live game, change a record, or lose its scores.
- Screenshots at 393×852 with 59/34 insets in Playwright WebKit, normal and 28 px root text.

## Deliverables
- Code merged and deployable by pushing to `main`; a DECISIONS.md section (choices, the key's shape, alternatives
  rejected); README and VERIFICATION updated, separating browser checks from what I must check on my iPhone 14 Pro.

## How to work
- Play first, then design: settle the key and the list in DECISIONS.md before building.
- Don't ask me to choose between options. Make the call, record why, and keep going. Stop only if a decision is
  expensive to undo and depends on something only I know.
- Be honest about anything you couldn't verify.
```

### Brief 2: An honest evaluation bar

```markdown
# Brief: the evaluation bar should never show a score it doesn't have, and should follow the review

NeutroChess is an offline chess PWA (plain ES modules) in `strikeadeal/neutrochess`, served at
https://strikeadeal.github.io/neutrochess/ and played installed from Safari on an **iPhone 14 Pro** (393×852 pt, about
59/34 pt safe areas, A16, ProMotion 60/120 Hz). The optional evaluation bar (Computer → Evaluation bar) has two
problems found in play (REVIEW.md, 13 December, finding 2). After every move it shows "…" over a completely dark bar for
about a second, which is the bar's picture of "Black is winning outright". After the game it disappears, so a sighted
player stepping through the review sees captions but no evaluation (VoiceOver gets the score; sighted players get only
the report graph). Fix both. How is your call within this brief.

Read first: DECISIONS.md "Review, feedback and trying again" (Evaluation bar and Report graph paragraphs), README
"Evaluation", REVIEW.md finding 2, `src/app.js` `renderEvaluation`, `barGame`, `analyse` (the `jump`/`ahead` path),
`shownPly`, `src/styles.css` `#evaluation`, and `src/review.js` `evaluation`.

## What I see / Leads (confirm or overrule)
- `renderEvaluation()` sets `--fill: 0%` when there's no score; the CSS gradient paints White's share from the left,
  so 0% is all dark. DECISIONS says "pending positions show no stale score": keep that, but a pending bar must not
  paint a value either.
- `show = barGame() && !game.result && !trying` hides the bar once the game ends; `#review-score` is sr-only.
- The failing test "Finding 2" in `test/e2e/review-2026-12.spec.js` on branch `claude/exciting-maxwell-anr6e5-repro`
  records every bar state while pending; it sees 0% each time today.

## Fixed constraints
- iPhone 14 Pro, offline, no new dependency. The board keeps its size (the bar is a fixed 16 pt strip above it).
- No tweening, no live speech of the score, no move suggestion, no extra engine work or budget, no help under club
  rules, in two-player games, puzzles, lessons or Try again (DECISIONS). Feedback stays independent of the bar.
- No idle animation; frame budget at 60 and 120 Hz on the A16.
- Saved games keep their format; the bar setting stays per game as today.

## Yours to decide
- What a pending bar looks like (neutral, dimmed last value, hidden fill) so it can't be read as a score.
- Whether the bar shows in review only for games played with it on, or for every reviewed game, and how it relates to
  the report graph and the sr-only score.
- What not to build.

## Definition of done
- "Finding 2" passes; a new test fails if the bar shows in review with the wrong score for the shown ply.
- Screenshots at 393×852 with 59/34 insets in Playwright WebKit: pending, settled, mate, and in review.
- Frame samples during a move with the bar on, before and after, under `taskset -c 0,1`, labelled approximate.

## Deliverables
- Code merged and deployable by pushing to `main`; DECISIONS.md updated (the pending state and the review choice, with
  what you rejected); README and VERIFICATION updated, with what I must check on my iPhone 14 Pro (how the bar reads at
  120 Hz, VoiceOver in review).

## How to work
- Make the calls yourself and record why; don't ask me to choose. Be honest about what you couldn't verify.
```

### Brief 3: The post-game check, ready and remembered

```markdown
# Brief: make the post-game review ready sooner, say when Try again is waiting, and keep it across relaunches

NeutroChess is an offline chess PWA (plain ES modules) in `strikeadeal/neutrochess`, served at
https://strikeadeal.github.io/neutrochess/ and played installed from Safari on an **iPhone 14 Pro** (393×852 pt, about
59/34 pt safe areas, A16). With move feedback off (the default), the result card says "Checking the game for key
moments…" for about 10 s after a 100-ply game (9.7 s and 11.3 s measured in two-core WebKit). Meanwhile Try again sits
dimmed at the player's own mistake with no reason, looking exactly as it does where it can never apply. After a
relaunch, including iOS evicting the app, opening that game runs the whole check again (6.3 s for 94 plies). The goal:
the player knows when Try again will be ready, gets it as soon as it can be trusted, and never waits twice for the same
game. How is your call within this brief.

Read first: DECISIONS.md "Review, feedback and trying again" (Review, Try again) and "Saves, tabs and interruptions",
REVIEW.md (13 December) findings 3 and 1, `src/app.js` `analyse`, `verify`, `retryAt`, `reviewDone`, `renderButtons`
(the `btn-try` lines), `fillOver`/the result card, `adopt`, `persist`, and `src/store.js`.

## What I see / Leads (confirm or overrule)
- The analysis is in memory only. DECISIONS rejected a persistent cache "to save a few seconds"; REVIEW.md finding 3
  measures about 10 s per game plus a repeat on every relaunch, and notes Try again waits on it. That's the new evidence.
- `retryAt(ply)` needs `analysis.checked[ply]`, which `verify()` fills only after every position is scored; so the
  player's first mistake waits for the last move of the game.
- `#btn-try` is just `disabled`; VoiceOver hears "dimmed" with no reason.
- With feedback on, the live analysis is reused and the review is instant; keep that.
- REVIEW rank 1 (recent games) will want the same saved scores; choose a shape it can reuse.

## Fixed constraints
- iPhone 14 Pro, offline, no new dependency, no new engine budget or second analysis during play (DECISIONS rejected
  background analysis during play for battery and heat; don't reopen that).
- Saves: older releases must ignore whatever you add (a new key, or a field older code passes through); never lose or
  rewrite a game; refuse newer schemas; two tabs safe. Scores belong to a game id and must be dropped if the moves differ
  (Undo, Play here, an adopted save from another tab).
- Try again's rules (confirmed mistakes only, same budget) and its "nothing is saved" promise stay.
- Accessibility (labels that say why, focus kept when a control enables), no idle animation, taps stay responsive.

## Yours to decide
- Where and how the scores are saved, and how stale ones are detected.
- Whether to confirm the player's own mistakes before finishing the rest of the game, and in what order.
- What the dimmed Try again says and where (label, status, result card).
- What not to build.

## Definition of done
- A feedback-off game finished, the app killed and reopened: accuracy, key moments and Try again are there without a
  second full check (test that fails today).
- Try again at a mistake while checking has a reason in its accessible name and on screen; a test fails if it's
  silently disabled.
- Undo after the game, Play here and a save adopted from another tab never show scores from a different line.
- Before/after timings in two-core WebKit (`taskset -c 0,1`), labelled approximate: result card to accuracy, and to
  Try again ready at the first mistake, for a ~100-ply game.
- Screenshots at 393×852 with 59/34 insets.

## Deliverables
- Code merged and deployable by pushing to `main`; DECISIONS.md updated (why the cache now, the shape, alternatives
  rejected); README and VERIFICATION updated, with what I must check on my iPhone 14 Pro (time to Try again, behaviour
  after iOS evicts the app).

## How to work
- Measure first, then change. Make the calls yourself and record why; don't ask me to choose. Be honest about what you
  couldn't verify.
```
