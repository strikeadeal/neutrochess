# NeutroChess on iPhone 14 Pro · 16 December 2026

[Reviewed build f9a3ff1](https://github.com/strikeadeal/neutrochess/tree/f9a3ff1) · [13 December review](https://github.com/strikeadeal/neutrochess/blob/f9a3ff1/REVIEW.md) · [Paired captures and clips](review/2026-12-16-review/)

**Spend the next release on the board, the people at it and the consequences of a tap.** Selecting a piece can wash out the very coordinates needed to move it. Femi gets a richer introduction than the entire match. And a puzzle button labelled Next can silently cost a provisional player 154 rating points. Keep Open tables. The biggest gains start after leaving it.

## First look and device comparison

Notes before capture, from the supplied installed screens. **IMG_8309** makes four returns equal and easy to find, but the eye has to switch between action, pairing and notation. The little diagrams sit like stickers on the paintings. In **IMG_8310** Femi has a voice and the three switches feel squeezed. **IMG_8311** gives a single switch room to explain itself. **IMG_8312** has two states on one rung. **IMG_8313** has a terrific rating numeral but a second name for the daily. **IMG_8314** makes due counts easy to compare. **IMG_8315** is the surprise. Excellent board scale, a lot of unclaimed charcoal and very little Femi. **IMG_8316** belongs with that board. The disabled report reads correctly.

These eight inline images decide colour, type, wrapping and insets. Their original files were unavailable to copy into the evidence folder. The WebKit shots below use substitute fonts. For example, compare Dr. Ofori's two lines on IMG_8310 with one in [Computer](review/2026-12-16-review/393-computer.jpg). A Linux wrap or a simulated inset cannot overrule the installed screen.

## Principles and benchmarks

Set before play. Each finding names the test it fails.

- **Position.** Can a player still read the square, piece and possible move when several marks coincide?
- **Place.** Can a player tell which activity and opponent followed them through a transition?
- **Consent.** Does the tap say what will count, change or be lost?
- **Practice.** Does feedback explain the next decision in this position?
- **Access.** Does the same information survive larger type, speech, silence and interruption?
- **Character.** Do people and earned milestones get more attention than decoration?

Publisher imagery inspected for this review, without playing the reference apps. In [Lichess Mobile’s Boards view](https://lichess.org/mobile), names and clocks sit against each position. That makes a dense set of similar boards easier to identify than five diagrams relying on differently structured titles. Put ownership in the same place every time. In the [Chess.com iPhone gallery](https://apps.apple.com/us/app/chess-play-learn-online/id329218549), Review connects the rook on b5 with Rxb5+ through the same judgement mark. Lessons locates Next on the path. Attach the lesson to the move the player can change. Neither comparison establishes speed or touch quality. Borrow no assets.

## Ranked findings

Impact on play comes first, including frequency and cost of a mistake. Effort and regression risk break ties. **Impact / effort / risk** are estimates. Low effort means a local wording or paint change, medium spans several states, high changes an interaction across modes. Phone references are observations. Named shots link to WebKit evidence, with [both sizes](review/2026-12-16-review/) for every stem. Causes cite source. The design judgements and suggested wording are proposals.

### 1. Keep squares readable through selection and capture

**High / medium / medium · Position · old 1 retained.** In IMG_8315 the g is tight against the black rook. Compare [a1 selected](review/2026-12-16-review/393-rook.jpg) with [a knight on b1](review/2026-12-16-review/393-sage.jpg), [Walnut](review/2026-12-16-review/393-walnut.jpg) and [Slate](review/2026-12-16-review/393-slate.jpg). The white a gets lost in yellow. Both knight destinations fall on dark squares. On [Qh5](review/2026-12-16-review/393-targets.jpg) compare the empty dots with the corners around the pawn on f7. The more important target is harder to pick out. This affects the first move as well as fast tactical play.

Estimated contrast from [theme colours](src/styles.css#L42-L74) and [overlays](src/styles.css#L371-L380), rounded sRGB channel blends then WCAG relative luminance. Same paint as the old review. No antialiasing or display measurement.

| White label on dark | Plain | Last move | Selected | Legal dot against plain dark |
|---|---:|---:|---:|---:|
| Sage | 5.13 | 2.92 | 2.30 | 1.74 |
| Walnut | 4.76 | 2.76 | 2.21 | 1.77 |
| Slate | 4.92 | 2.87 | 2.29 | 1.77 |

Choose coordinate ink for the painted state, with a small solid backing where colours vary. Give dots and occupied targets distinct high-contrast edges. Keep the full hit area, familiar silhouettes and all three palettes.

### 2. Carry the club into the match

**High / medium / medium · Place · leads 1 and 5 confirmed in part.** From IMG_8310 to IMG_8315 the coral, navy and italic description disappear together. At phone scale the portrait starts around 127 pt down, about 68 pt below the top inset. The turn row ends near 681 pt and the action rule starts around 756. “You” gets a small hollow disc. The result feels like a second application. IMG_8316 continues the charcoal, as do [Settings](review/2026-12-16-review/393-settings.jpg), [Records](review/2026-12-16-review/393-played-records.jpg) and even the [Italian Game detail](review/2026-12-16-review/393-italian.jpg) one tap from [blue Courses](review/2026-12-16-review/393-courses.jpg).

There is real design work here. Compare [quiet play](review/2026-12-16-review/393-restart.jpg), [feedback and evaluation](review/2026-12-16-review/393-neutro-play.jpg), [Story](review/2026-12-16-review/393-club.jpg) and [the lesson](review/2026-12-16-review/393-explain.jpg). The [centred stage](src/styles.css#L112-L136) makes room for a changing conversation and keeps the position steady. The [navy tokens](src/styles.css#L499-L526) stop at Home. Filling both gaps with scenery would damage the strongest screen.

Use a shared dark surround for play, secondary pages and sheets. Keep warm pieces and brass for chess actions. Carry one small mode mark with a text equivalent into a proper player row. Align name, colour, rating or rung and captures around a common baseline. Give “Your move” a clear active seat, including after a flip. Bring the players visually closer to their edges of the board with quiet rules or tonal bands. Let spare space frame that group. Reserve room for feedback before the first move.

### 3. Tell players when a puzzle counts against them

**High / medium / medium · Consent.** On a fresh profile, [one nudge](review/2026-12-16-review/393-hint-first.jpg), [Home at 1,200](review/2026-12-16-review/393-before-skip.jpg), Resume, Next, [another board](review/2026-12-16-review/393-skipped.jpg), [Home at 1,046](review/2026-12-16-review/393-after-skip.jpg). No wrong move. The [rules](review/2026-12-16-review/393-rules.jpg) say the first hint costs half. They omit the loss on leaving an attempted puzzle. In another run [a4](review/2026-12-16-review/393-wrong.jpg) was retracted, then [idea](review/2026-12-16-review/393-idea.jpg), [piece](review/2026-12-16-review/393-piece.jpg), [move](review/2026-12-16-review/393-answer.jpg), Rxh6+ gxh6 Qg8# gave [Solved −167](review/2026-12-16-review/393-assisted.jpg). A [clean mate](review/2026-12-16-review/393-clean.jpg) gave +48. A [retry](review/2026-12-16-review/393-unrated.jpg) simply says Solved. A good finish and a lost first attempt can both be true. The interface makes the player reconcile them.

[Next](src/app.js#L932-L942) records zero after help or progress on an unfinished, unfailed attempt. [The first error](src/app.js#L1028-L1044) can already have settled the score. [The status](src/app.js#L1108-L1125) pairs completion with the delta. Warn only where a tap would newly cost the attempt. Show “Skip and count as missed?” with Keep playing first. Explain “First try missed · −167” beside the finish, “Solved with help” where appropriate and “Practice · unrated” on repeats. Keep Glicko, daily completion, unlimited hints and quick unstarted skips.

### 4. Keep promotion on the position being played

**High when reached / low / medium · Consent.** [Femi at move 35](review/2026-12-16-review/393-promotion.jpg) → tap 2…Qxd5 → [the same picker over move 2](review/2026-12-16-review/393-promotion-review.jpg) → choose queen → [a win over the old position](review/2026-12-16-review/393-promotion-picked.jpg). [See the board](review/2026-12-16-review/393-after-mate.jpg) still shows move 2. The move was legal on the live board. The displayed board cannot explain the result. Reproduced with the visible Previous arrow in [five moves](review/2026-12-16-review/promotion.mp4) in Two players, [before](review/2026-12-16-review/393-picker-back.jpg) and [after](review/2026-12-16-review/393-picker-result.jpg). Lower frequency keeps this below the daily issues.

[setView](src/app.js#L2286-L2297) changes the displayed ply while [the picker](src/app.js#L2086-L2118) keeps live candidates. Make the choice exclusive. Suspend notation, stepping and conflicting actions until selection or cancellation, restore focus and verify game and ply before committing. Test tap, drag, keyboard, VoiceOver, both colours, underpromotion and a background return. Keep the existing protection against the opening press also choosing a queen.

### 5. Let teaching text grow and speak complete moves

**Medium–high / medium / medium · Access · old 12 retained.** Compare [large result](review/2026-12-16-review/393-large-pip-end.jpg) and its tiny See the board with [large Import](review/2026-12-16-review/393-large-import.jpg), [large lesson](review/2026-12-16-review/393-large-explain.jpg) and [large overview](review/2026-12-16-review/393-large-info.jpg). The person needing larger type loses it precisely when reading a move. The [12 px link](src/styles.css#L297), [16 px input](src/styles.css#L779-L783) and [14 px lesson note](src/styles.css#L419) have different constraints. Grow flexible controls first, with wrapping and a clear scroll end. For long lessons offer the full explanation in a reachable reading view without moving the board.

[The clean drill](review/2026-12-16-review/393-drilled.jpg) prints “Against 2…Nf6”. The [accessibility snapshot](review/2026-12-16-review/drill-ax.txt) ends with “Against 2knight to f6”. [sayNote](src/app.js#L1173) consumes the ellipsis but leaves the number. Expand the whole token to “On move two, Black plays knight to f6”. Cover captures, castles and unnumbered moves. This is a defect in the supplied text. Actual pronunciation needs VoiceOver.

### 6. Make the computer shortcut describe the game it starts

**Medium / low / low · Consent · lead 6 partly confirmed.** IMG_8310 wraps Move feedback while IMG_8311 and IMG_8316 use rows. [Large controls](review/2026-12-16-review/393-large-controls.jpg) already restore descriptions. The [compact layout](src/styles.css#L713-L720) earns its place because Import is fully visible on the phone after the earlier fix. Keep it. Use parallel short labels such as Feedback, Evaluation and Takebacks, with the full accessible names and switch tracks aligned. Check the installed wraps again.

The Play button does include evaluation **when on**. Compare [Neutro setup](review/2026-12-16-review/393-neutro.jpg) with [Home immediately after that game](review/2026-12-16-review/393-home-eval.jpg). Home names feedback and takebacks but drops active evaluation. [quickSetup and setupSub](src/app.js#L2436-L2439) differ. Build both from the same choices, including active evaluation in the visible shortcut. Omit defaults consistently. Verify all eight combinations and Random with the longest name. Keep replacement confirmation.

### 7. Make a saved table recognisable before reading the fine print

**Medium / medium / low · Place · leads 2 and 4.** On IMG_8309 “Continue vs Femi”, “You v Dr. Ofori”, “Resume puzzle” and “Against …d5 and …e6” start with four different kinds of information. “Daily puzzle · Find the win” becomes “Puzzle of the day · A new one every day” on IMG_8313. [First launch](review/2026-12-16-review/393-launch.jpg) has two Pips. [Returning](review/2026-12-16-review/393-return.jpg) has two gold boards and two Femis. Wording drift confirmed. At about 46 pt across, each small board gives a square under 6 pt. The hard miniature edge against detailed masonry makes an important return cue look applied afterwards.

Keep the player's [equal tables](review/home-directions/COMPARISON.md). Use “Continue vs Femi” and “Continue vs Dr. Ofori” with Story and rung immediately below. Use “Resume puzzle”, “Start drill” for an untouched drill, and “Daily puzzle” with the actual goal on both routes. Keep player pairings for results. Give diagrams a consistent quiet ground and inset, using the existing crop to keep detail away from their edges. Check long titles and the single column. Preserve title-first spoken names and one-tap returns.

Two styles confirmed, wholesale redraw overruled. The four local [knight](src/table-game.webp), [castle](src/table-story.webp), [ruins](src/table-puzzle.webp) and [library](src/table-course.webp) compositions put much of the detail to the right. Flat portraits remain easier to recognise across sizes. The [comparison](review/home-directions/COMPARISON.md#what-changes) calls the scenes original generated illustrations. Specific generator and process not recorded.

### 8. Turn a corrected move into a lesson

**Medium / medium / medium · Practice.** [Report](review/2026-12-16-review/393-loss-report.jpg) → [2.g4](review/2026-12-16-review/393-loss-review.jpg) → [Try again](review/2026-12-16-review/393-try-loss.jpg) → [same error](review/2026-12-16-review/393-again-wrong.jpg) → [f4](review/2026-12-16-review/393-again-right.jpg). “f4: that's it” gives closure but no reason. In [Two players](review/2026-12-16-review/393-mistake.jpg), the card names mate in one and suggests g6. [Success](review/2026-12-16-review/393-improved.jpg) jumps back to a strip still carrying Nf6?? while the board shows g6. It takes work to separate the game from the exercise.

Label the temporary board “Practice · 3…g6” and give a clear return to the actual move. When the existing record proves a mate in one, let the player inspect the punishment, here Qxf7#, and compare the corrected position. Reuse the actual continuation only if it demonstrates the threat. Never invent a tactical explanation from a score. Preserve instant retries, immutable history and the existing [report](review/2026-12-16-review/393-pair-report.jpg).

### 9. Spend the Story introduction on the rival

**Medium / medium / low · Character · old 14 retained in part.** IMG_8310 has ten green checks crowding faces. IMG_8312 repeats the portraits and labels Dr. Ofori “In progress” and “Next”. The [first rung](review/2026-12-16-review/393-story.jpg) already states club rules. From Play Pip there were five Continue taps through the [introduction](review/2026-12-16-review/393-story-intro.jpg) and [Pip](review/2026-12-16-review/393-meet.jpg), then [Play as White](review/2026-12-16-review/393-confirm-rung.jpg). The best writing comes [after the win](review/2026-12-16-review/393-promoted.jpg), when Pip sends a greeting and [Rosa answers](review/2026-12-16-review/393-rosa.jpg).

Keep the map and individual plates. Reduce the tick surround while preserving a solid symbol. Use one “In progress” marker on a live rung. Put the room and rival together and show the rules once at commitment. Preserve Skip, the ladder, chapter order and existing completion flags. Defer the old finale illustration. Only rung one was earned here, so the value of a new boss asset remains untested.

### 10. Give the trip Home one moving edge

**Medium / medium / medium · Access · old 13 retained.** Step through [normal motion](review/2026-12-16-review/normal.mp4) around 14–15 seconds. The falling Options sheet exposes the position as the incoming Home masthead crosses it. Compare [reduced motion](review/2026-12-16-review/reduced.mp4). [openHome](src/app.js#L2337-L2352) closes the sheet and opens Home together. Both use vertical transforms. On this route alone let the sheet fade behind the incoming screen, dropping pointer handling immediately. Keep focus transfer and interrupted taps. Confirm the distraction on hardware before adjusting timing.

The clip also catches a blank Opponent stage before first Home. [Boot](src/app.js#L3496-L3527) builds the board before resolving the route. Treat this as a phone check. Capture startup on the device before adding any launch treatment.

### 11. Protect the next course at large text

**Medium at large type / low / low · Practice · lead 3 overruled as a blanket objection.** IMG_8311 and IMG_8313 have room below the controls. IMG_8312 and IMG_8314 put progress inside the header. The old [navigation rejection](DECISIONS.md#home-and-the-five-ways-to-play) concerned finding peers. After #79 they remain in six visible tabs. Computer already uses a shorter header.

The actual cost shows in [large Courses](review/2026-12-16-review/393-large-courses.jpg). The first opening's Up next just clears the pinned action while its title disappears. The button says Giuoco Piano and the course name sits in smaller text. Compare [default](review/2026-12-16-review/393-courses.jpg) and the partially visible next defence in IMG_8314. Compact the Courses header when text grows, keep the due total and make the pinned action name the course prominently even when its row scrolls out of sight. Preserve the due column and the distinction between study and review.

## Quick wins

- Give an unfinished Story rung one state. Use Daily puzzle in both places.
- Include active evaluation on Home and explain attempted skips in the puzzle rules.
- Fix numbered moves in spoken course notes. Check the exact final Petrov sentence.
- Make promotion exclusive before adding more review controls.

## What to protect

- Keep the full-width board, stable notation, immediate touch response, [turn towards the next player](review/2026-12-16-review/393-pair-ready.jpg), [disabled reasons](review/2026-12-16-review/393-update.jpg) and the six labelled tabs. Keep the player's chosen grid, separate replacement check, single-column reflow and one tap back to a save.
- Keep the specific voices. Compare [Femi after mate](review/2026-12-16-review/393-femi-end.jpg) with [Neutro](review/2026-12-16-review/393-loss.jpg) and Rosa. Preserve the Italian [overview](review/2026-12-16-review/393-info.jpg), explanation before Learn, silence before a [drill](review/2026-12-16-review/393-drill.jpg), and the ability to [reopen a result](review/2026-12-16-review/393-history.jpg) without disturbing play.
- Sound judgement is limited to [the cue design](src/sound.js#L1-L22). A castle gets two knocks 90 ms apart. Promotion adds a lighter tap at 120 ms. A check takes precedence over capture, so Qxf7# in the clip uses the check cue followed by the end notification. Reusing one notification for start and every outcome gives little emotional distinction, but the verdict and character line already carry that information. Keep the local sounds, gesture unlock, mute and visible equivalents. Clips are silent. Speaker balance, actual synchronisation, haptics and the silent switch were not tested.
- Keep the delayed engine and service worker, durable moves and automatic return. [After 1.d4 d5](review/2026-12-16-review/393-kill.jpg) a forced stop of the disposable WebKit MiniBrowser and [restart](review/2026-12-16-review/393-restart.jpg) restored the position. In a separate profile [1.e4 Nf6](review/2026-12-16-review/393-before-close.jpg) survived [page closure](review/2026-12-16-review/393-reopen.jpg). [Offline play](review/2026-12-16-review/393-offline-play.jpg) reached 2.d4 c5. Switching the local server from #80 to #81 and reloading to discover the worker produced [Update ready](review/2026-12-16-review/393-update.jpg). Tapping it [restored the same turn](review/2026-12-16-review/393-updated.jpg). With the server stopped, [a new page still opened it](review/2026-12-16-review/393-origin-down.jpg). Playwright offline navigation separately returned a WebKit internal error on reopen and reload. The stopped-origin result is stronger evidence for cache use, with no claim about iOS eviction.

## What to leave out

No online account, opponent marketplace or cloud coach for one offline phone. They add sync, failure states and maintenance to an already rich local loop. No full portrait repaint, downloaded font, parallax, animated scenery or new board skin pack. Those spend storage or frame time while the weakest signal is a tiny dot. No carousel, seventh tab, extra start button or modal on every puzzle change. They cost direct access to solve problems confined to a few states.

## On the installed iPhone 14 Pro

- [ ] Launch from the icon, then again in Airplane Mode after a complete install. Film the first paint and first tap. Check for Opponent flashing before Home and for a short bottom edge.
- [ ] Match IMG_8315 as Black, flip and inspect edge files under both rooks. Select a knight and an occupied capture on each theme in daylight. Compare feedback, captures and all five controls with the quiet four-action layout.
- [ ] Use the largest preferred Dynamic Type size. Reach Import, the last course and Close. Read the full Petrov note and return from See the board. Compare Femi, Dr. Ofori and all three switch labels at ordinary size too.
- [ ] With VoiceOver, move by squares, open promotion and try stepping away. Read the move number and colour after drilling. Check the hint price, result, table order and focus after returning Home.
- [ ] Record Options → Home and a rapid tap on a table, then interrupt a two-player turn. Repeat with Reduce Motion. Listen to a capture, castle, mate and a wrong puzzle after an interruption. Try Silent and Sound off.
- [ ] Force-close after a move and while the engine thinks. Resume offline. Accept a waiting update during play, then verify colour, turn, history and no duplicate reply. Compare the rating before and after leaving a hinted puzzle.

## Build briefs

### 1 · Square contrast

Follow [AGENTS.md](AGENTS.md) for a single rank fix. Read DECISIONS on board input, accessibility and installed performance. Reproduce [a1](review/2026-12-16-review/393-rook.jpg), [b1](review/2026-12-16-review/393-sage.jpg) and [Qh5](review/2026-12-16-review/393-targets.jpg) on main at 393×852, 59/34 insets, default and 28 px. Select a1 as White before moving. For Qh5 play 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 and reselect the queen. Check both orientations and Sage, Walnut and Slate.

Change square paint and coordinate placement in src/styles.css, with renderBoard state hooks only if necessary. Aim for at least 4.5 to 1 for small text and 3 to 1 for essential target boundaries against adjacent paint. Test selection over last move, check, legal capture, hints, Plan and focus. Preserve square geometry, named buttons, target visibility settings and transform-only piece motion. No filters, per-tap measurements, new assets or save changes. Add a failing regression on main, paired proof and calculated ratios. Run the required suites, two-CPU WebKit comparison and docs checks. Leave daylight and touch checks for the phone.

### 2 · Match and sheet continuity

Follow [AGENTS.md](AGENTS.md) for a single rank fix. Read DECISIONS on #78–80, Portrait polish, accessibility and the installed iPhone. Start from IMG_8310, IMG_8315, IMG_8316, [quiet play](review/2026-12-16-review/393-restart.jpg), [full aids](review/2026-12-16-review/393-neutro-play.jpg) and [Course detail](review/2026-12-16-review/393-italian.jpg). Use the existing dark Home family for the surround and sheets, one small mode accent beside a named seat, clear active turn, aligned rating and capture rows, and brass for game commands. Keep original portraits and the current board themes. Carry the same treatment through Options, Records, Settings and course detail.

At 393×852 with 59/34 insets and both text sizes compare White, Black, flipped, long names, empty and full captures, evaluation, feedback, Story rules, review, puzzles and lessons. Assert a stable full board within each game as talk and marks change. Preserve seats, action order, 44 pt controls, screen-reader names, reduced motion and root height. No network, save changes, idle animation, forced layout or moving filters. Add a failing visual or layout regression first. Supply paired shots, motion, required suites, docs and two-CPU WebKit timings against main. Verify the installed inset and first tap separately.

### 3 · Puzzle scoring at the point of choice

Follow [AGENTS.md](AGENTS.md) for a single rank fix. Read DECISIONS on Puzzles, saves, accessibility and installed performance. On a fresh profile start a puzzle, take one nudge, visit Home, resume and tap Next. Compare [before](review/2026-12-16-review/393-before-skip.jpg) and [after](review/2026-12-16-review/393-after-skip.jpg). Also play a wrong move then complete the line. Add failing tests for the hidden loss and ambiguous finish.

In src/app.js use existing attempt, help, completion and delta data. Before a replacement would newly score a miss, offer Keep playing and Skip and count as missed. Cover daily replacement too. Cancel must preserve focus, board and score. Commit once only after a replacement is available. Keep untouched skips, already scored attempts and retries fast. Explain the first attempt separately from eventual completion, including in the live announcement. Update rules. Test clean, nudge, piece, wrong then right, solution, repeat, daily streak, rapid taps, offline failure and relaunch. Preserve Glicko, stored formats and the board footprint. No additional engine work. Provide paired 393×852 shots with 59/34 insets at both sizes, docs, required suites and two-CPU WebKit comparison. Check VoiceOver on the phone.

## Implementation status

| Rank | Status | PR | Change and save impact |
|---|---|---|---|
| 1 | Fixed | [#83](https://github.com/strikeadeal/neutrochess/pull/83) | Dark ink on amber and two-tone legal targets across all three boards. No saved data changes. |
| 2 | Fixed | [#84](https://github.com/strikeadeal/neutrochess/pull/84) | Shared navy surround, mode labels, seat colours and active turn through flips. No saved data changes. |
| 3 | Fixed | [#85](https://github.com/strikeadeal/neutrochess/pull/85) | Confirm a new puzzle miss before switching and explain first-try credit separately from the finish. No saved data changes. |
| 4 | Fixed | [#86](https://github.com/strikeadeal/neutrochess/pull/86) | Keep promotion on its original position, pause conflicting controls and restore focus after a choice or cancellation. No saved data changes. |
| 5 | Fixed | [#87](https://github.com/strikeadeal/neutrochess/pull/87) | Read opening notes at the sheet’s text size, speak complete moves and scale Import and See the board. No saved data changes. |
