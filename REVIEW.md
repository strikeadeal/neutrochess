# NeutroChess against Chess.com on iPhone 14 Pro · 18 December 2026

[Reviewed build 173328d](https://github.com/strikeadeal/neutrochess/tree/173328d) · [16 December review](https://github.com/strikeadeal/neutrochess/blob/f170f92/REVIEW.md) · [Play log, paired captures and measurements](review/2026-12-flagship/EVIDENCE.md)

## Verdict

NeutroChess already gives this player a full game, an annotated report and a way to try again offline. It beats the Chess.com guest route for access to that report. Spend the next release showing why a correction works, keeping live feedback useful when the engine falls behind and bringing missed positions back for practice.

## Method and sources

Follow the decision a player makes next. Can the player start the intended game, tell what happened, fix it and find it tomorrow? Rank by likely frequency and cost of getting it wrong on one phone. Impact, effort and regression risk are estimates. Effort and risk break close calls. A label is low effort, work across screens is medium, and new scheduling or durable state is high. The first three cover the correction, the wait on every assisted move and the next session. Personal mistakes edge out theme statistics because the player has already lost something in those exact positions. No usage telemetry.

Tested current main after [#82](https://github.com/strikeadeal/neutrochess/pull/82). Keep the five fixes in #83–#87. #88 and #89 expanded the openings. #91 changed the shared analysis budget and three course answers. [The previous review with its fixes recorded](https://github.com/strikeadeal/neutrochess/blob/173328d/REVIEW.md#implementation-status) remains the implementation record.

Playwright WebKit, mobile touch, 393 × 852 CSS px. NeutroChess used `?debugsafe=59,34`. [All 74 pairs](review/2026-12-flagship/EVIDENCE.md#capture-index) use scale 2, default and 28 px root text. The display target is the installed @3x phone. Linux fonts, simulated insets and root text cannot establish the installed result. Native apps, VoiceOver, speaker quality, battery and ProMotion not tested.

Both reference sites ran signed out at the same viewport. Each column below gives the source unless a cell says otherwise. [Full sequences and exceptions](review/2026-12-flagship/EVIDENCE.md) include the Chess.com observations without copying its images. [Lichess Mobile](https://github.com/lichess-org/mobile/tree/515063ede257e54986de5c98a174d96d24bfb41a) is a separate **source code** check.

| Flow | NeutroChess | Chess.com · played in browser | Lichess · played in browser |
|---|---|---|---|
| Computer | [Femi, ~1200](review/2026-12-flagship/393-setup.jpg), won in 38 | [Intermediate → Sven, 1100](https://www.chess.com/play/computer/Sven-BOT), lost in 19 | [Level 4 of 8](review/2026-12-flagship/393-li-setup.jpg), lost in four |
| Report → practice | [2.g4](review/2026-12-flagship/393-review.jpg) → [Try again](review/2026-12-flagship/393-retry.jpg). Repeated and corrected a two-player error | Three counts, then account prompt. Full review and Retry not tested | [Local analysis](review/2026-12-flagship/393-li-summary.jpg) → three White blunders → [2.f4 accepted](review/2026-12-flagship/393-li-better.jpg) → [next solution](review/2026-12-flagship/393-li-solution.jpg) |
| Five mates in one | Wrong rook move on two, nudge on three | [Puzzles](https://www.chess.com/puzzles/rated) → Nd4 incorrect, Retry → Nc7#. Hint on three | [Bf7 rejected](review/2026-12-flagship/393-li-miss.jpg), Ng4# accepted. [Hint](review/2026-12-flagship/393-li-hint.jpg) on three |
| Lesson and progression | Italian Learn and clean Drill. [Beat Pip](review/2026-12-flagship/393-win.jpg) → Rosa | [Sindarov challenge](https://www.chess.com/lessons/play-like-javokhir-sindarov/sindarov-vs-bluebaum) through …g5, opened Review Challenge. Sign-up to save progress | [Rook lesson](review/2026-12-flagship/393-li-rook.jpg) → [drill](review/2026-12-flagship/393-li-drill.jpg) → [2/6](review/2026-12-flagship/393-li-learnt.jpg) |
| Two players and import | [Sam v Jo](review/2026-12-flagship/393-pair.jpg) to mate. [PGN](review/2026-12-flagship/393-import.jpg) → [3.Bc4](review/2026-12-flagship/393-imported.jpg) | [Analysis](https://www.chess.com/analysis) loaded the score. Last Move → dragged Bc4. Played both sides to mate as a variation | [Import PGN](review/2026-12-flagship/393-li-import.jpg) opened at the end. [Dragged Bc4](review/2026-12-flagship/393-li-drag.jpg). [Played both sides to mate](review/2026-12-flagship/393-li-both.jpg) |
| Force-close | [Same position](review/2026-12-flagship/393-restart.jpg) with origin stopped | [Grook](https://www.chess.com/play/computer) offered Continue. It restored 1.e4 c5 | [Before](review/2026-12-flagship/393-li-stop.jpg) → [verification page](review/2026-12-flagship/393-li-restart.jpg). Resume not verified |

White played f3 and g4 in all three games to invite an early punishment. Local Stockfish chose White's later moves against Femi and all moves against Pip. A legal-move script exposed the king against Sven. These games test feedback, not Elo. No equivalent Story ladder or dedicated pass-and-play surfaced on the guest web routes. Analysis allowed both colours. The native equivalents for two players are documented at rank 9. No claim about signed-in limits.

### What #91 cost

Linux WebKit, `taskset -c 0,1`, **a proxy, not A16 or ProMotion**. [Protocol](review/2026-12-flagship/EVIDENCE.md#timing-protocol) · [32 trials](review/2026-12-flagship/timings.jsonl) · [polish-perf output](review/2026-12-flagship/polish.txt). Medians in ms. The same saved position after e4 e5 bypassed the book. White played Nf3. Fixed pacing, sound and evaluation off. Alternated builds. No flagship speed comparison.

| Interval | n per build | Before #91 · 4b10c20 | Main · 173328d |
|---|---:|---:|---:|
| Navigation to first successful square tap | 16 | 1,183.5 | 1,302.5 |
| Pointer down to selection and legal targets in the DOM | 16 | 5 | 4.5 |
| Move list entry to Femi reply, feedback off / on | 4 each | 580.5 / 582 | 578 / 578.5 |
| Same, Neutro | 4 each | 3,415.5 / 4,504 | 3,153.5 / 5,785 |
| Move to feedback, Femi / Neutro | 4 each | 784 / 1,010 | 1,831 / 2,781 |

[The budget change](src/engine.js#L109-L113) doubled coach nodes from 50,000 to 100,000 and raised the cap from 400 to 1,500 ms. Opponent limits stayed put. With feedback, Neutro took longer in all four paired trials. The ranges overlap. Femi's [deliberate pause](src/app.js#L194-L206) still dominated his reply. His verdict arrived after his reply in every main trial. The 119 ms launch difference includes automation scheduling. Selection preceded the reply search and measures a DOM update, not light from the screen.

[polish-perf](tools/polish-perf.mjs) separately recorded 53 menu taps per build. Median / p95 went from 6 / 38 to 5 / 34 ms. Two-player move frame intervals went from 16 / 32 to 16 / 36 ms. Neither series establishes a change in finger response. Check the coach on the phone before risking the [gain in agreement with deeper analysis](DECISIONS.md#review-feedback-and-trying-again).

## What NeutroChess does well

- **A useful report without a login.** [Femi's report](review/2026-12-flagship/393-report.jpg) has the graph, both accuracies and move classes in [Chess.com app review · help page](https://support.chess.com/en/articles/10328363-how-do-i-use-game-review-on-the-app). It names the biggest error even in a win. [Sven · played in browser](https://www.chess.com/play/computer/Sven-BOT) stopped the guest at three counts. [Lichess · played in browser](review/2026-12-flagship/393-li-summary.jpg) also gave a full report, after explicitly starting local analysis.
- **A lesson turns into recall.** Compare the same position before d4 in [Learn](review/2026-12-flagship/393-learn-centre.jpg) and [Drill](review/2026-12-flagship/393-drill-centre.jpg). The reason and arrow disappear. [A clean finish](review/2026-12-flagship/393-drill-end.jpg) advances [local progress](review/2026-12-flagship/393-progress.jpg) and starts [spaced review](README.md#how-to-play). The [Chess.com challenge · played in browser](https://www.chess.com/lessons/play-like-javokhir-sindarov/sindarov-vs-bluebaum) taught well but asked for sign-up to keep the result.
- **It gets back to the board.** [Before the kill](review/2026-12-flagship/393-stop.jpg) → [relaunch](review/2026-12-flagship/393-restart.jpg) → [another reply offline](review/2026-12-flagship/393-offline.jpg). [Chess.com · played in browser](https://www.chess.com/play/computer) also recovered the game, via Continue with network access. Direct return with the server down matters more on this phone than synchronisation.

## Ranked improvements

Each estimate reads **impact / effort / risk**. Directions are proposals.

### 1. Show why the better move works

**High / medium / medium.** [Jo allowed mate in one](review/2026-12-flagship/393-error.jpg). After [repeating Nf6](review/2026-12-flagship/393-wrong.jpg), [g6 earned “that's it”](review/2026-12-flagship/393-correct.jpg). The pawn is on g6 while the strip still says Nf6??. The player must work out which position counts and why the queen can no longer reach f7.

[Chess.com · help page](https://support.chess.com/en/articles/10328363-how-do-i-use-game-review-on-the-app) offers Show, Hide, Best and Retry. [Lichess · played in browser](review/2026-12-flagship/393-li-next.jpg) separates the played move, exercise number and solution.

**Direction.** Label the practice position, show the verified punishment beside the defence and return explicitly to the played move.

### 2. Keep late feedback attached to the right move

**High when enabled / medium / medium.** [Femi has already answered](review/2026-12-flagship/393-live.jpg) while the bar says Checking and the feedback space is empty. [A settled verdict](review/2026-12-flagship/393-verdict.jpg) is clear. On main the median verdict against Femi arrived over a second after the reply. A quick next move can displace it. Neutro also merits a contention check.

[Sven · played in browser](https://www.chess.com/play/computer/Sven-BOT) acknowledged f3 before classifying it and offered a line. Keep NeutroChess's rule against revealing the opponent's reply.

**Direction.** Use the reserved strip for “Nf3 · Checking”, retain late verdicts on their moves and measure concurrent searches on the phone before changing budgets.

### 3. Bring a player's own mistakes back tomorrow

**High / medium / medium.** [The biggest swing](review/2026-12-flagship/393-report.jpg) leads straight to [a retry](review/2026-12-flagship/393-retry.jpg). Once another game takes its place the player must find the right game in [Recent games](DECISIONS.md#history). [Try again](src/app.js#L544-L583) keeps no practice record. The player who most needs another attempt has to remember where to look.

[Lichess · played in browser](review/2026-12-flagship/393-li-better.jpg) makes corrections a numbered sequence with Next. [Chess.com · help page](https://support.chess.com/en/articles/8613856-why-should-i-pay-for-premium-on-chess-com) describes practice suggestions based on the game. Neither establishes a cross-game queue.

**Direction.** Offer a short, unrated set drawn from confirmed mistakes in local history. Start with a list computed on demand.

### 4. Let a missed theme guide the next five puzzles

**Medium / medium / low.** [A corrected miss cost 120](review/2026-12-flagship/393-solve-2.jpg). [A nudge earned half credit](review/2026-12-flagship/393-solve-3.jpg). After five finishes [Mate in 1 shows four solved and a streak of two](review/2026-12-flagship/393-streak.jpg). Those are global totals. Nothing there locates the miss after Next.

[Chess.com Custom Puzzles · help page](https://support.chess.com/en/articles/8608686-how-do-puzzles-work-on-chess-com) shows per-theme success and a previous failures filter. [Lichess · played in browser](review/2026-12-flagship/393-li-solve-5.jpg) kept recent outcomes in sight.

**Direction.** Show clean, helped and missed first tries for the chosen theme. Offer unrated retries by joining [saved IDs](src/puzzle.js#L164-L190) to local themes. Keep the daily run separate.

### 5. Explain a useful alternative in Learn

**Medium / medium / low.** [1.d4 in the Italian](review/2026-12-flagship/393-other.jpg) gets “Not the line” and a mistake symbol. The wording is accurate. The symbol can imply bad chess. [After e4](review/2026-12-flagship/393-line.jpg) the lesson goes back to explaining plans.

[Bluebaum vs Sindarov · played in browser](https://www.chess.com/lessons/play-like-javokhir-sindarov/sindarov-vs-bluebaum) explained the extra pawn after Qxd2, acknowledged Bxd4 as an alternative and asked for the other capture.

**Direction.** Use a neutral “Different line” cue and author a few position-specific contrasts where courses already branch. Keep exact recall and silence before a Drill move.

### 6. Make the Home shortcut tell the whole truth

**Medium / low / low.** [Setup](review/2026-12-flagship/393-setup.jpg) says evaluation and feedback are on. [New game vs Femi](review/2026-12-flagship/393-return.jpg) drops evaluation. The [two summaries](src/app.js#L2547-L2548) still differ. A player expecting unaided play discovers the bar on the board.

[Chess.com bot options · played in browser](https://www.chess.com/play/computer) separated Evaluation Bar from Move Feedback. Its crown introduction also explained the cost of help.

**Direction.** Generate both summaries from the same choices, name active aids and disabled takebacks, and retain replacement confirmation.

### 7. Give the next opponent a clearer introduction

**Medium / medium / low.** [Story](review/2026-12-flagship/393-story.jpg) already states the rules. Five Continue taps separate Play Pip from the first colour commitment unless skipped. [The room](review/2026-12-flagship/393-pip.jpg) says less about the next game than [Pip's tip](review/2026-12-flagship/393-promoted.jpg) about [Rosa](review/2026-12-flagship/393-rosa.jpg).

[Sven · played in browser](https://www.chess.com/play/computer/Sven-BOT) introduced his defensive style before play. [Lichess · played in browser](review/2026-12-flagship/393-li-setup.jpg) made level selection compact but impersonal.

**Direction.** Put the rival and one playing tendency first. Combine the room and greeting, show rules at commitment and keep Skip. Preserve the eleven choices and thirteen rungs.

### 8. Expand thin puzzle groups before enlarging the whole set

**Low today / medium / medium.** [Normal, Mate in 1](review/2026-12-flagship/393-streak.jpg) draws from 309 positions overall. At a fresh 1,200 just 24 lie in the initial window. Hanging pieces have ten. [Counts and selection](review/2026-12-flagship/EVIDENCE.md#five-puzzles-each) show where variety may run short. Five attempts did not establish exhaustion.

[Chess.com · help page](https://support.chess.com/en/articles/8608686-how-do-puzzles-work-on-chess-com) lets the player combine theme and rating range. That intersection matters more than the headline total.

**Direction.** Check unseen supply by band first. Fill sparse bands in a future static release, retaining existing IDs, daily choices and offline availability. Defer on-demand downloads.

### 9. Keep clocks optional and last

**Low / high / high.** [Passing to Jo](review/2026-12-flagship/393-pass.jpg) already takes a turn of the phone. A running clock changes the cost of every handover, engine pause and suspension. None of the sampled practice needed a flag.

[Chess.com · played in browser](https://www.chess.com/play/computer) offered No Timer and timed presets. [Play in Person · help page](https://support.chess.com/en/articles/8583716-how-do-i-play-in-person-against-a-friend-on-the-app) offers clocks and board flips. [Lichess Mobile · source code](https://github.com/lichess-org/mobile/blob/515063ede257e54986de5c98a174d96d24bfb41a/lib/src/view/over_the_board/configure_over_the_board_game.dart#L85-L108) distinguishes unlimited play from a clock.

**Direction.** Defer both clocks. If timed practice becomes a goal, start with an untimed default, one increment preset and explicit background rules before saving a timed game.

## Quick wins

1. **Correct [What's next](README.md#whats-next-and-what-was-left-out) in the next documentation change.** It still says 7 December and ranks PGN/FEN import first. [How to play](README.md#how-to-play) already describes both. The [paste sheet](review/2026-12-flagship/393-import.jpg) accepted PGN and [play continued](review/2026-12-flagship/393-imported.jpg). FEN was offered, not separately played. Mark import done and link the current review without hard-coding another date. High confidence, low effort and risk.
2. Ship rank 6 independently. Test all eight switch combinations, Random and Dr. Ofori. Keep Import reachable.
3. Use “Daily puzzle” on [Home](review/2026-12-flagship/393-return.jpg) and in [Puzzles](review/2026-12-flagship/393-puzzles.jpg). Put the goal on both. At [28 px](review/2026-12-flagship/393-large-courses.jpg), lead the pinned action with “Italian Game” when the [course row](review/2026-12-flagship/393-courses.jpg) disappears below it. Retain the variation, side and due count.

### Open ranks from 16 December

| Old rank | Decision and reason |
|---|---|
| 6 · Computer shortcut | Keep as 6. Active evaluation still disappears. Compact switches keep Import in view. |
| 7 · Recognisable tables | Keep the wording fix above. Drop the redraw. [One-column returns](review/2026-12-flagship/393-large-return.jpg) preserve distinct names and positions. No mistaken return reproduced. |
| 8 · Corrected move | Promote to 1. The g6 board still disagrees with the game strip, and the played references show how to separate them. |
| 9 · Story | Keep as 7. The extra taps occur on first visits and Skip works. Give a live rung one state when revising the card. |
| 10 · Home transition | Drop from the build queue. [Earlier overlap](review/2026-12-16-review/normal.mp4) warrants a phone check. No lost tap observed on the sampled return. Menu timings alone cannot decide a motion change. |
| 11 · Large Courses | Keep as quick win 3. The pinned action remains available. A clearer name costs less than a new header. |

## Flagship features left out on purpose

[Scope and earlier decisions](README.md#whats-next-and-what-was-left-out). None reopened.

| Leave out | Reason for this phone |
|---|---|
| Online opponents, accounts, cloud coach and leaderboards | The game, review and return must work without a network or identity. |
| Puzzle Rush, Storm and timed puzzle rewards | A time bonus competes with taking a second look. [Chess.com · help page](https://support.chess.com/en/articles/8608686-how-do-puzzles-work-on-chess-com) describes Rush separately from training. |
| Premoves | Even with the longer Neutro wait, an untimed player gains no clock advantage. Queuing a move adds a way to commit on the wrong position. |
| Engine controls, threads and the full network | Each has a different benefit and cost on the installed phone. See [Engine trade-offs](#engine-trade-offs). |
| Adaptive strength, a bot catalogue and a second engine | [Chess.com · help page](https://support.chess.com/en/articles/8614091-how-can-i-play-against-the-chess-com-bots) describes adaptive bots. [Lichess Mobile · source code](https://github.com/lichess-org/mobile/blob/515063ede257e54986de5c98a174d96d24bfb41a/lib/src/view/offline_computer/opponent_settings.dart#L14-L39) offers Maia. A stable rival makes a rematch easier to judge. |
| Many themes, sound packs and new portrait sets | More assets to cache and more contrast combinations to check. Keep three boards and one recognisable cast. |
| 3D and camera controls | Perspective spends square area and complicates targeting at 393 pt. |
| Face-to-face tablet layout and landscape redesign | This player passes a portrait phone. The next player already gets the near side. |
| Native haptics | Reliable installed Safari support not verified. Keep every cue visible. |

### Engine trade-offs

- **Engine controls.** Search limits, hash size and the number of lines shown let an experienced player trade response time and memory use for deeper analysis or a comparison of alternatives. Those choices add setup and testing, and changing the budget for play or judging can alter opponent strength or verdicts. The named opponents give this player a strength choice, while the coach has its own budget.
- **Threads.** Parallel search could examine more positions in the same time, which could shorten a long reply or report. Extra threads could also compete with the coach for CPU time and increase heat and battery use. Stockfish's threaded WebAssembly build needs cross-origin isolation for `SharedArrayBuffer`. GitHub Pages does not provide the required response headers for this app.
- **Full network.** Stockfish's larger evaluation network can assess positions more accurately and may improve move choices or judgements. It adds tens of megabytes to download and cache for offline play, uses more memory and can reduce the number of positions searched within the same time limit. The net effect on search quality, battery and response time was not tested on the iPhone 14 Pro. The review timings used single-threaded lite.

[Engine and opponent strength](DECISIONS.md#engine-and-opponent-strength)

## What to protect

**Play.** Keep the [full-width board and targets](review/2026-12-flagship/393-selected.jpg), turn marker, quiet notation, promotion guard, Plan and [disabled reasons](review/2026-12-flagship/393-options.jpg). Preserve the [equal tables](review/2026-12-flagship/393-home.jpg), six labelled tabs, one-tap returns, replacement check and separate Story, puzzle and course saves. No seventh tab.

**Opponents.** Keep Femi's [gambling line after defeat](review/2026-12-flagship/393-result.jpg) and Pip's [handover to Rosa](review/2026-12-flagship/393-promoted.jpg). The [calibration](DECISIONS.md#added) gives the four steps from Tomasz through Aiko 61.4–67.1% for the stronger bot across 768 games per step. Priya to Tomasz was much steeper at 95.3% in 192 games. Watch that step before adding another rival. Bot scores cannot establish human ratings or a wall for this player.

**Touch and sound.** The [drag](review/2026-12-flagship/393-drag.jpg) kept a landing outline. Mouse drags landed on all three boards in WebKit. Finger occlusion and drag feel not tested. [Touch code](src/app.js#L2240-L2251) starts a drag at 6 px, lifts the piece 0.45 square and scales it to 1.25. [Motion settings](src/look.js#L1-L3) specify a 170 ms slide. [Lichess Mobile · source code](https://github.com/lichess-org/mobile/blob/515063ede257e54986de5c98a174d96d24bfb41a/lib/src/model/settings/board_preferences.dart#L261-L278) offers magnification and 150 ms or zero animation. Those are configured values. Keep reduced motion and interruptible turns.

[Local sounds](src/sound.js#L1-L22) distinguish captures, a sharper check and two knocks for castling, 90 ms apart. Keep [mute](review/2026-12-flagship/393-settings.jpg) and visible equivalents. [Lichess Mobile · source code](https://github.com/lichess-org/mobile/blob/515063ede257e54986de5c98a174d96d24bfb41a/lib/src/view/settings/sound_settings_screen.dart#L41-L63) has volume and theme controls. No listening comparison made.

## Checks for the installed iPhone 14 Pro

- [ ] Update from Pages, wait for installation, play Femi, force-close and reopen in flight mode. Check turn, one reply only, artwork and a complete report. Repeat while the coach is busy. [The offline simulation had mixed results](review/2026-12-flagship/EVIDENCE.md#shared-board-import-and-return).
- [ ] From e4 e5 play Nf3 against Femi and Neutro with feedback off and on. Record first highlight, reply and verdict separately, cold and after ten moves. Check heat, skipped frames and whether a fast next move hides a judgement.
- [ ] Drag to an edge, cancel, castle and promote. Check finger clearance, cue timing, silent switch and mute. Tap during a two-player turn. Repeat with Reduce Motion.
- [ ] Use the largest Dynamic Type and VoiceOver. Check the Home shortcut, course action, fixed feedback strip, Jo's corrected move and return to Nf6. Hear the side, move and verdict once. Keep controls clear of both insets.
- [ ] Open Options → Home mid-game and tap the puzzle as Home enters. Check for doubled motion or a swallowed tap. Resume the game and confirm the position.
- [ ] Miss a puzzle, finish it, use a nudge on another and compare the rating, clean streak and daily run after relaunch. Reopen a finished game without replacing the active one.

## Build briefs

### 1 · Explain the correction

Start with [Sam v Jo](review/2026-12-flagship/393-error.jpg). Keep the game strip as history. During a retry put “Practice · Black to move” above the board, then “Practice · 3…g6”. Offer “Show mate” and “Back to 3…Nf6”. Replay 4.Qxf7# only from the recorded Nf6 position. On the corrected board show that g6 blocks the queen's diagonal from h5 to f7. Verify the ray and legal moves. If the record cannot prove a threat, show only the verified move.

Reuse [Try again](src/app.js#L544-L583). No new saved fields. Test a repeated error, equal alternative, no recorded punishment, interrupted playback, VoiceOver and reduced motion. Returning must restore the exact ply, focus and orientation. Compare PGN, accuracy, history and puzzle rating before and after.

### 2 · Show what the coach is checking

Reserve the existing line from the first tap. Associate pending and completed feedback with game ID, position and ply. On a fast second move keep the newer caption and update only the earlier notation. Give the fixed-size verdict a readable detail view through the existing move tap. Clear pending state on failure, Undo, replacement and review. Never announce a stale verdict or an opponent suggestion during play.

First measure with [the same paired probe](review/2026-12-flagship/EVIDENCE.md#timing-protocol) and on the phone. If contention repeats, compare deferring coach work during the strongest reply against the present schedule. Check the cost to verdict time too. Keep the 100,000-node judgement, no board movement and no new game setting. Test rapid moves, bar alone, both aids, neither aid and Story.

### 3 · Practise a recent mistake

Add “From your games” within Puzzles, with a count and the source game. Start with up to three recent confirmed solo or Story mistakes by the player, one per game. Use completed checks in the [last 50 games](src/app.js#L380-L387). Ignore partial, missing and unconfirmed checks. Leave two-player identity out until the player can choose a side.

Build the set in memory. Reuse the retry judge, keep the original continuation hidden until requested and label the session “Practice · unrated”. Show position in set, Next and return to the game. Avoid a new mandatory save or copies of games. Test no eligible positions, history eviction, an alternative as good, interrupted practice and a live daily puzzle. Confirm identical first-try records, streaks, standings, saved games and PGNs after leaving.

## Implementation status

| Rank | Status | PR | Change and save impact |
|---|---|---|---|
| 1 · Why the better move works | Fixed | [#93](https://github.com/strikeadeal/neutrochess/pull/93) | Try again labels the practice board, says what a right move stops when the rules show it, replays the recorded punishment from the played move and returns to it. No saved data changes. |
| 2 · Late feedback on the right move | Fixed | [#95](https://github.com/strikeadeal/neutrochess/pull/95) | The feedback line names the move being checked ("2. Nf3 · Checking…") until its verdict, keeps following your latest move, and empties when the check fails or the move goes; coach budget and schedule unchanged. No saved data changes. |
| 3 · Your own mistakes again | Fixed | [#96](https://github.com/strikeadeal/neutrochess/pull/96) | Puzzles offers From your games: up to three confirmed mistakes of yours from recent checked games, worked out from `history` when drawn, practised with Try again, unrated and unsaved. No saved data changes. |
| 4 · A missed theme guides the next puzzles | Fixed | [#97](https://github.com/strikeadeal/neutrochess/pull/97) | Puzzles counts the chosen theme's first tries (clean, helped, missed) from the attempts record and offers its latest miss again, unrated; the board's chip says "Practice · unrated" for any puzzle that won't count. Rating, streak and daily run unchanged. No saved data changes. |
| 5 · A useful alternative in Learn | Fixed | [#98](https://github.com/strikeadeal/neutrochess/pull/98) | Learn marks another move as "Different line" with the book icon, not the mistake icon; where it starts another line of the same course it names that line and gives that line's own note on the move. Drill unchanged. No saved data changes. |
| 6 · The Home shortcut tells the whole truth | Fixed | [#99](https://github.com/strikeadeal/neutrochess/pull/99) | Home's New game row and Computer's button build their summary from one function, naming both aids and "Takebacks off"; all eight combinations, Random and Dr. Ofori tested. Replacement confirmation and Import unchanged. No saved data changes. Quick win 2. |
