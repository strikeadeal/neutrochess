# Touch play · 16 December 2026

[Ranked review](../../REVIEW.md) · [Source at f9a3ff1](https://github.com/strikeadeal/neutrochess/tree/f9a3ff1)

Playwright WebKit 26.5 on Linux, local Pages build 2842f03ade, /neutrochess/?debugsafe=59,34. Mobile touch at 393×852 CSS px, scale 2. Each JPEG is 786×1704. Default root 17 px, large 28 px. Most pairs show the same position resized in place. Analysis, animations and scroll offsets may advance between frames. The large controls shot scrolls the Takebacks row into view. No real Dynamic Type, SF Pro, status bar, home indicator or VoiceOver. The installed reference images IMG_8309 through IMG_8316 were visible inline only. No WebKit substitute is named as a phone original.

Disposable profiles with normal UI saves only. No seeded games, storage edits, app hooks or synthetic results. Controls and named square buttons operated by taps. Stockfish 12 helped choose moves from the accessible board against Pip and Femi and on the first rung. The Neutro loss deliberately exposed the king. The games demonstrate interface behaviour, not human difficulty. Review of the rendering followed play.

## Motion

| Route | Default | Large |
|---|---|---|
| Home → Two players → 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7# → report → review → Options → Home | [Normal](normal.mp4) | [Normal](large-normal.mp4) |
| Same route with prefers-reduced-motion | [Reduced](reduced.mp4) | [Reduced](large-reduced.mp4) |
| Two players → 1.a4 h5 2.a5 h4 3.a6 h3 4.axb7 hxg2 5.bxa8 → Previous → queen | [Promotion](promotion.mp4) | See picker-back and picker-result below |

Silent 25 fps recordings, encoded with a one-pixel right pad for H.264. Inspect the ordinary clip around 4–8 s for turns, 9–11 s for the capture and result, then 14–15 s for Home. These show sequencing only. Frame holds include recorder and host load. No A16, ProMotion, sound latency or thermal claims.

## Replay notes

- Computer. Pip with all three aids on, 1.Nc3 c5, Undo, then 11.Ne6#. Femi with all three off, 35.b8=Q# while viewing 2…Qxd5. Neutro with feedback and evaluation on and takebacks off, 1.f3 d5 2.g4 e5 3.a3 Qh4#. Review, retry g4 then f4. Reopen the result in Records.
- Story. Play Pip as White, continue through all introductions, win with 27.Qg7# and meet Rosa. No claim about later rooms.
- Puzzles. After 38…Rf4 try a4, use all three hints and play Rxh6+ gxh6 Qg8#. In the next problem exchange queens then leave the unfinished line. Watch Solution in the promotion problem, Retry with Rf8 Qc4 g8=Q. As Black solve Qe1+ Rxe1 Rxe1#. Separately compare Home before and after one nudge followed by Next. Ratings and random positions can differ.
- Courses. Read Italian Game via the i button. Learn and drill Petrov, 1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.d4 d5 6.Bd3 Nc6 7.O-O Be7 8.Re1. [Accessibility tree at drill completion](drill-ax.txt).
- Recovery. For the update series only, first serve [8b66733](https://github.com/strikeadeal/neutrochess/tree/8b66733), build 448a562491, then replace the served directory with the reviewed build at the same origin. The kill and restart pair used a separate persistent test profile on the reviewed build.

## Paired captures

| State | Default | Large |
|---|---|---|
| after-mate | [17 px](393-after-mate.jpg) | [28 px](393-large-after-mate.jpg) |
| after-skip | [17 px](393-after-skip.jpg) | [28 px](393-large-after-skip.jpg) |
| again-right | [17 px](393-again-right.jpg) | [28 px](393-large-again-right.jpg) |
| again-wrong | [17 px](393-again-wrong.jpg) | [28 px](393-large-again-wrong.jpg) |
| answer | [17 px](393-answer.jpg) | [28 px](393-large-answer.jpg) |
| assisted | [17 px](393-assisted.jpg) | [28 px](393-large-assisted.jpg) |
| assists | [17 px](393-assists.jpg) | [28 px](393-large-assists.jpg) |
| before-close | [17 px](393-before-close.jpg) | [28 px](393-large-before-close.jpg) |
| before-skip | [17 px](393-before-skip.jpg) | [28 px](393-large-before-skip.jpg) |
| black | [17 px](393-black.jpg) | [28 px](393-large-black.jpg) |
| clean | [17 px](393-clean.jpg) | [28 px](393-large-clean.jpg) |
| climb | [17 px](393-climb.jpg) | [28 px](393-large-climb.jpg) |
| club | [17 px](393-club.jpg) | [28 px](393-large-club.jpg) |
| computer | [17 px](393-computer.jpg) | [28 px](393-large-computer.jpg) |
| confirm-rung | [17 px](393-confirm-rung.jpg) | [28 px](393-large-confirm-rung.jpg) |
| controls | [17 px](393-controls.jpg) | [28 px](393-large-controls.jpg) |
| courses | [17 px](393-courses.jpg) | [28 px](393-large-courses.jpg) |
| drill | [17 px](393-drill.jpg) | [28 px](393-large-drill.jpg) |
| drilled | [17 px](393-drilled.jpg) | [28 px](393-large-drilled.jpg) |
| exchange | [17 px](393-exchange.jpg) | [28 px](393-large-exchange.jpg) |
| explain | [17 px](393-explain.jpg) | [28 px](393-large-explain.jpg) |
| feedback | [17 px](393-feedback.jpg) | [28 px](393-large-feedback.jpg) |
| femi-end | [17 px](393-femi-end.jpg) | [28 px](393-large-femi-end.jpg) |
| femi | [17 px](393-femi.jpg) | [28 px](393-large-femi.jpg) |
| hint-first | [17 px](393-hint-first.jpg) | [28 px](393-large-hint-first.jpg) |
| history | [17 px](393-history.jpg) | [28 px](393-large-history.jpg) |
| home-eval | [17 px](393-home-eval.jpg) | [28 px](393-large-home-eval.jpg) |
| idea | [17 px](393-idea.jpg) | [28 px](393-large-idea.jpg) |
| import | [17 px](393-import.jpg) | [28 px](393-large-import.jpg) |
| improved | [17 px](393-improved.jpg) | [28 px](393-large-improved.jpg) |
| info | [17 px](393-info.jpg) | [28 px](393-large-info.jpg) |
| italian | [17 px](393-italian.jpg) | [28 px](393-large-italian.jpg) |
| kill | [17 px](393-kill.jpg) | [28 px](393-large-kill.jpg) |
| knight | [17 px](393-knight.jpg) | [28 px](393-large-knight.jpg) |
| launch | [17 px](393-launch.jpg) | [28 px](393-large-launch.jpg) |
| learn-end | [17 px](393-learn-end.jpg) | [28 px](393-large-learn-end.jpg) |
| learn | [17 px](393-learn.jpg) | [28 px](393-large-learn.jpg) |
| learnt-home | [17 px](393-learnt-home.jpg) | [28 px](393-large-learnt-home.jpg) |
| loss-report | [17 px](393-loss-report.jpg) | [28 px](393-large-loss-report.jpg) |
| loss-review | [17 px](393-loss-review.jpg) | [28 px](393-large-loss-review.jpg) |
| loss | [17 px](393-loss.jpg) | [28 px](393-large-loss.jpg) |
| mate | [17 px](393-mate.jpg) | [28 px](393-large-mate.jpg) |
| meet | [17 px](393-meet.jpg) | [28 px](393-large-meet.jpg) |
| mistake | [17 px](393-mistake.jpg) | [28 px](393-large-mistake.jpg) |
| neutro-play | [17 px](393-neutro-play.jpg) | [28 px](393-large-neutro-play.jpg) |
| neutro | [17 px](393-neutro.jpg) | [28 px](393-large-neutro.jpg) |
| offline-play | [17 px](393-offline-play.jpg) | [28 px](393-large-offline-play.jpg) |
| options | [17 px](393-options.jpg) | [28 px](393-large-options.jpg) |
| origin-down | [17 px](393-origin-down.jpg) | [28 px](393-large-origin-down.jpg) |
| pair-ready | [17 px](393-pair-ready.jpg) | [28 px](393-large-pair-ready.jpg) |
| pair-report | [17 px](393-pair-report.jpg) | [28 px](393-large-pair-report.jpg) |
| pair | [17 px](393-pair.jpg) | [28 px](393-large-pair.jpg) |
| picker-back | [17 px](393-picker-back.jpg) | [28 px](393-large-picker-back.jpg) |
| picker-result | [17 px](393-picker-result.jpg) | [28 px](393-large-picker-result.jpg) |
| piece | [17 px](393-piece.jpg) | [28 px](393-large-piece.jpg) |
| pip-end | [17 px](393-pip-end.jpg) | [28 px](393-large-pip-end.jpg) |
| pip-review | [17 px](393-pip-review.jpg) | [28 px](393-large-pip-review.jpg) |
| played-records | [17 px](393-played-records.jpg) | [28 px](393-large-played-records.jpg) |
| problem | [17 px](393-problem.jpg) | [28 px](393-large-problem.jpg) |
| promoted | [17 px](393-promoted.jpg) | [28 px](393-large-promoted.jpg) |
| promotion-picked | [17 px](393-promotion-picked.jpg) | [28 px](393-large-promotion-picked.jpg) |
| promotion-review | [17 px](393-promotion-review.jpg) | [28 px](393-large-promotion-review.jpg) |
| promotion | [17 px](393-promotion.jpg) | [28 px](393-large-promotion.jpg) |
| puzzles | [17 px](393-puzzles.jpg) | [28 px](393-large-puzzles.jpg) |
| ready | [17 px](393-ready.jpg) | [28 px](393-large-ready.jpg) |
| records | [17 px](393-records.jpg) | [28 px](393-large-records.jpg) |
| reopen | [17 px](393-reopen.jpg) | [28 px](393-large-reopen.jpg) |
| report | [17 px](393-report.jpg) | [28 px](393-large-report.jpg) |
| restart | [17 px](393-restart.jpg) | [28 px](393-large-restart.jpg) |
| retry | [17 px](393-retry.jpg) | [28 px](393-large-retry.jpg) |
| return | [17 px](393-return.jpg) | [28 px](393-large-return.jpg) |
| rook | [17 px](393-rook.jpg) | [28 px](393-large-rook.jpg) |
| rosa | [17 px](393-rosa.jpg) | [28 px](393-large-rosa.jpg) |
| rules | [17 px](393-rules.jpg) | [28 px](393-large-rules.jpg) |
| sage | [17 px](393-sage.jpg) | [28 px](393-large-sage.jpg) |
| second | [17 px](393-second.jpg) | [28 px](393-large-second.jpg) |
| settings | [17 px](393-settings.jpg) | [28 px](393-large-settings.jpg) |
| skip-hint | [17 px](393-skip-hint.jpg) | [28 px](393-large-skip-hint.jpg) |
| skip-next | [17 px](393-skip-next.jpg) | [28 px](393-large-skip-next.jpg) |
| skip-start | [17 px](393-skip-start.jpg) | [28 px](393-large-skip-start.jpg) |
| skipped | [17 px](393-skipped.jpg) | [28 px](393-large-skipped.jpg) |
| slate | [17 px](393-slate.jpg) | [28 px](393-large-slate.jpg) |
| solution | [17 px](393-solution.jpg) | [28 px](393-large-solution.jpg) |
| story-intro | [17 px](393-story-intro.jpg) | [28 px](393-large-story-intro.jpg) |
| story | [17 px](393-story.jpg) | [28 px](393-large-story.jpg) |
| targets | [17 px](393-targets.jpg) | [28 px](393-large-targets.jpg) |
| threat | [17 px](393-threat.jpg) | [28 px](393-large-threat.jpg) |
| try-loss | [17 px](393-try-loss.jpg) | [28 px](393-large-try-loss.jpg) |
| unrated | [17 px](393-unrated.jpg) | [28 px](393-large-unrated.jpg) |
| update | [17 px](393-update.jpg) | [28 px](393-large-update.jpg) |
| updated | [17 px](393-updated.jpg) | [28 px](393-large-updated.jpg) |
| walnut | [17 px](393-walnut.jpg) | [28 px](393-large-walnut.jpg) |
| wrong | [17 px](393-wrong.jpg) | [28 px](393-large-wrong.jpg) |
