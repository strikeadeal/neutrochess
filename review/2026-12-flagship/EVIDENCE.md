# Play log · 18 December 2026

[Review](../../REVIEW.md) · [Femi and Pip scores](games.pgn) · [Timing trials](timings.jsonl)

## Capture conditions

Playwright 1.63.0, Linux WebKit, mobile touch, 393 × 852 CSS px, scale 2. Each pair is a viewport JPEG at 786 × 1704. The second shot sets `:root { font-size: 28px !important }` on the same position, then removes the override. Content can settle between shots. NeutroChess used the production build of 173328d at `/neutrochess/?debugsafe=59,34`. The [fixed game type](../../src/styles.css#L85-L88) makes some pairs identical. This simulates neither iOS fonts nor system Dynamic Type.

Lichess.org and Chess.com were signed out in WebKit at the same viewport. Their web pages control their own insets. The comparison pairs below are Lichess only. Chess.com evidence is the public route and the observed sequence. No account created. No native app or supplied phone screenshot in this run.

## Games and review

**NeutroChess.** Home → Computer → Femi, White, feedback and bar on. Tapped 1.f3, returned through Options → Home → Continue, then g4, a3 and b3 to expose the king. After that, local Stockfish 17.1 at 20,000 nodes chose White's moves, as it did throughout the Pip game. All moves went through the board, including the wins. No result injection. The report after 38.Qe8# gave 90.2 and 87.8, singled out 2.g4 and offered e4. Opened Try again. Tested the full wrong and right sequence in the repeatable two-player mate below. The settled f3 judgement is a separate feedback-only game with 1…e6. The Femi win started 1…d5.

**Chess.com · played in browser · [Play Bots](https://www.chess.com/play/computer/Sven-BOT).** Start → Intermediate → Sven (1100) → Options → Move Feedback → Play, untimed. Sven called his style defensive. The introduction linked crowns to help used. The first feedback went from “was played” to a verdict. For f3 it showed Mistake, e4 and a sample line. The rest of White's moves used a simple legal-move script favouring exposed king moves. This tested the interfaces, not relative strength.

```text
1.f3 g5 2.g4 d6 3.a3 Bh6 4.b3 Bxg4 5.e3 Be6 6.Ke2 c5
7.Kf2 Nc6 8.Ke2 Qc7 9.Kf2 Ne5 10.Ke2 Nf6 11.Kf2 O-O
12.Kg3 g4 13.Kh4 Ng6+ 14.Kg3 c4 15.Kf2 gxf3 16.Kxf3 Qc5
17.Kg3 Ne4+ 18.Kf3 Qf5+ 19.Kg2 Nh4# 0-1
```

The result offered New Bot and Rematch. After analysis the panel read 3 Best, 3 Miss, 5 Mistake and “Create Account to View Analysis”. Review from the separate Analysis board also opened sign-up. Full report, Retry and earned crown persistence not tested. [App review controls](https://support.chess.com/en/articles/10328363-how-do-i-use-game-review-on-the-app) are **help page** evidence only.

**Lichess · played in browser · [Play against computer](https://lichess.org/).** Standard, Unlimited, level 4 of 8, played as White. The setup shot still highlights Random side. 1.f3 d5 2.g4 e5 3.a3 c5 4.b3 Qh4#. Analysis board → Analyze on your device → Analyse → OK → Review White’s mistakes. The browser downloaded engine data. The report showed 40% and 56% accuracy. Played 2.f4 in place of g4, got Good move and Next, then used View the solution for 3.a3. The answer 3.Bg2 and original move had separate entries. The report also flagged Black missing 3…Qh4#. No server analysis requested.

## Five puzzles each

**NeutroChess.** Puzzles → Mate in 1 → Normal. Played the shipped answers by tapping the squares. On board two tried Rb8 before Bh4#. On three used one nudge. The score sequence was 1, 0, ½, 1, 1. The last screen showed 1,209 provisional, four solved and two in a row. IDs in order were 5yQAU, 9qGeC, z1syt, I8tFC and IMGc3.

**Chess.com · played in browser · [Puzzles](https://www.chess.com/puzzles/rated).** Two loads stalled on the initial board. A fresh guest context reached five mates. Qe8#, Nd4 → Incorrect → Retry → Nc7#, Hint → Qh5#, Qxh7#, Re8#. Hint restated the mate goal and changed to Move. Retry, Analysis and Next Puzzle followed a solve. No guest rating delta seen. Member streaks and custom training not tested.

**Lichess · played in browser · [Mate in 1](https://lichess.org/training/mateIn1).** Used the visible piece locations and legal moves to select mates. Hc7zW Qd1#, Ga0ZB Bf7 → try again → Ng4#, UY6pW Get a hint → Ng5#, vLWrK Qa8#, nxzXa Qxa3#. Continue training kept the recent coloured results. The drill offered registration for personalisation. These short lines test recovery, not multi-move judging.

**Local supply.** Counted the entries in [puzzles.txt](../../src/puzzles.txt) with [parseSet and inTheme](../../src/puzzle.js#L17-L55). For a fresh 1,200 on Normal the [first window](../../src/puzzle.js#L126-L141) is 1,025–1,175 inclusive. Of 3,000, 210 qualified, including 24 of 309 mates in one, 10 of 195 hanging pieces and 12 of 178 skewers. Themes overlap. The window widens and the rating moves. These counts cannot predict a date of exhaustion.

## Teaching and progress

**NeutroChess.** Courses → recommended Italian Game → Giuoco Piano. Played both Learn and Drill through 11.O-O O-O, then returned Home. In a separate Learn run tried 1.d4, waited for the takeback and played 1.e4. Story → Play Pip → five Continue taps → Play as White. After 5.Bxf7# followed Continue to Rosa's challenge as Black. Later rooms not tested.

**Chess.com · played in browser · [Bluebaum vs Sindarov](https://www.chess.com/lessons/play-like-javokhir-sindarov/sindarov-vs-bluebaum).** Lessons showed Pawn and 0/10. Opened Play Like Javokhir Sindarov → Start → Start. In Challenge 1/1, Qxd2 was incorrect because White kept the extra pawn. Bxd4 was an alternative. Nxd4 was the requested capture. Continued with Bxd4+, Qg5, Nf4, Qh6 and Bxh3. The lesson accepted Rad8 as an alternative but wanted Re6. Used the knight-sacrifice hint, played Nd3, Qxh3+ and Qg3+, tried Re5 and saw the queen sacrifice. The last hint led to g5 and a mate threat on the h-file. Sign-up offered to save progress. Closed it and opened Review Challenge. No guest rank advance verified.

**Lichess · played in browser · [Chess basics](https://lichess.org/learn#/1).** The rook → Let's go → e2 to e7, then c7 to c5 to g5. The next exercise showed 2/6 and rewarded shorter routes. This is a lesson step. No rival ladder found on this route.

## Shared board, import and return

**NeutroChess.** Sam and Jo, automatic turn. 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7#. Waited for the board to face each player before moving. Opened Review → Start review → 3…Nf6 → Try again, repeated Nf6 and corrected to g6. Separately imported `1. e4 e5 2. Nf3 Nc6` in Two players, started and played 3.Bc4.

**Chess.com and Lichess · played in browser · [Chess.com Analysis](https://www.chess.com/analysis) and [Lichess Analysis](https://lichess.org/analysis).** Loaded the same PGN. Chess.com opened at the start with the score below. Used Last Move. Lichess opened on 2…Nc6. Dragged the bishop to c4 on each. Played both sides of 1.f3 e5 2.g4 Qh4# on both analysis boards, as a variation on Chess.com. These boards are substitutes for pass-and-play. Native named games, clocks and turns not tested. [Chess.com Play in Person](https://support.chess.com/en/articles/8583716-how-do-i-play-in-person-against-a-friend-on-the-app) is a **help page**. [Lichess Mobile clock setup](https://github.com/lichess-org/mobile/blob/515063ede257e54986de5c98a174d96d24bfb41a/lib/src/view/over_the_board/configure_over_the_board_game.dart#L85-L108) is **source code**.

**Force-close.** Used disposable persistent WebKit profiles and SIGKILL on their MiniBrowser process. Reopened each URL in its own profile. NeutroChess had a controlling worker and had reloaded. Dragged e2 to e4, waited for Femi, stopped the HTTP server before killing WebKit and left it down. 1.e4 e5 returned and 2.Nf3 Nc6 followed. In an earlier, separate probe, switching Playwright offline immediately after worker takeover left missing table art and an unavailable check after 1.f3 e6 2.g4 Qh4#. That simulation cannot establish installed behaviour. Cold offline completion of a report after a restart remains a phone check.

**Chess.com · played in browser.** [Grook](https://www.chess.com/play/computer) answered 1.e4 with c5. After the kill the picker offered New Game and Continue. Reopened the profile once more and tapped Continue. The score was still 1.e4 c5. **Lichess · played in browser.** Level 4, 1.e4 c5. Reopening the game URL reached a browser verification page. Resume not tested beyond that point. Both sites had network access.

## Capture index

Default and 28 px root text. Each row links the same step. All Lichess entries are **played in browser**.

| Step | Default | 28 px |
|---|---|---|
| NeutroChess · home | [View](393-home.jpg) | [View](393-large-home.jpg) |
| NeutroChess · setup | [View](393-setup.jpg) | [View](393-large-setup.jpg) |
| NeutroChess · live | [View](393-live.jpg) | [View](393-large-live.jpg) |
| NeutroChess · return | [View](393-return.jpg) | [View](393-large-return.jpg) |
| NeutroChess · verdict | [View](393-verdict.jpg) | [View](393-large-verdict.jpg) |
| NeutroChess · options | [View](393-options.jpg) | [View](393-large-options.jpg) |
| NeutroChess · settings | [View](393-settings.jpg) | [View](393-large-settings.jpg) |
| NeutroChess · result | [View](393-result.jpg) | [View](393-large-result.jpg) |
| NeutroChess · report | [View](393-report.jpg) | [View](393-large-report.jpg) |
| NeutroChess · review | [View](393-review.jpg) | [View](393-large-review.jpg) |
| NeutroChess · retry | [View](393-retry.jpg) | [View](393-large-retry.jpg) |
| Lichess · setup | [View](393-li-setup.jpg) | [View](393-large-li-setup.jpg) |
| Lichess · start | [View](393-li-start.jpg) | [View](393-large-li-start.jpg) |
| Lichess · mate | [View](393-li-mate.jpg) | [View](393-large-li-mate.jpg) |
| Lichess · analysis | [View](393-li-analysis.jpg) | [View](393-large-li-analysis.jpg) |
| Lichess · report | [View](393-li-report.jpg) | [View](393-large-li-report.jpg) |
| Lichess · summary | [View](393-li-summary.jpg) | [View](393-large-li-summary.jpg) |
| Lichess · retry | [View](393-li-retry.jpg) | [View](393-large-li-retry.jpg) |
| Lichess · better | [View](393-li-better.jpg) | [View](393-large-li-better.jpg) |
| Lichess · next | [View](393-li-next.jpg) | [View](393-large-li-next.jpg) |
| Lichess · solution | [View](393-li-solution.jpg) | [View](393-large-li-solution.jpg) |
| NeutroChess · puzzles | [View](393-puzzles.jpg) | [View](393-large-puzzles.jpg) |
| NeutroChess · solve-1 | [View](393-solve-1.jpg) | [View](393-large-solve-1.jpg) |
| NeutroChess · miss | [View](393-miss.jpg) | [View](393-large-miss.jpg) |
| NeutroChess · solve-2 | [View](393-solve-2.jpg) | [View](393-large-solve-2.jpg) |
| NeutroChess · hint | [View](393-hint.jpg) | [View](393-large-hint.jpg) |
| NeutroChess · solve-3 | [View](393-solve-3.jpg) | [View](393-large-solve-3.jpg) |
| NeutroChess · solve-4 | [View](393-solve-4.jpg) | [View](393-large-solve-4.jpg) |
| NeutroChess · solve-5 | [View](393-solve-5.jpg) | [View](393-large-solve-5.jpg) |
| NeutroChess · streak | [View](393-streak.jpg) | [View](393-large-streak.jpg) |
| Lichess · solve-1 | [View](393-li-solve-1.jpg) | [View](393-large-li-solve-1.jpg) |
| Lichess · miss | [View](393-li-miss.jpg) | [View](393-large-li-miss.jpg) |
| Lichess · solve-2 | [View](393-li-solve-2.jpg) | [View](393-large-li-solve-2.jpg) |
| Lichess · hint | [View](393-li-hint.jpg) | [View](393-large-li-hint.jpg) |
| Lichess · solve-3 | [View](393-li-solve-3.jpg) | [View](393-large-li-solve-3.jpg) |
| Lichess · solve-4 | [View](393-li-solve-4.jpg) | [View](393-large-li-solve-4.jpg) |
| Lichess · solve-5 | [View](393-li-solve-5.jpg) | [View](393-large-li-solve-5.jpg) |
| NeutroChess · courses | [View](393-courses.jpg) | [View](393-large-courses.jpg) |
| NeutroChess · other | [View](393-other.jpg) | [View](393-large-other.jpg) |
| NeutroChess · line | [View](393-line.jpg) | [View](393-large-line.jpg) |
| NeutroChess · learn | [View](393-learn.jpg) | [View](393-large-learn.jpg) |
| NeutroChess · learn-centre | [View](393-learn-centre.jpg) | [View](393-large-learn-centre.jpg) |
| NeutroChess · learn-end | [View](393-learn-end.jpg) | [View](393-large-learn-end.jpg) |
| NeutroChess · drill | [View](393-drill.jpg) | [View](393-large-drill.jpg) |
| NeutroChess · drill-centre | [View](393-drill-centre.jpg) | [View](393-large-drill-centre.jpg) |
| NeutroChess · drill-end | [View](393-drill-end.jpg) | [View](393-large-drill-end.jpg) |
| NeutroChess · progress | [View](393-progress.jpg) | [View](393-large-progress.jpg) |
| Lichess · rook | [View](393-li-rook.jpg) | [View](393-large-li-rook.jpg) |
| Lichess · drill | [View](393-li-drill.jpg) | [View](393-large-li-drill.jpg) |
| Lichess · learnt | [View](393-li-learnt.jpg) | [View](393-large-li-learnt.jpg) |
| NeutroChess · story | [View](393-story.jpg) | [View](393-large-story.jpg) |
| NeutroChess · pip | [View](393-pip.jpg) | [View](393-large-pip.jpg) |
| NeutroChess · win | [View](393-win.jpg) | [View](393-large-win.jpg) |
| NeutroChess · promoted | [View](393-promoted.jpg) | [View](393-large-promoted.jpg) |
| NeutroChess · rosa | [View](393-rosa.jpg) | [View](393-large-rosa.jpg) |
| NeutroChess · pass | [View](393-pass.jpg) | [View](393-large-pass.jpg) |
| NeutroChess · pair | [View](393-pair.jpg) | [View](393-large-pair.jpg) |
| NeutroChess · pair-report | [View](393-pair-report.jpg) | [View](393-large-pair-report.jpg) |
| NeutroChess · error | [View](393-error.jpg) | [View](393-large-error.jpg) |
| NeutroChess · try | [View](393-try.jpg) | [View](393-large-try.jpg) |
| NeutroChess · wrong | [View](393-wrong.jpg) | [View](393-large-wrong.jpg) |
| NeutroChess · correct | [View](393-correct.jpg) | [View](393-large-correct.jpg) |
| NeutroChess · import | [View](393-import.jpg) | [View](393-large-import.jpg) |
| NeutroChess · imported | [View](393-imported.jpg) | [View](393-large-imported.jpg) |
| Lichess · import | [View](393-li-import.jpg) | [View](393-large-li-import.jpg) |
| Lichess · drag | [View](393-li-drag.jpg) | [View](393-large-li-drag.jpg) |
| Lichess · both | [View](393-li-both.jpg) | [View](393-large-li-both.jpg) |
| NeutroChess · drag | [View](393-drag.jpg) | [View](393-large-drag.jpg) |
| NeutroChess · stop | [View](393-stop.jpg) | [View](393-large-stop.jpg) |
| NeutroChess · restart | [View](393-restart.jpg) | [View](393-large-restart.jpg) |
| NeutroChess · selected | [View](393-selected.jpg) | [View](393-large-selected.jpg) |
| NeutroChess · offline | [View](393-offline.jpg) | [View](393-large-offline.jpg) |
| Lichess · stop | [View](393-li-stop.jpg) | [View](393-large-li-stop.jpg) |
| Lichess · restart | [View](393-li-restart.jpg) | [View](393-large-li-restart.jpg) |

## Timing protocol

Linux WebKit on two CPUs, **a proxy, not A16 or ProMotion**. Built each commit with `node tools/build.mjs` and used `node tools/serve.mjs` at two ports. 4274 is 4b10c20, 4275 is 173328d. Closed the play sessions before sampling. No flagship timings.

**[Board samples](timings.jsonl).** A temporary Playwright probe used `taskset -c 0,1` and the page settings from [polish-perf](../../tools/polish-perf.mjs), with the [saved position approach](../../tools/evaluation-perf.mjs) and [test helpers](../../test/e2e/helpers.js). To repeat the trials:

1. Launch WebKit once. For each trial use a fresh mobile touch context, 393 × 852, default scale and text, workers for the engine allowed, service workers blocked. Seed sound off. Fix Math.random at 0.5 for opponent pacing. Use a White saved game with no move history at `rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2`. This takes opening book choices out of the reply. Evaluation off.
2. Before navigation install a capturing pointerdown listener and a document subtree MutationObserver for attributes and children. Navigate to the subpath with simulated insets. At DOMContentLoaded wait for player state, then Playwright tap g1. Record the event timestamp from navigation start as **launch**. Require successful selection. Record elapsed time from that timestamp to the first mutation callback seeing both `.sq.sel` and `.sq.tgt` as **highlight**. These include automation scheduling on launch and end before physical display. They exclude OS launch and browser process creation.
3. Wait 1,500 ms after selection, then tap f3. Record performance.now() when the first `#moves .san` appears as **move**. Record elapsed time to the second as **reply**, including deliberate opponent pacing. **coach** is elapsed time from move to non-empty `#feedback` in feedback trials. No waiting for piece landing. All units ms.
4. Each round runs Femi then Neutro, feedback off then on per opponent. Compare both builds in each condition. Alternate the first build by round, starting with 4274. Four rounds. Medians average the middle two. There are 16 first taps and four replies per condition per build. Keep outliers. A small difference cannot establish a regression. In particular the selection happens before the move starts the reply.

**[Standard run](polish.txt).** Run the unchanged tool separately per port, for example `BASE_URL=http://localhost:4275/neutrochess/ taskset -c 0,1 node tools/polish-perf.mjs`. Its tap series covers menu controls through click handling. Its moves series samples animation frame intervals around two-player e4. Neither times square selection. The first trials during other browser work were discarded for contention and both builds were run again in isolation.
