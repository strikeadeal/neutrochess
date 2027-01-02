# Verification still open

Target: **iPhone 14 Pro installed from Safari** at the Pages subpath (393×852 pt, with the Dynamic Island and home indicator). Linux WebKit and Chromium at phone dimensions check the app and provide comparisons. Installed iOS timing, speech, Dynamic Type, audio and lifecycle still need the phone. [VERIFICATION-HISTORY.md](VERIFICATION-HISTORY.md) has the original run logs, measurements and release-specific recipes.

## Backup and restore, 2 January 2027 (29 December review rank 5, [#125](https://github.com/strikeadeal/neutrochess/pull/125))

**Browser checks.** On main 76abb19, Settings has no way to save or bring back the app's data ([before](review/2026-12-29-competitors/fixes/5/before/393-01-settings.jpg)). Now it has [both](review/2026-12-29-competitors/fixes/5/after/393-01-settings.jpg), and a chosen file asks first, on a [new phone](review/2026-12-29-competitors/fixes/5/after/393-03-new-phone.jpg) and on [one in use](review/2026-12-29-competitors/fixes/5/after/393-05-phone-in-use.jpg). A [newer file](review/2026-12-29-competitors/fixes/5/after/393-06-newer-file.jpg) says why it's refused. [All captures](review/2026-12-29-competitors/fixes/5/) are Chromium at 393×852, scale 2, default and 28 px text, safe areas 59 and 34, from `tools/opponent-fix-shots.mjs backup`.

`backup.spec.js` shares a file from one browser profile and restores it in an empty one, then compares every save. It covers a phone in use, a board not yet started, the same file twice, four refused files and Cancel with storage unchanged, no room, a closed share sheet and the download. The share sheet in it is a stand-in. `test/backup.test.mjs` covers what wins when both sides have the same game, puzzle, lesson or rung. A new test in `offline.spec.js` holds a waiting update while a file is chosen. An earlier build held updates for all of Settings, and `Finding 6` failed five times in five; the hold was narrowed and that test wasn't changed.

In WebKitGTK 2.52.6 with the server killed, a file given to the picker was read, restored and back on Home with the game to continue. That browser can't share files. Saves restored by this build opened in the release before (76abb19), with the game and board colour right, no errors, and `backedUp` kept after a setting was changed there.

Chromium on two CPUs (`taskset -c 0,1`), median of seven, a proxy and not A16 or ProMotion, for a 1.2 MB backup (1,000 results, 100 whole games of 120 plies, 3,000 puzzles): 11 ms from the tap to the share sheet, 45 ms from the file to the question, and 0.36 s from Restore to Home. Main has nothing to compare.

**Automated checks.** All 270 unit tests pass. The full Chromium suite, three tests at a time, passed 471 of 472. `her panel fits 852x393` failed, and it fails on main 76abb19 too. No threshold, retry or existing expectation was changed. WebKit's suite runs in CI only. Its first run passed 468 and failed one: the downloaded file's name came out with underscores for its spaces. The name now has hyphens, the same in both browsers.

**On the installed iPhone 14 Pro.**

- [ ] Home → Settings → Save a backup → Save to Files → iCloud Drive: one file named "NeutroChess-backup-" and the date, and nothing beside it. The row says when it was saved. This is the first file the app has shared on iOS.
- [ ] Open the share sheet and close it: the date doesn't change.
- [ ] In Safari, open the Pages address, go to Settings → Restore a backup and choose that file. It isn't greyed out. The question lists what it adds; Restore brings back the games, courses, puzzle rating, Story and board colour. Safari's storage is separate, so the installed app isn't touched.
- [ ] In the installed app, restore the same file: "Everything in this backup is already here."
- [ ] Do both with Aeroplane Mode on and the file in On My iPhone.
- [ ] VoiceOver: the rows read their second line, and the question is read when it opens.
- [ ] Largest text: both rows, the question and its buttons can be reached.

Not tested: iOS's share sheet and file picker, and a full iPhone. No room is tested by making one write fail.

## Endings shown before they are played, 1 January 2027 ([#124](https://github.com/strikeadeal/neutrochess/pull/124))

**Browser checks.** Main (21fa7b7) reproduced each lead in the report. Learn opens with no arrow or mark, Read repeats the note, an aimless move says "Still winning", and from `8/8/8/3k4/8/3K4/R7/8 w` Hint says "A check from the side now drives the king back" beside a move that isn't a check ([before](review/endings-shown/before/393-13-rook-hint.jpg), [after](review/endings-shown/after/393-13-rook-hint.jpg)). [Before](review/endings-shown/before/) is main and [after](review/endings-shown/after/) is this branch, both at default and 28 px text in WebKitGTK at 393×852, scale 2, with safe areas 59 and 34. Playwright's WebKit isn't installed here. The app runs in a frame of the phone's size there, because that browser's window can't be so narrow.

`endings.spec.js` opens each of the three mates cold from Courses, steps through the plan and the example to checkmate, finishes Learn with Hint and then the drill. It also covers Back, Replay, a second tap during a reply, the example's move made by hand, a relaunch in the middle, Show me from your own turn and back, the drill's other colour, no miss for looking, the spoken steps, the marks' names and Reduced Motion. At 16 px every board's words fit with the widest font; at 28 px they scroll or open in Read. The board is one size from the first board to your own turn. "Hint’s move and the words beside it agree" and "a move that keeps the win and gets no closer is told so" both fail on main.

**The chess.** `test/endings.test.mjs` plays all seven examples: each move legal, each of yours the method's own and judged to keep the result by the engine (and by brute force in king and pawn), no reply walking into mate when another avoids it, and the last position at the goal. From all 14 starting positions it follows Hint to the goal and checks what the words beside every move claim (a check, a mate, face to face, a knight's move, a fence, a king on the edge…) with the rules alone. It does the same from 560 other positions of the three mates, where the count also has to fall with every move against the longest defence. The draws, stalemates and "what if" remarks in the plans and examples are checked too. Against the engine, Hint now takes, Learn then drill (before in brackets): Two rooks 6, 6 (6, 6); King and queen 8, 10 (7, 7); King and rook 19, 17 (27, 17); King before pawn 12, 12 (25, 20); Save a pawn move 9, 9 (21, 13); Hold the draw 5, 5 (6, 6); Rook and pawn 6, 10 (9, 11).

**Saves.** `endings-shown-old.spec.js` builds 21fa7b7 and gives it an ending closed during the plan and one with "No closer" on it. It plays on from both, and what it saves opens here at the same move. An ending and a learnt record as that release writes them resume unchanged.

**Changed on purpose.** The endings tests now leave the plan with **Your turn** before playing, and expect the new tips. The one that counted on Hint being the engine's move now follows the method's.

**Speed.** In Chromium on two CPUs (`taskset -c 0,1`), over two runs each: opening King and rook from Courses takes 16.9 and 17.0 ms to the next frame at the median against 16.6 and 16.5 on main (12 taps each), and Next in the example 14.6 and 14.7 ms (120 taps each), with 2 of 13,452 frames over 20 ms and the longest 25. Hint's move in King and rook shows after 18 ms at the median against 287 on main, because it no longer waits for the engine (15 each). In Two rooks the look-ahead runs once after each reply: 0.1 ms at the median, about 20 ms at the 99th percentile and 79 at the longest, over 1,427 positions from games with random moves mixed in. A proxy, not A16 or ProMotion, and not WebKit.

**Automated checks.** All 257 unit tests pass. The full Chromium suite, three tests at a time, passed 461 of 462. `her panel fits 852x393` failed, and it fails on main too. No threshold or retry was changed. WebKit's tests run in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Someone who can't mate with king and rook takes the King and rook lesson from the plan, then mates in the drill without Hint. This can't be automated, and it is what the change is for.
- [ ] Courses, Endings, King and rook: it opens on "The goal", 1/19. Step to the checkmate at 19/19. Every move slides, and the sound follows it.
- [ ] Swipe the app away in the middle of the example and open it again: the same step.
- [ ] Your turn, play one move, Show me, then Your turn: the same position, and no miss.
- [ ] An ending in progress from before the update resumes at its move, and the endings already learnt still say so.
- [ ] Open a learnt ending: Show me is there before the first move, gone after it, and back after Hint.
- [ ] VoiceOver: each Next reads the stage, the step, both moves, the reason and what the board marks. Swipe over a marked square: its name says "on the marked line", "crossed" or "ringed".
- [ ] At the largest Dynamic Type, the board is whole, the five buttons don't touch and the words scroll.
- [ ] Reduce Motion: pieces change squares without sliding.
- [ ] Flight mode, after a relaunch: the plan, the example and Hint all work.
- [ ] With Color Filters set to greyscale, the fence, crosses, rings and arrow can still be told apart.

**Not tested.** Whether a beginner learns from it. Timings on the phone. The engine fallback in Rook and pawn from positions a player could reach but the tests didn't; the words say it is an exception when it happens.

## Queen’s Gambit, and which course a shared position opens, 1 January 2027 ([#123](https://github.com/strikeadeal/neutrochess/pull/123))

**Browser checks.** Courses has a ninth opening, last in the list, with four lines as White and five as Black. [Before](review/queens-gambit/before/) is the Scandinavian branch this builds on, [after](review/queens-gambit/after/) is this one, at default and 28 px text, in Playwright Chromium at 393×852, scale 2, with safe areas 59 and 34. Playwright's WebKit isn't installed here. The captures include the report link for one Queen's Gambit Declined played by 1…d5 and by 1…Nf6. Before, both said "3.Nf3: a Queen’s Gambit Declined" and opened the Nimzo-Indian. Now the first says "Declined, 4.Bg5" and opens the Queen's Gambit.

`both-colours.spec.js` learns and drills each of the nine lines as its own colour, then finishes the whole course from its own button, White's lines first. Every note fits its box at 393 and 375 px wide. `course-report.spec.js` opens the shared position as White by both move orders and as Black by both. On the Scandinavian branch the three that now open the Queen's Gambit fail, and so does Finding 4. With this course added but the rule for shared positions taken out, the 1…d5 game as Black still opens the Nimzo-Indian and the unit test fails, so the rule is what fixes it. Over 14,544 move orders grown from the course lines, for either colour and two players, the only links that differ from the branch before now open the Queen's Gambit.

**The lines.** Every move of all nine passes the line check as it stands. Each line's final score is in [DECISIONS → Courses](DECISIONS.md#queens-gambit): the lowest for the learner is 0.51 of a pawn behind. Walking the opponents' opening book, every reply is answered except 2.Bf4 against Black, 8% of it, which the London System course teaches. Of 260 games the computer opponents played through the engine, 140 reached the course (102 as White, 38 as Black). It had prepared 6.2 of White's moves and 5.9 of Black's on average. White's lines are left most often at 7…h6 in the Exchange (12 games).

**Changed on purpose.** Counts are now 11 courses, 9 openings and 83 lines. Finding 4 in `courses.spec.js` expected a game that began 1.d4 d5 2.Nf3 Nf6 3.c4 to open the Nimzo-Indian. It now expects the Queen's Gambit, because that is what its player would call it ([DECISIONS](DECISIONS.md#report-link)). The fingerprints of the older courses are unchanged, so the Nimzo-Indian's lines and everyone's progress stay as they were.

**Speed.** In Chromium on two CPUs, over two runs each, opening Courses takes 34.7 and 35.4 ms to the next frame at the median against 34.4 and 34.9 on the Scandinavian branch (32 taps each). Taps in the course series of `polish-perf.mjs` take 20.1 and 19.8 ms against 19.8 and 19.6. A proxy, not A16 or ProMotion, and not WebKit.

**Automated checks.** All 246 unit tests pass. The full Chromium suite, three tests at a time, passed 449 of 452. `her panel fits 852x393` fails on main c998dc4 too. `post-game analysis never blocks taps` passed twice when run alone. The throttled two-player handover is a known flake: run in turn four times each, it missed its frame limit once on main, once on the Scandinavian branch and once here. No threshold or retry was changed. WebKit runs in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Courses: Queen's Gambit is last, says "9 lines · not started", and scrolls clear of the gold button.
- [ ] Nimzo-Indian Defence still has eight lines, with your progress on each.
- [ ] Learn Exchange, 4.cxd5: the board faces White. Learn Declined, 4.Bg5: it faces Black.
- [ ] Learn and drill a line in flight mode, after a relaunch.
- [ ] As Black, answer 1.d4 with d5 and 2.c4 with e6, play to move 6, resign and open Game report. It opens the Queen's Gambit at a Declined line.
- [ ] As Black, play 1…Nf6, 2…e6 and, if White plays 3.Nf3, 3…d5. The report opens the Nimzo-Indian's "3.Nf3: a Queen’s Gambit Declined".
- [ ] VoiceOver reads the "i" button as "About the Queen’s Gambit", and its three principles as a numbered list.
- [ ] At your largest text size, Read shows every note in full.

**Not tested.** Whether the notes help: no person has learnt from them. How often club players choose each reply, because the Lichess players' database needs a login.

## Scandinavian Defence, 1 January 2027 ([#122](https://github.com/strikeadeal/neutrochess/pull/122))

**Browser checks.** Courses has an eighth opening, last in the list, with three lines as Black and three as White. [Before](review/scandinavian/before/), [after](review/scandinavian/after/), at default and 28 px text, in Playwright Chromium at 393×852, scale 2, with safe areas 59 and 34. Playwright's WebKit isn't installed here. The first captures showed the longest names cut off above the board, so the names were shortened and the captures taken again.

`both-colours.spec.js` learns and drills each of the six lines as its own colour, then finishes the whole course from its own button, Black's lines first, to "Complete: all 6 lines learnt" and the tick in the list. `courses.spec.js` seeds a finished course and a drill in progress: both resume as before, and the new course shows "6 lines · not started". Every note fits its box at 393 and 375 px wide. `course-report.spec.js` opens one Scandinavian position from the game report as each colour. Run against main c998dc4, both report tests, the progress test and two tests in `test/courses.test.mjs` fail.

**The lines.** Every move of all six passes the line check as it stands. Each line's final score is in [DECISIONS → Courses](DECISIONS.md#scandinavian): the lowest for the learner is 0.67 of a pawn behind, where 1.e4 d5 itself costs 0.66. Walking the opponents' opening book, every reply to either colour is answered. Of 260 games the computer opponents played through the engine, 96 reached the course (14 as White, 82 as Black). It had prepared 5.1 of White's moves and 4.5 of Black's on average, and no game reached a line's end.

**Changed on purpose.** Tests that counted courses, openings and lines now expect 10, 8 and 74 (9, 7 and 68 on main). `sicilian.spec.js` is now `course-report.spec.js` and covers both courses. The fingerprints of the older courses are unchanged, so no line that was there has changed.

**Speed.** In Chromium on two CPUs, over two runs each, opening Courses takes 35.0 ms to the next frame at the median against 34.7 and 34.8 on main (32 taps each). Taps in the course series of `polish-perf.mjs` take 19.7 and 19.4 ms against 19.0 and 19.0. A proxy, not A16 or ProMotion, and not WebKit.

**Automated checks.** All 245 unit tests pass. The full Chromium suite, three tests at a time, passed 433 of 437. `her panel fits 852x393` failed, and it fails on main c998dc4 too. Two update tests in `offline.spec.js` and the throttled two-player handover in `responsive.spec.js` failed while other test runs shared the machine and the served build; each passed twice when run again without them. The test that finishes the course was added after that run and passes. No threshold or retry was changed. WebKit runs in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Courses: Scandinavian Defence is last, says "6 lines · not started", and scrolls clear of the gold button.
- [ ] Courses you'd started or finished read as they did before the update.
- [ ] Learn 2…Qxd5, 3…Qa5: the board faces Black and the whole name shows above it.
- [ ] Learn Against 3…Qa5: the board faces White.
- [ ] Learn and drill a line in flight mode, after a relaunch.
- [ ] Play 1.e4 d5 as Black against the computer, resign after move 7, and open Game report. It links to the Scandinavian line you played.
- [ ] VoiceOver reads the "i" button as "About the Scandinavian Defence".
- [ ] At your largest text size, Read shows every note in full.

**Not tested.** Whether the notes help: no person has learnt from them. How often club players choose each reply, because the Lichess players' database needs a login.

## Endings, and Bea when a win stands still, 31 December 2026 (29 December review rank 4, [#121](https://github.com/strikeadeal/neutrochess/pull/121))

**Browser checks.** Main reproduced [the review's capture](review/2026-12-29-competitors/captures/393-22-bea-bare-king.jpg): against a bare king, Bea says "Keep in mind: start each turn by looking for anything of mine you can take", and nothing when ten moves have changed nothing. Here she says how to finish, and "You’re winning, but that’s 10 moves with nothing taken and no pawn moved." Courses has seven endings where main has none. [Before](review/2026-12-29-competitors/fixes/4/before/), [after](review/2026-12-29-competitors/fixes/4/after/), at default and 28 px text, in Playwright Chromium at 393×852, scale 2, with safe areas 59 and 34. Playwright's WebKit isn't installed here.

`endings.spec.js` has 11 tests, which pass in Chromium. The three that a build without endings can start (the course, Bea's method, Bea's warnings) were run on main 16d28bc and fail there. The layout tests use DejaVu Sans, CI's wider font. At the default text size every ending's words fit without scrolling. At 28 px the longer ones scroll, and Read has them whole.

**The lessons are sound.** `test/endings.test.mjs` plays all 14 positions to their goal with Hint's moves against the engine. In 150 king and pawn positions the check on your move agrees with brute force, and in 100 won ones Hint's move keeps the win. Its first run found two faults, both fixed: Hint repeated its way to a draw in the four king and pawn wins, and in Hold the draw the attacker could leave its pawn to be taken.

**Older release.** `endings-old.spec.js` builds main 16d28bc. It plays the normal game beside an ending in progress, leaves the ending and its progress byte for byte, and this release then goes on from the same move. `test/store.test.mjs` checks the same with that release's `store.js`.

**Changed on purpose.** Two tests counted courses and lines (8 courses, 61 lines); there are now 9 and 68. One test used schema 9 as a future one, which is now taken; it uses the next one up.

**Speed.** In Chromium on two CPUs, opening Courses takes 19.9 ms to the next frame at the median against 19.6 on main (32 taps each), and a move against Bea 13.6 against 15.0 (8 each). A move in an ending takes 14.5 ms, and the reply is on the board 0.55 s after the tap, 0.32 s of that a pause on purpose. A proxy, not A16 or ProMotion, and not WebKit.

**Automated checks.** All 244 unit tests pass. The full Chromium suite, three tests at a time, passed 428 of 429. `her panel fits 852x393` failed, and it fails on main 16d28bc too. After that run a tap on an ending in progress was made to resume it instead of starting again; that check failed first, and the affected tests were run again. No threshold or retry was changed. WebKit runs in CI only. Its first two runs passed 425 and failed only this change's offline test. Playwright's offline emulation stops WebKit reloading, and then stops it starting the engine. In WebKitGTK 2.52.6 with the server killed, an ending reopened, Hint answered in 0.5 s and a move was checked and answered in 0.5 s, so the fault isn't in the app. The test now kills a server of its own in both browsers instead of using the emulation.

**On the installed iPhone 14 Pro.**

- [ ] Courses, Endings, King and rook. Learn it to checkmate. The reply follows each move within about a second.
- [ ] King before pawn: play e4 first. It goes back with the reply that draws, and there is time to read why.
- [ ] Drill one. Hint gives the method, then the move, and the line at the end says Missed.
- [ ] Close the app the moment you've moved, then reopen it: the move is checked and answered.
- [ ] Finish an ending in flight mode, after a relaunch.
- [ ] Against Bea, win down to her bare king and shuffle: she speaks up, then counts 20, 10 and 5 moves.
- [ ] VoiceOver reads the task, why a move went back, and the reply.
- [ ] At your largest text size, the board stays whole and Read shows all the words.

**Not tested.** Whether the lessons help: no person has played them. Check 3 in [REVIEW.md](REVIEW.md#checks-for-the-iphone-14-pro) still says how much this rank mattered. How long the search takes on the phone.

## Why a move was wrong, and its line, 29 December 2026 (29 December review rank 2, [#120](https://github.com/strikeadeal/neutrochess/pull/120))

**Browser checks.** Main reproduced [the](review/2026-12-29-competitors/captures/393-06-review-key.jpg) [review's](review/2026-12-29-competitors/captures/393-08-missed-mate.jpg) [captures](review/2026-12-29-competitors/captures/393-09-try-mate-solved.jpg) in the same game: 3.Bc4 is "Blunder. e5 was better.", 14.Bxf6 never shows its mate, and Try again answers 14.Qa3+ with "Qxc7 is no longer possible." Here 3.Bc4 adds "Black’s pawn can take the bishop on c4 for nothing.", Show line plays 14.Qa3+ to 16.Rd8#, and Try again says "That's it: mate in 3." with Show mate. [Before](review/2026-12-29-competitors/fixes/2/before/), [after](review/2026-12-29-competitors/fixes/2/after/), at default and 28 px text, in Playwright Chromium at 393×852, scale 2, with safe areas 59 and 34. Playwright's WebKit isn't installed here.

The 14 tests in `design-review.spec.js` named `29 December rank 2` pass in Chromium. Seven were run before the code and failed for want of the reason, and the five added by the review below failed without their fixes. They cover the reason, its line and the way back, offline and after a relaunch; stepping away; Try again, with Bea too; two players; the same reason the first time and after a relaunch; and the room for it at 393×852, 375×667 and 852×393 with 28 px text. In `test/explain.test.mjs`, every reason in the 300 measured moves is turned into the review's voice: no "I" or "you" is left, and the squares are the same.

**A difference from the brief.** It expected no reason for 13.Rad1. The app gives one, "White could have taken Black’s rook on a8 with Nxa8 for nothing", and 13.Nxa8 is the engine's move. 7.dxc4 is the test's unclear move instead.

**The same reason every time.** For 204 flagged moves from people's games, the search gave the same reason twice in all 204. Using the lines left from the check would have given a different one for 20.

**A review of the PR, 31 December.** CI failed on the first commit in both browsers: at 28 px text "You" was cut at 393 and 375 px wide, 50 px of name in 47 and 29. The fonts here are narrower and hid it, so that test now uses DejaVu Sans, which gives CI's numbers. The keys beside the name are now at most 17 px, closer together. The review also found, each with a test that failed first:

- Play here, with a line on the board, started from another position than the one shown.
- A mate in 3 could be called "a long one" when the second search didn't play it out, and Show line could play moves that had nothing to do with a long mate (`test/explain.test.mjs`).
- A search that timed out was kept as no reason, or a weaker one.
- Finding another mate in Try again offered Show mate, which played the engine's.
- At 375×667 with the evaluation bar and 28 px text, the moves ran 12.5 px under the bottom keys.
- On the last position at 28 px text, Result could leave the screen.

**Also fixed.** At 28 px text the move list could rest with its rows cut in half when only one fitted, and "You" was cut to "Y." beside Show reply. Both are right at 393×852. At 375×667 it's whole beside Show mate too, except in DejaVu Sans, the widest font tried, where it's cut by 12 px.

**Speed.** In Chromium on two CPUs, a tap on a flagged move takes 10.0 ms to the next frame at the median against 8.6 on main, and 15.4 against 10.4 at the 95th percentile (36 taps each). An unflagged move takes 9.3 against 7.9. The reason follows about 0.42 s after the tap. A proxy, not A16 or ProMotion, and not WebKit.

**Automated checks.** All 220 unit tests pass. The full Chromium suite, three tests at a time, passed 415 of 417. `her panel fits 852x393` failed, and it fails 3 of 3 on main ecd5e1a. `an open Home following another tab's Story game` stopped in the test itself: none of its eight set moves was legal after the opponent's replies in that game. It passes 3 of 3 alone, and nothing here touches Story. No test, threshold or retry was loosened. WebKit runs in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Finish a game and open the review. ⚡ to a blunder: a reason appears under the board within about a second, or nothing is added.
- [ ] Tap Show line, then Back to the move. The board returns to the same move and nothing jumps.
- [ ] While a line is on the board, Play here is dimmed. After Back it starts from the move.
- [ ] Step quickly through ten moves. Every tap answers at once.
- [ ] Miss a mate, or find one missed in an older game, then Try again. After the right move, Show mate plays it out.
- [ ] VoiceOver reads the reason after the move and its category, and Show line reads the moves.
- [ ] At your largest text size, a long reason scrolls and the arrows stay in reach.
- [ ] In flight mode, close and reopen the app, and open an older game from Records: reasons still appear.

**Not tested.** Whether the reasons help: that is check 1 in [REVIEW.md](REVIEW.md#checks-for-the-iphone-14-pro). How long the search takes on the phone.

## The same label during play and afterwards, 29 December 2026 (29 December review rank 1, [#119](https://github.com/strikeadeal/neutrochess/pull/119))

**Browser checks.** Main reproduced [the review's captures](review/2026-12-29-competitors/captures/393-16-bea-great-recapture.jpg): 7.bxc3, a plain recapture, is Great move with Move feedback and with Bea, who adds "You found the one that works." Here it is Best move in both, and she adds nothing. A sound queen sacrifice (1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 h6 5.Nxe5) is Great on main and Brilliant here. [Before](review/2026-12-29-competitors/fixes/1/before/), [after](review/2026-12-29-competitors/fixes/1/after/), at default and 28 px text, in Playwright Chromium at 393×852, scale 2, with safe areas 59 and 34. Playwright's WebKit isn't installed here.

Three tests fail on main. Here each passed four times in a row, in Chromium. In `design-review.spec.js`: `a plain recapture isn’t a Great move, and every label is the same when the game is opened again` and `a sacrifice that works is Brilliant as you play it, and a move taken back leaves nothing behind`. In `coach.spec.js`: `she doesn’t praise a plain recapture as the only move that works`.

**Near the cut-off.** After 4…g6 instead of 4…h6 the same sacrifice came out as Best move in one run: the engine's scores before and after it differed by 0.047 of winning chance, and Brilliant allows 0.04. Searching the positions in another order gave Brilliant. That limit is as before.

**Speed.** Working out the facts for one move takes 0.007 ms at the median and 0.02 ms at the 95th percentile, in Node on two CPUs. A proxy, not A16 or ProMotion. The same work was done before, a move later. No search was added.

**Automated checks.** All 218 unit tests pass. The full Chromium suite passed 401 of 403. `her panel fits 852x393` failed, and alone it fails 3 of 3 here and 3 of 3 on main 999bb44. `every handover` missed its frame budget once (33.4 ms against 17.5), and alone it passes 3 of 3 here and on main. No test, threshold or retry was loosened. WebKit runs in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Play a game with Bea. When you simply take back a piece, she says Best move or less, never Great move.
- [ ] Turn on Move feedback, play a game against anyone and note any Great or Brilliant. Close the app, open the game from Records: the same moves carry the same labels.
- [ ] Take a move back and play another. The new move gets its own label.

**Not tested.** How often Great move now comes up in this player's own games. In the review's 570 games, 71% to 85% of the live ones were false.

## What the app still lacks against its competitors, 29 December 2026 ([#118](https://github.com/strikeadeal/neutrochess/pull/118))

A review. Nothing in `src/`, `test/` or `tools/` changed, so no test fails on main. The findings are in [REVIEW.md](REVIEW.md), with the [method](review/2026-12-29-competitors/METHOD.md), the [evidence](review/2026-12-29-competitors/EVIDENCE.md) and [the scripts' output](review/2026-12-29-competitors/RESULTS.txt).

**Browser checks.** Every main flow of build 8626fbd was played at 393×852, scale 2, with simulated safe areas, at default and 28 px text: a computer game, a game with Bea, two players, Story, puzzles, an opening course, Middlegame Principles, review with Try again, import and an offline relaunch. [Captures](review/2026-12-29-competitors/captures/). The browser was WebKitGTK 2.52.6, because Playwright's WebKit isn't installed here. Four bugs were found, with [steps](review/2026-12-29-competitors/EVIDENCE.md#bugs). None is fixed here.

**Automated checks.** All 218 unit tests passed, and the docs history check passed. The browser suites run in the pull request, since no app code changed.

**On the installed iPhone 14 Pro.** The ten checks that could change the ranking are in [REVIEW.md](REVIEW.md#checks-for-the-iphone-14-pro), in order. They pick from the boxes below and don't replace them.

- [ ] Do check 1 first: finish five games, open each review, and count how often you wanted to know why and how often you wanted to try a move.

**Not tested.** Anything on the phone, in Safari or with VoiceOver. No iOS app was run, and no coach that needs an account was played. The opponents' strength wasn't measured again.

## Opponents give up lost games, 27 December 2026 (21 December review rank 5, [#117](https://github.com/strikeadeal/neutrochess/pull/117))

**Measurements.** 7,200 games played to the end on this build, with the rule asked afterwards at every turn: 400 for each opponent against itself, 400 against a network that plays like people. [All figures and commands](review/2026-12-opponents/fixes/5/FIXES.txt), and a table in [DECISIONS](DECISIONS.md#resigns).

| | Lost games resigned | Saved, had it played on against its equal | Target |
|---|---:|---:|---:|
| Priya | 35% (31–40) | 1.3% (0–4) of 231 | 2% or less |
| Tomasz | 39% (35–44) | 0.9% (0–3) of 218 | 2% or less |
| Femi | 25% (20–29) | 0.6% (0–3) of 166 | 2% or less |
| Margit | 41% (36–46) | 0.0% (0–2) of 185 | 2% or less |
| Joon | 49% (44–54) | 0.0% (0–2) of 201 | 2% or less |
| Aiko | 53% (47–58) | 0.0% (0–2) of 193 | 2% or less |
| Ines | 55% (50–60) | 1.0% (0–4) of 201 | 2% or less |
| Dr. Ofori | 57% (51–62) | 0.5% (0–3) of 188 | 2% or less |
| Emil | 50% (45–56) | 0.0% (0–2) of 155 | 2% or less |

- **Holding on.** A median of 3 or 4 moves after falling that far behind. 8 to 18 moves were still to play.
- **Pip, Rosa, Marco, Bea and Neutro** never resign.
- **Time to decide,** on two CPUs in Bun, whose JavaScript engine is WebKit's: a median of 0.9 ms and 3.8 ms at the 95th percentile, longest 7.3 ms, and only on a turn when an opponent may resign. It comes out of the pause before the reply, so nothing waits for it. A proxy, not WebKit in a page, A16 or ProMotion.

**What missed.** Against the networks, which play like people without looking ahead, 14% of the resigned positions (94 of 684) would have been saved, 86 of them by stalemate or repetition. People so far behind saved 25 of 149. Ten stricter rules left the networks between 10% and 14%. A player who often stalemates will be given some wins they might not have finished.

**Browser checks.** Playwright Chromium at 393×852, scale 2, safe areas 59 and 34. Tomasz is a queen, a rook and a bishop down. Main plays on. Here he resigns: [before](review/2026-12-opponents/fixes/5/before/), [the moment and the result card after](review/2026-12-opponents/fixes/5/after/), each at default and 28 px text. The first capture showed "+15" cut in half beside "Tomasz resigned", so your captured pieces now leave that row. The captures are Chromium, not WebKit, which isn't installed here.

`test/e2e/resign.spec.js` plays the whole of it: a resignation in Computer (the status, VoiceOver's words, the card, his losing line, the review, Records, the reopened game after a relaunch, its PGN, a rematch), after Undo, in Story (the ladder moves up), with Home open, your own resignation, and a set position. `test/e2e/resign-old.spec.js` builds the release before and opens a game won by resignation: it shows "You won" on the board, in Records and on the card. Three tests in `test/opponents.test.mjs` cover who, when and how often. Five of the six tests in `resign.spec.js` and the three unit tests fail on main. The sixth, the set position, passes on both and guards that nobody resigns there.

**Automated checks.** Unit tests: 218 pass, three of them new. The full Chromium suite passed 399 of 400 here. The one failure, `her panel fits 852x393`, fails the same way on main on this machine. No test, threshold or retry was loosened. WebKit runs in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Beat Tomasz or Aiko by a queen or more and keep playing. In about half such games they should resign after a few moves. The board stays still for a moment, then the card says who resigned.
- [ ] In other games you should still get to deliver mate. Count over ten wins.
- [ ] After a resignation tap See the board, then Undo. The game goes on, and Records no longer counts the win.
- [ ] Win a Story game by resignation. The ladder moves up as after a mate.
- [ ] With VoiceOver on, the resignation is spoken: "Tomasz resigned. You won."
- [ ] Go Home while an opponent you're beating is thinking. If they resign, Home shows "Last game" and your win.
- [ ] Resign a game yourself. The card says "You resigned against …".

**Not tested.** Whether the timing feels right, and VoiceOver itself. The tests read its live text.

## A habit for each opponent, 27 December 2026 (21 December review rank 7, [#116](https://github.com/strikeadeal/neutrochess/pull/116))

**Measurements.** On this build, with new games, beside main 18b571b (rank 2 merged). [All figures](review/2026-12-opponents/fixes/7/FIXES.txt), [measured by one script](review/2026-12-opponents/fixes/measure.sh).

| Told apart by the board alone | Best clue | Games needed | Target |
|---|---|---:|---:|
| Rosa and Marco | Even trades taken, 88% against 43% | 4 | Under 25 |
| Femi and Margit | Moves at the king above chance, 0.086 against 0.030 | 11 | Under 25 |
| Femi and Tomasz | Even trades taken, 37% against 16% | 13 | Under 25 |
| Aiko and Joon | Moves at the king above chance, 0.072 against 0.030 | 19 | Under 25 |

Each from 80 games an opponent played against itself. The settings were tuned on other games.

| | Out of nowhere: main | Now | Lichess rapid, or score against main | Target |
|---|---:|---:|---:|---:|
| Rosa | 11.6% | 10.8% | 48.0% ±4.4 | 45–55% |
| Marco | 16.3% | 16.1% | 49.4% ±4.9 | 45–55% |
| Tomasz | 7.0% | 7.5% | 1424 (1404–1443) | 1381–1461 |
| Femi | 8.0% | 8.3% | 1579 (1563–1597) | 1547–1627 |
| Margit | 7.3% | 7.2% | 1716 (1698–1734) | 1692–1772 |
| Joon | 5.5% | 5.6% | 1916 (1895–1940) | 1856–1936 |
| Aiko | 4.9% | 4.8% | 2070 (2040–2106) | 2013–2093 |
| Dr. Ofori | 4.5% | 4.5% | 49.3% ±4.2 | 45–55% |

- **Unchanged.** Pip, Priya, Ines, Emil and Neutro play as on main. Priya measures 1245 in new games. Labels are unchanged.
- **Steps** from Priya to Aiko: 72.6%, 68.9%, 67.5%, 77.9% and 71.6%, target 65–82%.
- **Pieces lost** per 40 moves, in people's positions, main and then now: Marco 4.11 and 3.89, Rosa 3.44 and 3.16, Femi 1.29 and 1.33, Aiko 0.71 and 0.75. All eight are level with people of their rating or under, except Marco (people 2.07), who was over before.
- **Mistakes.** Rosa's fall from 21.0% to 19.6%, inside the interval she had before rank 2 (14.8–20.7). Marco's are 22.0% (21.3% on main). The others move by less than a point.
- **Castling.** Rosa in 53% of her games and Marco in 49%, target over 40%.
- **Finishing.** Against themselves, 100 games each: Rosa mates in 76 (main 80), Marco 96, Tomasz 99, Femi 96, Margit 96, Joon 86, Aiko 84, Dr. Ofori 78 (main 81).
- **Drift over both ranks.** Against 2f11dd6, the build before rank 2: Marco 52.9% ±4.8, Dr. Ofori 50.1% ±4.4, Rosa **57.0% ±4.4**, over 55%. Against the simulated 1000-rated player she scores 13.5% ±3.1, where that build scored 16.8% ±3.2, so against people-like play she isn't stronger.
- **Time to choose a move,** without the search: at most 0.01 ms more at the median, on two CPUs in Bun, whose JavaScript engine is WebKit's. A proxy, not WebKit in a page, A16 or ProMotion.

**A tool that was wrong.** `strength.mjs` played an older build's levels with today's `style`. It now loads that commit's `opponents.js` too. The figures above against main and 2f11dd6 use the corrected tool. #113 and #114 didn't change `style`, so theirs stand.

**Browser checks.** Playwright Chromium at 393×852, scale 2, safe areas 59 and 34, 12 replies in each position. Rosa swaps her bishop for a knight every time (main never did). Marco pushes a pawn at your castled king in 5 of 12 (main none). Dr. Ofori, a pawn ahead, swaps rooks every time (main 10 of 12). [Before](review/2026-12-opponents/fixes/7/before/), [after](review/2026-12-opponents/fixes/7/after/), with Marco's and Femi's nameplates, each at default and 28 px text. The captures are Chromium, not WebKit, which isn't installed here.

This test fails on main and passes here: `Rosa swaps, Marco throws pawns at a castled king, and Dr. Ofori swaps when ahead (rank 7)` in `test/engine.test.mjs`.

**Expectations changed on purpose.** `test/story.test.mjs` pins the new settings and habits. `test/e2e/added.spec.js` expects Femi's new introduction and nameplate in Story.

**Automated checks.** Unit tests: 215 pass, one of them new. The full Chromium suite passed 390 of 392 here. One failure was a second place in `added.spec.js` that pinned Femi's old nameplate, since updated and passing. The other, `her panel fits 852x393`, fails the same way on main on this machine. No test, threshold or retry was loosened. WebKit runs in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Play three games each against Rosa and Marco without looking at the name. Rosa should swap a piece whenever she can. Marco's pawns should come at your castled king.
- [ ] Offer Tomasz and then Rosa an even trade of knights. Tomasz should usually leave it, Rosa take it.
- [ ] Go a pawn or two behind against Dr. Ofori. He should start swapping pieces.
- [ ] Femi against Margit: Femi's pieces should turn up around your king, Margit's seldom.
- [ ] In Computer, the new nameplate words fit at your usual text size and read well with VoiceOver.

**Not tested.** Whether a person notices the habits. The figure is an estimate of how many games a careful counter needs.

## A test that needs Stockfish's reply asks an opponent who always searches, 27 December 2026 ([#115](https://github.com/strikeadeal/neutrochess/pull/115))

A test only. Nothing in `src/` changed, so there are no captures and nothing to check on the phone.

`only the replacement position receives a reply when a stale search finishes` in `revisions.spec.js` holds Margit's first Stockfish reply, then expects a second search. A reply from tunnel vision never asks Stockfish. [#114](https://github.com/strikeadeal/neutrochess/pull/114) raised hers from 5% of moves to 13%, so the test failed more often. It stopped the first deploy of #114, on both tries in WebKit.

**Automated checks.** In Chromium, 40 runs each: main 18b571b fails 11 with Margit, the branch fails none with Aiko, who has no tunnel vision. What the test checks is unchanged. No threshold or retry changed. CI runs WebKit.

## Quiet moves with a reason, and castling, 27 December 2026 (21 December review ranks 2 and 10, [#114](https://github.com/strikeadeal/neutrochess/pull/114))

**Measurements.** On this build, with new games, beside main 2f11dd6 in the same positions. [All figures](review/2026-12-opponents/fixes/2/FIXES.txt), [measured by one script](review/2026-12-opponents/fixes/measure.sh).

| | Out of nowhere: main | Now | Target | People | Lichess rapid, or score against main | Target |
|---|---:|---:|---:|---:|---:|---:|
| Pip | 35.3% | 33.0% | Lower | 7.3% | 51.7% ±2.8 | 45–55% |
| Rosa | 20.6% | 11.6% | Under 12% | 7.3% | 52.8% ±4.2 | 45–55% |
| Marco | 18.0% | 16.3% | Lower | 3.5% | 52.1% ±4.8 | 45–55% |
| Priya | 13.6% | 6.8% | Under 7% | 1.9% | 1245 (1216–1271) | 1211–1291 |
| Tomasz | 12.9% | 7.0% | Lower | 2.0% | 1426 (1413–1441) | 1381–1461 |
| Femi | 12.6% | 8.0% | Lower | 2.2% | 1576 (1562–1588) | 1547–1627 |
| Margit | 11.1% | 7.3% | Lower | 2.2% | 1700 (1687–1712) | 1692–1772 |
| Joon | 10.1% | 5.5% | Lower | 1.5% | 1895 (1873–1921) | 1856–1936 |
| Aiko | 8.1% | 4.9% | Under 5% | 1.5% | 2078 (2047–2121) | 2013–2093 |
| Ines | 6.9% | 3.7% | Lower | 1.2% | 51.9% ±4.5 | 45–55% |
| Dr. Ofori | 7.7% | 4.5% | Lower | 1.4% | 45.9% ±4.3 | 45–55% |
| Emil | 6.5% | 4.2% | Lower | 1.4% | 51.6% ±3.1 | 45–55% |

- **Strength.** 400 games a pair, 800 for Tomasz, Femi, Margit and Emil. Margit's last 400 against each network, on their own, give 1689, three points under her range. All 800 give 1700, inside it. Steps from Priya to Aiko: 70.6%, 76.8%, 69.3%, 80.4% and 76.0%, target 65–82%. With every game counted, Rosa, Marco, Pip, Ines, Dr. Ofori and Emil stay in their ranges in [REVIEW.md](REVIEW.md). Labels are unchanged.
- **Finishing won games.** Against themselves, 100 games each, main and then now: Pip mates in 40 and 50, Rosa 82 and 80, Marco 96 and 96, Priya 93 and 95, Tomasz 97 and 98, Femi 94 and 95, Margit 92 and 93, Joon 91 and 86, Aiko 85 and 83, Ines 88 and 79, Dr. Ofori 89 and 81, Emil 75 and 73. From five pawns up, the mate comes in a median of 20.5 moves for Rosa on main and 26.5 now. Pip's is longer too, 37.5 against 19.5, but he finishes 44 games from there instead of 33. The others are within three moves of main or quicker. Joon to Emil now draw 7 to 12 games in 100 by repetition, where main drew 0 to 4 (Ines none, now 11). In 42 of those 46 games the two were within two points of material.
- **Kept from #108.** In the same positions, taking back: Pip 65% (main 64%), Rosa 87% (75%), Marco 93% (82%), Priya 91% (91%), Tomasz 93% (92%), Aiko 90%. Free pieces taken went up from Marco to Joon. Nobody made a lesser promotion except Marco, once in 14.
- **The queen for a pawn or a minor piece (§39):** 25 found in 4,800 games of Tomasz to Joon against the networks, one of them confirmed by the referee. People do it 0.3 to 0.8 times in 100 games ([#113](#even-steps-and-ratings-on-chesscom-rapid-24-december-2026-24-december-review-ranks-1-to-4-113)).
- **Pieces put in front of pawns** fell or stayed level at every level.
- **Reply times.** Quick and close replies are 30% and 29% of Rosa's (main 24% and 19%), 23% and 28% of Priya's (23% and 26%), 24% and 29% of Tomasz's (24% and 26%). The first version never called a tunnel vision move close, which this caught.
- **Time to choose a move,** without the search: at most 0.09 ms more at the median and 0.21 ms more at the 95th percentile, on two CPUs in Bun, whose JavaScript engine is WebKit's ([choose-time.mjs](review/2026-12-opponents/fixes/choose-time.mjs)). A proxy, not WebKit in a page, A16 or ProMotion. The target was 5 ms.

**What missed.** One target: mistakes inside main's intervals. Marco loses 15 points or more of winning chance on 21.3% of his moves (17.5–25.7), against 15.7% (12.1–18.9) on main and 15.1% for people. Rosa's are 21.0% (17.1–24.4) against 17.8% (14.8–20.7) on main, just outside too. Both are the price of moves with a point at the same strength. Rosa also takes a free piece less often than on main, 41% against 50%, and people take 57%. Marco's moves out of nowhere fell least. The step from Marco to Priya grew: she scores 92% against him, 84% on main.

**Twelve games read by hand,** at eight levels. The moves still without a visible reason:

| Game | Moves |
|---|---|
| Rosa v main's Rosa | 18...Kf7, 19...g5 |
| Rosa v a simulated 1000 | 9.h3, 10.h4 |
| Marco v main's Marco | 14.Bd1, 30.Kf1 |
| Marco v maia1 | 14...Qb8, 38...a5 |
| Priya v maia1, two games | 8...Ke7 and 9...b6 in one, none in the other |
| Tomasz v maia1, two games | 13.Ra2; 28...Kd8 |
| Femi v maia1, Joon v maia9, Aiko v maia9 | None |
| Margit v maia5 | 8.b3, 20.Rc1 |

The games are in the [results](review/2026-12-opponents/fixes/2/results.tar.xz).

**Browser checks.** Playwright Chromium at 393×852, scale 2, safe areas 59 and 34. In a position where Priya can castle, main plays Ng5 most often and castles once in 12 replies. Now castling is her commonest reply, 6 in 12: [before](review/2026-12-opponents/fixes/2/before/), [after](review/2026-12-opponents/fixes/2/after/), each at default and 28 px text. The captures are Chromium, not WebKit, which isn't installed here.

These tests fail on main and pass here: `Tomasz takes the pawn on offer, and Priya castles when she can (ranks 2 and 10)` (main 72 of 200 and 50 of 200, the test asks for 150 and 80) and `nobody has tunnel vision when well ahead, however often it comes otherwise (rank 2)`, both in `test/engine.test.mjs`.

**Expectations changed on purpose.** `normal play's levels` and the Story levels in `test/story.test.mjs` pin the new settings. The check that each rung is at least as strong as the one below on every setting now starts from Rosa: she and Pip are weak in different ways, and only their games order them (Rosa scores 88% against her).

**Automated checks.** Unit tests: 214 pass. The full Chromium suite passes 391 of 392 here. The one failure, `her panel fits 852x393`, fails the same way on main 2f11dd6 on this machine. No test, threshold or retry was loosened. WebKit runs in CI only.

**On the installed iPhone 14 Pro.**

- [ ] Play three games each against Rosa, Priya and Tomasz. Most quiet moves should have a point you can name, even when it's a bad one.
- [ ] In the same games, count how often each castles. Priya and Tomasz should in most games, Rosa in about half.
- [ ] Leave a knight or bishop undefended against Rosa. She takes it less than half the time. Priya nearly always does.
- [ ] Lose a queen and a rook to Pip or Rosa on purpose. Rosa should mate you in most games, Pip in some.
- [ ] Replies still feel neither instant nor slow.

**Not tested.** A person against these settings. Whether an opponent feels human can only be judged at the board.

## Even steps and ratings on Chess.com rapid, 24 December 2026 (24 December review ranks 1 to 4, [#113](https://github.com/strikeadeal/neutrochess/pull/113))

**Measurements.** On this build, with new games. Main is the review's build. [All figures](review/2026-12-strength/fixes/FIXES.txt), [printed again by a script](review/2026-12-strength/fixes/reproduce.sh).

| | Main | Now | Target |
|---|---:|---:|---:|
| Tomasz, Lichess rapid | 1656 | 1421 (1409–1430) | 1400–1450 |
| Femi | 1789 | 1587 (1575–1598) | 1550–1600 |
| Margit | 1894 | 1732 (1722–1743) | 1725–1775 |
| Joon | 1972 | 1896 (1881–1911) | 1875–1925 |
| Tomasz's score against Priya | 95.8% | 79.5% ±2.4 | 65–82% |
| Femi's against Tomasz | 66.4% | 78.4% ±2.5 | 65–82% |
| Margit's against Femi | 66.3% | 68.8% ±2.8 | 65–82% |
| Joon's against Margit | 62.2% | 70.8% ±2.7 | 65–82% |
| Aiko's against Joon | 66.6% | 76.8% ±2.5 | 65–82% |

- The brief asked for 1,000 new games a pair. Tomasz had them against all three networks and Femi against one. The rest are 600 new games and the review's 400 at the same settings.
- All four take back 90–94% of the time, people 92–94%. The brief's floor was 88%.
- A queen lost for a pawn or a minor piece, per 100 games: 0.3 Tomasz, 0.3 Femi, 0.2 Margit, 0.3 Joon, people 0.3 to 0.8. This counts one-move losses in the games above. §39's judged runs weren't repeated.
- Tomasz misses the reply further ahead 4.3 times in 100 moves in positions of people rated 1200–1399, people 5.2, and puts a piece where it's lost 0.3 times, people 0.5.
- By average loss Tomasz reads 1322 (1217–1379), below the 1421 his games give. That is about 910 on Chess.com against his label of 1050.
- Labels are the Lichess figures converted to Chess.com rapid. [chesscom.mjs](review/2026-12-strength/fixes/chesscom.mjs) works out each from two published tables and matches all 12. Nothing was measured on Chess.com.
- Eight of Tomasz's openings were read by hand. They follow the repertoire, then develop normally, apart from two aimless moves from tunnel vision (7.Rg1, 12.Qd2).

**Browser checks.** Main reproduced the review's rank 3 in Playwright Chromium at 393×852, scale 2, safe areas 59 and 34: the nameplate says "Rated 1100" and names no scale. Now it says "About 1050 · Chess.com rapid", Neutro says "Full strength" and Records names the scale: [before](review/2026-12-strength/fixes/3/before/), [after](review/2026-12-strength/fixes/3/after/), each at default and 28 px text. The captures are Chromium, not WebKit, which isn't installed here. `docs/computer.jpg` was retaken the same way.

[labels.mjs](review/2026-12-strength/labels.mjs) matched the badge, the name and the setting sent to the engine in all 77 cases across Computer, Story and Bea.

These tests fail on main and pass here: `normal play's levels are exactly as calibrated`, `the first ten characters` and `every opponent resolves` in `test/story.test.mjs`, and the two `24 December rank 3` tests in `design-review.spec.js`. They cover the settings, the ratings, the nameplate at large text, Neutro, and Records with and without older games.

**The record's extra line.** The first CI run failed, in Chromium and WebKit, `Computer at 393×852 with the phone’s line breaks` and `Computer at 17 px keeps Import in reach`: your record had moved to a line of its own, and Import a position sat 7.6 px too low. Fonts here are narrower, so both passed locally. With only DejaVu Sans installed they failed the same way, at the same 694.7 px. With 10 px taken from the gaps they pass in both fonts, at 684.2 px or less against a limit of 687.1.

**Expectations changed on purpose.** The Tomasz row in `normal play's levels`, which now pins Femi, Margit and Joon too. Every test that quotes a rating, for this build only: `coach-old.spec.js` checks the badge after coming back to this release. The three added opponents must sit between Tomasz and Aiko instead of between 1000 and 2000. The reply-time test uses the mix measured on this build (Tomasz 25% quick and 25% close, Joon 17% and 41%), with its limits unchanged.

**Automated checks.** All 212 unit tests passed. Local Chromium passed 388 of 392, run as three shards at once and then `responsive.spec.js` alone. None of the four failures is new. Run alone on this branch and on main 9e25599:

| Test | This branch failed | Main failed |
|---|---|---|
| `her panel fits 852x393` at the default text | 3 of 3 | 3 of 3 |
| `every handover` | 5 of 5 | 5 of 5 |
| `buttons work immediately after every Courses screen change` | 2 of 5 | 4 of 5 |
| `the first tap after opening Home or switching modules` | 2 of 5 | 2 of 5 |

An earlier full run, with the labels on Lichess rapid, passed `responsive.spec.js` 18 of 18 and failed `an update never interrupts a two-player game either` once, waiting for the new version. That test then passed 18 of 18 on the branch, ten of them with eight busy processes. Main failed 2 of 10 with the same eight, so it is now under Known flakes.

With only DejaVu Sans installed, nine layout specs passed 190 of 192. The two failures, both of Home's large text at 393×852, also fail on main with that font.

No threshold or retry policy changed. WebKit isn't installed here. On the first commits CI's WebKit passed 387 and failed only the two Import checks above. CI runs it again on the PR.

**On the installed iPhone 14 Pro.**

- [ ] Play 20 games against Tomasz with Move feedback, the evaluation bar and Takebacks off, colours alternating. A Lichess rapid 1300 should score about 7, a 1500 about 12, a Chess.com rapid 1200 about 12 to 14 and a 1300 about 14 to 16. Luck moves that by 2 either way.
- [ ] Play 10 games against Priya, then Femi, the same way. Tomasz should feel like a step between them, not a wall.
- [ ] Computer → Tomasz: "About 1050 · Chess.com rapid" sits beside his name with your record under it, and Import a position is still above the start button.
- [ ] Set the largest Dynamic Type and repeat. The nameplate wraps with nothing cut, and Neutro's "Full strength" takes two lines.
- [ ] Records → Against the computer: with older games it says most ratings changed and that Tomasz to Joon became easier. Counts and ticks are as before.
- [ ] With VoiceOver, swipe along the line-up. Tomasz reads "rating about 1050" and Neutro "full strength".
- [ ] Open a game against Tomasz or Femi saved before the update. It goes on from the same position with the new rating.
- [ ] Finish a game and open its report. The estimate says Lichess rapid, and About explains why it runs higher than the opponent's label.

**Not tested.** A person against the new settings, the feel of a whole game with them, timing on the phone, and taps under WebKit limited to two CPUs, because WebKit isn't installed here.

## Whether the opponents play at their labels, 24 December 2026 ([#112](https://github.com/strikeadeal/neutrochess/pull/112))

A review. Nothing in `src/` changed, so there are no captures and no test that fails on main. The findings are in [REVIEW.md](https://github.com/strikeadeal/neutrochess/blob/8626fbd/REVIEW.md), with the [method](review/2026-12-strength/METHOD.md), the [results](review/2026-12-strength/RESULTS.txt) and [the commands](review/2026-12-strength/reproduce.sh).

**Measurements.** Tomasz plays at about 1650 on Lichess rapid against a label of 1100: 1643 (1631–1654) from 3,000 games against networks with ratings earned from people, 1649 (1624–1677) from his mistakes in people's positions. Before #108 it was 1631 and 1657.

- The three networks match the Lichess accounts' own moves 89%, 93% and 97% of the time from move 9 ([output](review/2026-12-strength/maia-check.txt)).
- `tools/strength.mjs errors` gives the 21 December figures for Tomasz from that review's own file: 5.0% of moves lose 15 points, people 11.5%.
- `reproduce.sh` printed the same `RESULTS.txt` twice from the kept results. Its `FULL=1` path was only checked with stand-in programs: it asks for exactly the runs that were kept. It wasn't played again from an empty folder.

**Browser checks.** [labels.mjs](review/2026-12-strength/labels.mjs) read the name, the rating and the setting sent to the engine in Computer, Story and Bea, for new and reopened games, and for Bea after a win and a loss. All 77 matched, in Chromium at 393×852.

**Tool change.** `opponent-review.mjs score` stopped with an error when a referee other than Stockfish was asked about a finished game. It now scores mate and stalemate itself. Stockfish's scores are as before.

**Automated checks.** All 212 unit tests passed. Local Chromium passed 387 of 390. `her panel fits 852x393` (default text), `engine search never blocks taps… move feedback on` and `every handover` failed. Repeated three times alone, the first and last failed 3 of 3 here and 3 of 3 on main 9558ad1. The second passed 3 of 3 here and failed 1 of 3 on main. No threshold, retry or skip changed. WebKit isn't installed here, so it runs in the pull request only.

**On the installed iPhone 14 Pro.** The score to expect for your own rating is in [REVIEW.md](https://github.com/strikeadeal/neutrochess/blob/8626fbd/REVIEW.md#check-it-on-the-iphone-14-pro).

- [ ] Play 20 games against Tomasz with Move feedback, the evaluation bar and Takebacks off, colours alternating. A Chess.com rapid 1300 should score about 8 to 10. 12 or less says he is stronger than 1100, 15 or more contradicts the review.
- [ ] Play 10 games against Priya the same way. Someone who scores 6 or 7 should take only 1 or 2 from ten games against Tomasz.

**Not tested.** Any opponent against a person, the effect of playing without a clock, Neutro's strength, the settings in the review's first brief by hand, and anything on the phone or in WebKit.

## The redesign, 24 December 2026 ([#111](https://github.com/strikeadeal/neutrochess/pull/111))

**Browser checks.** [Every screen, sheet and state before and after](review/redesign/README.md): 70 of them, each at default and 28 px text, in Playwright WebKit at 393×852, scale 2, safe areas 59 and 34, against main at 85e1ebe. All 280 captures were looked at. Main shows the painted scenes, five mode colours, outlined rows and 46 pt boards on Home. Now the board starts 143 pt from the top and is 393 pt wide in every mode, and `look.spec.js` holds it there in seven kinds of game, through a flip and a result, at both text sizes. Faults the captures found, all fixed before the final set:

- The last move of a list could be hidden as if it were cut, because a scroll position rounds to a whole pixel. A drill's wrong move was missing. `a lesson lists the move you just played…` fails without the fix.
- With Bea at 28 px text the board was 389 pt wide. `the board has one place…, at 28 px` fails without the fix.
- In a middlegame lesson the third plan sat below the fold. All three now fit in every exercise at the default size, except after two three-line replies that run over by 16 pt (main has one, by 8). A shade marks anything below the fold. The first captures had missed this because they never answered the lesson.
- At 28 px text, captured pieces were cut by “Your move”, a name showed above a full-height sheet and the puzzle numbers were indented.
- Home faded in over the game, which cost WebKit an extra paint. It now appears at once.

**An update with everything in progress.** A save written by main 85e1ebe, on Walnut, held a game against Marco, one with Bea, a Story game, a puzzle and a lesson. This build was then served in main's place, in Chromium with the service worker. Both ways of updating were tried: Options → Update ready, and closing and reopening. Each time every saved record was identical, all five opened at their own move, online and then offline, a move was played offline, the board was still Walnut and there were no errors. WebKit wasn't tried here, because its offline emulation breaks reloads (`offline.spec.js`).

**Timing.** Playwright WebKit on two CPUs, a proxy, not A16 or ProMotion. Main and the branch ran on the same machine in the order main, branch, branch, main, on three machines. Each figure is the range over the six runs, ms:

| | Main | Branch |
|---|---|---|
| Tap to the next frame, median | 2 | 2–3 |
| Tap to the next frame, 95th percentile | 11–16 | 10–17 |
| Slowest tap | 13–23 | 11–23 |
| A piece moving, frame 95th percentile | 17–22 | 17–18 |
| Screens sliding, frame 95th percentile | 20–42 | 19–24 |
| Slowest frame of a slide | 62–194 | 42–130 |
| Courses sliding, frame 95th percentile | 53–93 | 35–61 |
| Launch to ready, median | 279–414 | 280–392 |
| First tap after launch, median | 4–5 | 4–5 |
| Back to Home, first frame, median | 7–9 | 7–14 |

Back to Home is the one that takes longer: 13–14 ms against 9 on the two slower machines, and 7 on both builds on the third. On the branch that frame shows Home complete. On main it starts a 260 ms slide.

**Download.** The build is 3.02 MB against 3.52, about 1.65 MB against 2.13 compressed (text gzipped, images as they are).

**Automated checks.** In CI on 86a4384: Chromium passed 389 of 389, and WebKit passed 386 with the three standing offline exclusions skipped. No test needed a retry. All 212 unit tests passed on the same build. Two things came after that commit: `a lesson lists the move you just played…`, which passes in Chromium locally, and one unused line taken out of `app.js`. The pull request's own checks run both suites on the result. No threshold, retry or skip changed. The timings and captures came from a temporary CI workflow on the branch, removed before merge, because Playwright WebKit isn't installed here.

Expectations changed on purpose, because they pinned the old look or its wording:

- `mode-colours`: five colours became one. Every mode marks its tab, its choice and its start button in the same brass on the same floor. The 4.5:1 contrast check stays.
- `table-modes`: the selected tab has no outline and no title has a painted scene behind it.
- `open-tables`: Home's four outlined cards in pairs became one full-width board with the other saves as boards under it, in rows of up to four. The checks for overlap, 44 pt targets, retrying the daily and unchanged saves stay.
- `home`, `nav`, `story`, `courses`, `both-colours`, `puzzles`, `responsive`: Home's tiles show fewer words, so the full wording is now checked in the accessible name VoiceOver reads. A row leads with what it is (“Last game. You v Priya…”).
- `home`: on an SE the first screen holds Home's board, its button and the top of the tiles, at least 44 pt of each, where it held every row. The header is 64 pt so that Home's board and the game's share a top edge. The bar's text may grow from 11 to 12 px. The focus ring is `rgb(244, 241, 232)` and a chosen option `rgb(42, 62, 89)`.
- `design-review`: one brass tab replaces five colours in the bar. The strip of thirteen portraits on Story is gone, so its checks moved to the room below it. The ring round a capture is a border instead of an image. The move list may have several lines, so its test scrolls down as well. Home's shorter tiles as above.
- `added`, `nav` and `story`: progress is read from The Ladder and the room, not the strip.
- `test/story.test.mjs`: portraits have no background colour of their own any more, so it checks each has a skin and a shirt.
- `offline`: the painted scene it decoded is gone, so it checks today's puzzle board instead.

**On the installed iPhone 14 Pro.**

- [ ] Before updating, start a game and leave a puzzle and a lesson half done. Open the app, wait a few seconds, then use Options → Update ready, or close the app fully and open it again. Everything is on Home, each opens at its own move, and the board is the colour you chose.
- [ ] Tap the board on Home, then go back to Home. The board doesn't move or change size.
- [ ] Drag a piece, and open and close Records, Settings and a course. Motion is smooth at 120 Hz.
- [ ] Play a game to its end against Marco with move feedback and the evaluation bar on. Captured pieces, the verdict and the moves are all readable, and the result opens under the final position.
- [ ] Try Sage, Walnut and Slate in a dark room and outdoors. Pieces, the last move and legal moves are clear on each.
- [ ] At the largest accessibility text size, open Home, a game, Bea and a middlegame lesson. Nothing overlaps, and the board stays as wide as the phone.
- [ ] With VoiceOver, swipe through Home and Computer. Each tile says what it opens and where you're up to, and each opponent says their name, rating and whether they're beaten.
- [ ] With Reduce Motion on, screens change without sliding.
- [ ] The Home Screen icon is a flat white knight on green squares, and the app opens on navy. iOS may keep the old icon after an update. Don't delete the app to refresh it, because the saves may go with it.
- [ ] In Aeroplane Mode, close and reopen the app, then play a move, a puzzle and a lesson.

**Not tested.** The installed app, San Francisco's exact widths (Inter stood in), a real VoiceOver, 120 Hz, touch latency, battery, and whether iOS refreshes an installed icon. On an iPhone SE (375×667) a middlegame lesson's third plan is partly below the fold at the default text size, where main narrows the board instead.

## What keeps coming up in your games, 23 December 2026 ([#110](https://github.com/strikeadeal/neutrochess/pull/110))

**Browser checks.** Playwright WebKit at 393×852, scale 2, safe areas 59 and 34, at default and 28 px text, on made-up histories (`test/fixtures/coached-games.js`), against main with [#109](https://github.com/strikeadeal/neutrochess/pull/109): [before](review/coach-habits/before/), [after](review/coach-habits/after/). They show the list and first words with one clear weakness, with too few games and with a weakness that has eased, then a stop at the focus and praise for a move that answers it. `habits.spec.js` covers the four histories, each claim opening its own game at that move with the game in progress untouched, games against others, and the focus through a game to the result card. Three found on the way: the first captures at 28 px showed the greeting for an eased habit cut to the half that went wrong, and the last line of a stop hidden behind its buttons (three tests now measure her words at 12 sizes each); and closing the app just after Play would have left her first words blank for good (“closed before she has read your past games”). `habits-old.spec.js` builds #109 at 4911206 and opens a game with a focus in it: the same words, the game goes on, and the focus is still there for this release. `src/store.js` hasn't changed.

**Habits.** `test/habits.test.mjs` tests no games, a few, one clear weakness and one since eased, each traced to its games. On 716 people's games, what a single stored move proves made 2,251 claims; 8,106 facts in them were checked on the board and none was false. Another 205 couldn't be checked that way. The sentence for each of the nine kinds was read against samples of every sort of claim it counts. Two were too narrow (one untrue of 51 of its 155 claims) and were reworded. From games drawn at random by rating group, 4,000 histories each, a habit is named for 96% to 100% of players below 1900, 82% at 1900–2099 and 73% at 2150–2349. A player who hasn't changed would be told a habit has eased 6.7% to 13.9% of the time.

**Timing.** WebKit on two CPUs, a proxy, not A16 or ProMotion, with 12 checked games she hasn't read yet. Four rounds alternating with main 4911206, ten starts a round. Medians, ms, then the slowest tap:

| Tap to the next frame | Main | Branch |
|---|---|---|
| Choose Bea | 15 (17) | 15 (17) |
| Play, 1.5 s later | 35–36 (40) | 35–36 (41) |
| Play, at once | 37–38 (109) | 35–36 (40) |
| Options, while she reads | 54–61 (121) | 52–67 (112) |

The first build read every game inside the tap on Play: 154–168 ms (228). Reading ahead once Bea was chosen still gave 101–139 ms (248), and a whole game at a time made Options wait 99–128 ms (217). The reading now takes 6 ms after each frame, so her first words come 0.8 s after Play (0.95 s at most) the first time after a launch. A new player's come at once.

**Automated checks.** In CI on 72aaee6, the last commit to change the app or its tests: 212 unit tests passed, Chromium passed 382 of 382, and WebKit passed 379 with the three standing offline exclusions skipped. No test needed a retry. “your last computer set-up is 1 tap from Home…” in `nav.spec.js` failed both its tries in Chromium on an earlier commit here, and 2 runs in 30 on main 4911206 with the same message: it went Home before Aiko's first move, when Home rightly says Play Aiko and not Continue vs Aiko. It now waits for that move, with its expectations unchanged, and passed 40 runs in 40. No threshold, retry or skip changed. The timings and captures came from a temporary CI workflow on the PR, removed before merge, because WebKit isn't installed here.

**On the installed iPhone 14 Pro.**

- [ ] With your own finished games, choose Bea and open What keeps coming up. Each row names a real slip: open two and check the move on the board.
- [ ] Start a game with a habit named. Her first words fit the panel, and See the games comes back to the same game.
- [ ] Repeat the slip she named. She stops and says it's what you're working on.
- [ ] Finish the game. The result card counts it, and What keeps coming up includes the game just played.
- [ ] With VoiceOver, swipe through the list. Each row reads the move, its label, the reason and the date once, and Close returns to where you were.
- [ ] At the largest accessibility text size, the list scrolls to its last row above Close.
- [ ] With many games in Recent games, choosing Bea and tapping Play at once feels no slower than Pip.

**Not tested.** Whether knowing the habit improves anyone's play. The histories in the tests are made up, and the measured games are single games by many people, so how habits run through one person's games over months isn't known. A real VoiceOver and real iPhone speed.

## A coach to play against, 22 December 2026 ([#109](https://github.com/strikeadeal/neutrochess/pull/109))

**Browser checks.** Playwright WebKit at 393×852, scale 2, safe areas 59 and 34, at default and 28 px text, against main at 395b21a: [before](review/coach/before/) is the same position against Marco with Move feedback, [after](review/coach/after/) is with Bea. They show starting a game, a new player with no history, a good move, an inaccuracy, a blunder with Show me and Take back, the longest explanation of 4,452, and the result card. The board is 393 px wide in both builds. `coach.spec.js` covers starting, resuming, stopping, Take back, Show me, Play on, More, the summary and her panel at seven screen sizes and two text sizes. `coach-old.spec.js` serves 395b21a beside this build: it leaves her games alone and still opens the casual one.

**Explanations.** [The sets, results and method](review/coach/README.md). 150 held-out moves: none false, read by an AI and not a titled player. 14,524 comments from 716 games replayed by a separate program: none false now, 2 in the last unseen batch of 5,826, both one en passant capture, since fixed and tested. Near misses she must not claim are in `test/explain.test.mjs`: a pinned defender, a fork that loses the forking piece and a "hanging" piece that is tactically protected.

**Timing.** `tools/coach-perf.mjs`, Playwright WebKit restricted to two CPUs (`taskset -c 0,1`), the same twelve moves against Marco's setting, four rounds alternating with main at 395b21a. Bea's build was dc87ecc; only the line-up and her greeting changed after it. A proxy, not A16 or ProMotion. Median of each round, and the slowest single move of the 48:

| Milliseconds | main | with Bea |
|---|---|---|
| Your move to the verdict | 339–372, slowest 431 | 330–346, slowest 423 |
| Your move to the reply | 202–406, slowest 1,434 | 352–407, slowest 2,307 |
| Options opening while the engines work | 86–104, slowest 134 | 25–30, slowest 66 |

On main the reply came before the verdict in 27 of 48 moves. Bea's never did. That wait is the cost: her median reply is up to about 180 ms later than main's in the same round.

**Strength.** 1,000 games a pair with `tools/calibrate.mjs coach:<level>`, 95% margins. Each setting against the one below: 90% ±1, 86% ±2, 81% ±2, 96% ±1, 64% ±3, 66% ±3, 61% ±3, 65% ±3, 81% ±2, from Pip's up to Dr. Ofori's. Against the opponent with a playing style at the same setting: Marco 53%, Tomasz 49%, Femi 53%, Margit 50%, Aiko 47%, all ±3. The other five have no style, so nothing differs. The opponents' own settings and code path are unchanged. Not measured against people.

**Automated checks.** All 202 unit tests passed. At dc87ecc CI passed 364 of 366 end-to-end tests in Chromium and 361 of 363 in WebKit, with the three standing offline exclusions skipped. The same two failed in both. They were right: they found Bea crowding Computer: in a row of her own she pushed Import into the start button's fade. She now takes the line-up's empty twelfth place, the tab is as tall as on main with CI's fonts and with Inter, and both pass. The large-text captures then showed her greeting cut off at the panel's edge; it now drops a sentence that doesn't fit, and `her greeting drops a sentence…` fails without that. `keyboard and VoiceOver paths…` in `home.spec.js` changed on purpose: the arrow keys now pass through Bea between Pip and Neutro. No threshold or retry policy changed. The timings and captures came from a temporary CI workflow on the PR, removed before merge, because WebKit isn't installed here.

**On the installed iPhone 14 Pro.**

- [ ] Computer, then Bea, then Play. The board is the same size as against Pip, and nothing on screen moves as she speaks.
- [ ] Play 1.e4 and give away a piece within ten moves. She stops with a hint. Take back returns the piece and the hint stays. Do it again: she gives the reason and plays on.
- [ ] While she waits, lock the phone for a minute, then close the app from the switcher and open it. The same move and the same words are there.
- [ ] Tap Show me. The moves play out, then tap the board: the game is where it was.
- [ ] With VoiceOver, make a good move and a bad one. Each time the label and reason are read once, then her move, and neither cuts the other off. When she waits, Take back, Show me and Play on are reachable by swiping.
- [ ] At the largest accessibility text size, More shows the whole explanation and scrolls.
- [ ] Play ten quick moves. Her reply never feels stuck, and Options opens at once while she thinks.
- [ ] Take the phone offline, finish a game with her, and read the result card. The next step opens the matching puzzles or your own move.
- [ ] Update from the previous version with a game against the computer in progress. It is still on Home, and starting one with Bea leaves it there.

**Not tested.** Whether the coaching improves anyone's play, the words read by a coach or a titled player, her strength against people, real iPhone speed, and speech in a real VoiceOver.

## Opponents that take, finish, promote and pause like people, 22 December 2026 (21 December review ranks 1, 3, 4 and 8, [#108](https://github.com/strikeadeal/neutrochess/pull/108))

**Browser checks.** Playwright Chromium at 393×852, scale 2, safe areas 59 and 34, against main at babd7f6. Twelve replies from each position in the app, the commonest captured at default and 28 px text:

| Rank | Position | Main | This branch | Captures |
|---|---|---|---|---|
| 1 | Priya, her queen just taken on g6 | Kxg6 4 of 12 | Kxg6 11 of 12 | [before](review/2026-12-opponents/fixes/1/before/), [after](review/2026-12-opponents/fixes/1/after/) |
| 3 | Marco, an a-pawn nobody can stop | a2 0 of 12 | a2 6 of 12 | [before](review/2026-12-opponents/fixes/3/before/), [after](review/2026-12-opponents/fixes/3/after/) |
| 8 | Femi, a pawn takes on f8 | a queen 4 of 12, a lesser piece 8 | a queen 10 of 12, no lesser piece | [before](review/2026-12-opponents/fixes/8/before/), [after](review/2026-12-opponents/fixes/8/after/) |

The commonest move for Priya is Kxg6 in both builds, so her two captures look the same and only the counts differ.

Reply times in the app over 44 replies each, on Linux at normal speed (a proxy, not A16 or ProMotion):

| | Median, main | Now | Average, main | Now | Spread within a game, main | Now | Longest, now |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pip | 0.66 s | 0.48 s | 0.69 s | 0.60 s | 0.17 | 0.83 | 2.15 s |
| Aiko | 0.49 s | 0.35 s | 0.48 s | 0.52 s | 0.18 | 0.88 | 2.49 s |
| Dr. Ofori | 0.37 s | 0.40 s | 0.38 s | 0.60 s | 0.16 | 0.95 | 2.49 s |

Each fix has a test that fails on main: `Priya takes back`, `Marco pushes the pawn nobody can stop`, `Femi promotes to a queen`, `Aiko mates in one` and `a lesser piece only when…` in `test/engine.test.mjs`, and `21 December rank 4` in `design-review.spec.js`. `reply times` in `test/opponents.test.mjs` covers the spread. `a won game is not thrown away by pushing into stalemate` guards the new code and wasn't checked on main.

**Measurements.** Each opponent played its old self on main 400 times and scored 46.8–54.9%, so results stay level. Neutro gave the same move and score as main in 156 of 156 positions, at 100,000 nodes. Priya takes back 91% of the time in people's positions, against 65% on main and 90% for people, and makes mistakes on 12.6% of moves. Won games end sooner for Priya, Marco and Tomasz. Two targets were missed: Priya's median from five pawns up to mate is 27.5 moves, not under 25, and Aiko's hasn't changed. [DECISIONS](DECISIONS.md#seen-first) has the table. [FIXES.txt](review/2026-12-opponents/fixes/FIXES.txt) has the output and commands.

**The reply and the rating together.** The first CI run on the PR failed two tests, both from quicker replies. `move feedback rates your moves…` found a real fault: a reply within 60 ms of your move's rating replaced it for VoiceOver, or the other way round (2 of 16 runs here lost the rating). `a reply that lands with the rating of your move` in `feedback.spec.js` makes the two meet: it failed 3 of 3 before the fix and passes with it. `an open Home follows its own game…` in `home.spec.js` assumed Pip takes half a second, so it now asks for the longest pause. The Chromium suite was also run with every reply forced to 180 ms, and no other test depended on a slow reply.

**Automated checks.** 179 unit tests passed. Local Chromium passed 336 of 340, run as two shards at once. The four failures are throttled timing tests in `responsive.spec.js` that also fail on babd7f6, as does a fifth from an earlier run. Failures when run alone:

| Test | This branch | babd7f6 |
|---|---|---|
| `every handover` | 3 of 3 | 3 of 3 |
| `buttons work immediately after every Courses screen change` | 1 of 8 | 4 of 8 |
| `the first tap after opening Home or switching modules` | 2 of 8 | 3 of 8 |
| `buttons work immediately after every Story screen change` | 13 of 40 | 8 of 40 |
| `Start from a position reads a long game` | 5 of 13 | 3 of 13 |

The Story difference is too small to tell from chance in 40 runs.

The settings test in `test/story.test.mjs` changed on purpose, to the new temperatures. `move feedback rates your moves…` now accepts the rating read together with the reply. No threshold or retry policy changed. `@playwright/test` isn't installed here, so the run used the preinstalled Playwright of the same version, 1.63.0. WebKit isn't installed here. CI runs it on the PR.

**On the installed iPhone 14 Pro.**

- [ ] With VoiceOver and Move feedback on, play five moves against Rosa. Each time, both the move's rating and Rosa's reply are read.
- [ ] Play Priya and trade pieces six times. She takes back almost every time, and quickly.
- [ ] Play ten moves each against Pip and Dr. Ofori. Replies vary: some almost at once, some a second or two, none that feels stuck. Neither feels faster than the other.
- [ ] Lose on purpose to Marco until he has only pawns to promote. He pushes one nobody can stop within a few moves.
- [ ] Let Femi or Aiko promote. It's a queen.
- [ ] Start a game while the phone is offline and repeat the first check.
- [ ] Reopen a game against the computer saved before the update. It carries on from the same position.

**Not tested.** Timing in WebKit on two CPUs, whether players notice the difference, strength against people, and the steps between opponents (only each one against its old self). Strength was measured only against the same opponents on main.

## How far the opponents play like people, 21 December 2026 ([#107](https://github.com/strikeadeal/neutrochess/pull/107))

A review only. Nothing in `src/` changed, so there is no before and after, no timing against main and no new test. No saved data changes.

**Browser checks.** 46 full games against all thirteen opponents through the built app at aea88a9, in Playwright Chromium at 393×852, without an engine. The [play log](review/2026-12-opponents/PLAYLOG.md) lists them. Four findings from bulk runs were checked again in the app, six replies each. [Priya not taking back](review/2026-12-opponents/priya-no-recapture.jpg), [Marco not pushing](review/2026-12-opponents/marco-wont-push.jpg), [Femi promoting to a knight](review/2026-12-opponents/femi-promotes-to-knight.jpg) and [Pip's range](review/2026-12-opponents/report-pip.jpg) are the captures. They are from Chromium, not WebKit, at default text only. Only the report simulates the safe areas.

**Measurements.** [RESULTS.txt](review/2026-12-opponents/RESULTS.txt) has every figure and [METHOD.md](review/2026-12-opponents/METHOD.md) says how each was made, what was decided before the results and what was added later. Printing it again from the same data without Maia-2 gave the same text line for line.

**Automated checks.** 172 unit tests passed. Local Chromium passed 337 of 338. `every handover` in `responsive.spec.js` found two long tasks of 104 and 51 ms. Run five times alone, it failed four on this branch and four on aea88a9. #106 recorded the same test missing its limit on both builds. No threshold or retry policy changed. `@playwright/test` wasn't installed here, so the run used the preinstalled Playwright of the same version, 1.63.0. WebKit isn't installed here. CI runs it on the PR.

**On the installed iPhone 14 Pro.** Not tested. The five checks for this review, and the six still open from 18 December, are in [REVIEW.md](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#checks-for-the-installed-iphone-14-pro).

**Not tested.** Pip against people of his own strength, any opponent's results against people, and whether people notice the flaws in the order given.

## Playing strength in the game report, 20 December 2026 ([#106](https://github.com/strikeadeal/neutrochess/pull/106))

**Browser checks.** The four tests in `rating.spec.js` passed in Chromium and WebKit. They cover the offline report from history, the accessibility tree, two players, help, the unfinished check and a short mate. [Before on 96054c6](review/game-rating/before/) and [after](review/game-rating/after/) show the report and the counts at 393×852, safe areas 59 and 34, default and 28 px text. The ranges scroll with the report above Close and Start review. The result card stays unchanged.

**Timing.** Two-CPU WebKit, a proxy, not A16 or ProMotion. Run `taskset -c 0,1 node tools/rating-shots.mjs before 4275` and `after 4276` against separately served builds. The 70-ply stored example took 0.0013 ms per pair of ranges at default text and 0.0016 ms at large text over 10,000 calls. Median synchronous click and layout times over 20 batches of ten, in ms, with p95 in parentheses follow. These exclude animation, engine time and touch latency. No evidence of a visible delay.

| Text | Result before | Result after | Report before | Report after |
|---|---:|---:|---:|---:|
| Default | 2.65 (2.9) | 2.45 (3.1) | 18.25 (20.5) | 17.1 (19.8) |
| 28 px | 2.5 (2.9) | 2.25 (3.5) | 17.05 (18.2) | 16.35 (19.7) |

**Automated checks.** 172 unit tests passed including five in `test/rating.test.mjs`. The [calibration scripts](review/game-rating/) reproduced the ranges, including omissions, on all 210 games. The 90 fresh games gave 106 of 134 eligible human ratings inside the ranges. [CI on 2db14f0](https://github.com/strikeadeal/neutrochess/actions/runs/50618507911) passed 338 Chromium and 335 WebKit tests. The three existing WebKit offline reload skips remain. The new test goes offline after opening a stored result, before Review.

**Local Chromium.** 333 of 338 passed. The solo update timed out waiting for reload at `offline.spec.js:111`. On 96054c6 the same test passed and the two-player update timed out at line 149 (9/10 passed). The solo test passed three isolated runs on each build. Four throttled checks missed limits during the full run with other checks overlapping. Feedback during search took 106.7 ms, switching modules had a 380 ms gap, following Story in another tab took 94.9 ms and handover had a 140 ms long task. The module and Story checks passed separately on both builds. In three further runs of both search modes and handover, each build passed five of nine. Feedback missed once on each, handover three times on the branch and twice on main, search without feedback once on main. These results do not isolate a cause. No threshold or retry policy changed.

**On the installed iPhone 14 Pro.**

- [ ] After updating, reopen a checked game in Recent games in Airplane Mode. Check that accuracy is immediate and Review gives the same ranges on reopening.
- [ ] With VoiceOver, read each name and range, including “to”, the scale and the testing note. Check the order as Black and in two-player play.
- [ ] At large Dynamic Type scroll to Blunder and tap Start review. Both actions should stay above the home indicator.
- [ ] Finish a game with a hint or Undo. Check the explanation instead of ranges and try a key moment again.

## More puzzles near 600, 18 December 2026 (18 December review rank 8, [#105](https://github.com/strikeadeal/neutrochess/pull/105))

**Browser checks.** At a rating of 600, mark the original five nearby discovered attacks as tried. On 2915a94 the new `18 December rank 8` test in Chromium drew an unseen puzzle 279 points from Normal's target of 500. The nearest remaining one was 164 away. The test passed in Chromium and WebKit on the branch, with a new rated puzzle in that theme within 150 and the same five first tries. [Before](review/2026-12-flagship/fixes/8/before) and [after](review/2026-12-flagship/fixes/8/after) show the next puzzle and About at both text sizes (`tools/design-fix-shots.mjs --rank=supply`). The draw varies. No tap path changed.

**Automated checks.** The December 2026 [Lichess database](https://database.lichess.org/#puzzles) (CC0, SHA-256 `5ca83388981ff2f480ebc2e18f532bef820ec89312ec0583cd5c19a9d52ef12a`) had 90 unused discovered attacks and 36 pins rated 550–650 after filtering and validation. All 3,000 decoded records compared equal, including the 365 daily choices. Only the count header and 67 new lines differ. The file grew from 289,507 to 295,395 bytes. The size assertion in `test/puzzles.test.mjs` now expects the expanded set. Five focused tests cover both builders, legality, daily choices, a short source, duplicate rows and every rating from 600 to 800. [Counts before](review/2026-12-flagship/fixes/8/supply.md) and [after](review/2026-12-flagship/fixes/8/expanded.md). Full suites run on the PR.

**On the installed iPhone 14 Pro.**

- [ ] Keep a puzzle in progress across the update. In Airplane Mode resume it and check the position, attempts and daily run.
- [ ] On the same day check the same daily puzzle, then choose Discovered attack and start a new puzzle offline. Check the rating and turn with VoiceOver at large text.

## Reopening Options during search, 18 December 2026 ([#104](https://github.com/strikeadeal/neutrochess/pull/104))

**Browser checks.** [Main 3f78882](https://github.com/strikeadeal/neutrochess/actions/runs/50405527125) stopped before build and deploy. With Move feedback on, throttled Chromium took 108.9 and 115.9 ms at worst from click to Options opening (limit below 100 ms). WebKit passed. The previous green main and [#103](https://github.com/strikeadeal/neutrochess/pull/103) have the same app and test. The timings vary. The log does not isolate a cause. On 2915a94 the new `reopening unchanged Options` test caught four changes to child lists on reopening, two to the sheet and one to each explanation. On the branch it saw none. [Before](review/options-reopen/before) and [after](review/options-reopen/after) match byte for byte in WebKit at both sizes (`tools/design-fix-shots.mjs --rank=3 --only=53-live-options`).

**Automated checks.** All three focused Options tests passed in both Chromium and WebKit. Locally both throttled search tests missed the limit on 2915a94 across four runs each (worst response 148.5–270.5 ms without feedback and 237.9–418.1 ms with it). They also missed on the branch (345.4 and 241.4 ms). These runs do not establish a speed gain. No threshold, retry or search budget changed. Full suites run on the PR.

**Timing.** Linux WebKit, `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Across 53 taps including Options, median / p95 / maximum in ms went from 7 / 31 / 189 on 2915a94 to 6 / 35 / 37 here. Slide frames went from 17 / 106 / 310 to 17 / 92 / 243. This series includes other controls and does not reproduce the Chromium search load.

**On the installed iPhone 14 Pro.**

- [ ] With Move feedback on, open and close Options while Neutro thinks. Check the first tap works, VoiceOver lands on Home and Close returns to Options on the board.
- [ ] Change Show legal moves in Settings, then return to Options at large text. Check the switch, Share and Game report and their explanations.

## Clocks stay deferred, 18 December 2026 (18 December review rank 9, [#103](https://github.com/strikeadeal/neutrochess/pull/103))

**Browser checks.** None: no app code or screen changed, so there are no captures. The review's reasons ([393-pass.jpg](review/2026-12-flagship/393-pass.jpg)) are recorded under DECISIONS → Casual play, two players and set positions.

**Automated checks.** All 165 unit tests passed and `node tools/check-doc-history.mjs` passes. CI runs the browser suites on the PR.

**On the installed iPhone 14 Pro.** Nothing to check: the app is unchanged.

## Puzzle supply checked by theme and rating, 18 December 2026 (18 December review rank 8, [#102](https://github.com/strikeadeal/neutrochess/pull/102))

**Browser checks.** None: nothing on screen or in the app changed, so there are no before and after captures. The new `tools/puzzle-supply.mjs` counts `src/puzzles.txt` by theme within 75, 150 and 300 points of Normal's target; its output is [supply.md](review/2026-12-flagship/fixes/8/supply.md). It reproduces the review's own counts at a fresh 1,200: 24 Mate in 1 and 10 Hanging piece puzzles in the first window. At 1,200 every theme has at least 27 puzzles within 150 points, and at 800 at least 20; below that, eight themes fall under 20 (at 600: Discovered attack 5, Skewer 7, Pin 10, Fork 11, Promotion 11, Mate in 3 13, Sacrifice 16, Hanging piece 17). Twenty is this check's own threshold, not a measurement. Rank 8 is deferred with these numbers; DECISIONS → Puzzles has the reasons.

**Automated checks.** All 165 unit tests passed and `node tools/check-doc-history.mjs` passes. No app code changed: the built `dist` is identical to main f61f9d9's (`diff -r`), so the browser suites weren’t rerun locally; CI runs them on the PR.

**On the installed iPhone 14 Pro.** Nothing to check: the app is unchanged.

Not tested: how many puzzles the Lichess database holds below 800 by theme (the next release that fills these bands checks it first).

## The next opponent first in Story, 18 December 2026 (18 December review rank 7, [#101](https://github.com/strikeadeal/neutrochess/pull/101))

**Browser checks.** Main 713179c reproduced [393-pip.jpg](review/2026-12-flagship/393-pip.jpg): Play Pip on a fresh ladder took five Continue taps (three prologue cards, the room, Pip's greeting) before Play as White, and the tendency that matters ("Leaves pieces hanging.") was on the last card. On the branch it takes two (The Ladder, The bottom rung); Pip's card reads "Rung 1 of 13 · The front room", Pip, "Brand new to chess. Leaves pieces hanging.", her greeting in quotes, then Rated about 200, You play White and "Club rules: no takebacks, no hints, no move feedback". After beating Pip, her words take one Continue to Rosa's card ([393-rosa.jpg](review/2026-12-flagship/393-rosa.jpg)), down from two. Skip and Not now stay. [Before](review/2026-12-flagship/fixes/7/before/) and [after](review/2026-12-flagship/fixes/7/after/) WebKit captures at 393×852, scale 2, simulated 59/34 insets, default and 28 px root text: the first card after Play, Pip's challenge, Pip's words after a win, and Rosa's challenge. Retake with `node tools/design-fix-shots.mjs --rank=f7`.

Two tests in `design-review.spec.js` (“18 December rank 7”) fail on main and pass on the branch in Chromium: two taps to Pip's challenge with the room, tendency, words and rules on it in that order, the `seen` keys of the release before, and Not now then Play starting the game; and one Continue from Pip's words to Rosa's challenge at 28 px with nothing clipped. Changed on purpose: `test/story.test.mjs` (the prologue has two cards, an opponent's first visit one), `story.spec.js` (fewer Continue taps; Skip isn't on Pip's words when only the challenge follows) `added.spec.js` (Femi's greeting is on the challenge card) and `responsive.spec.js` (Rosa's first card is her challenge, so no Continue tap before Play as White).

**Performance.** `taskset -c 0,1 node tools/polish-perf.mjs`, main 713179c then the branch, twice each (Linux WebKit, a proxy, not A16 or ProMotion). Median / p95 / max ms: 53 menu taps 3/14/21 and 2/13/14 → 3/13/16 and 3/15/20; slide frames 16/29/86 and 16/27/89 → 16/28/82 and 16/29/102; two-player move frames 16/19/38 and 16/17/31 → 16/17/25 and 16/19/33. The tool doesn't time Story's cards; the change removes cards (five Continue taps to Pip's challenge become two) and adds one line of text to a card that was already drawn.

**Automated checks.** On the branch at main 713179c: all 165 unit tests passed. Local Chromium passed 321 of 323. “buttons work immediately after every Story screen change” failed on the branch every time: it tapped Continue past Rosa's introduction, which is now her challenge card. Its expectation was changed on purpose (above) and it then passed alone in Chromium and WebKit. “every handover … (two players, throttled CPU)”, under Known flakes, failed in the full run and three times out of three alone on main da1e5dd and on the branch alike. Local WebKit (`CI=1 --project=webkit`) passed 320 with the three standing offline exclusions skipped. The branch was then rebased onto rank 6; CI ran the suites on the result. No threshold, retry or skip changed.

**On the installed iPhone 14 Pro.**

- [ ] On a fresh install (or after Reset), Story → Play Pip. Count two Continue taps to Play as White, and check Pip's card shows the room, her tendency, her words and the club rules without scrolling.
- [ ] Tap Not now, then Play Pip again: the game starts at once.
- [ ] Beat Pip. Check one Continue from her words to Rosa's card, and Skip still works on the prologue.
- [ ] At the largest Dynamic Type, check Pip's card scrolls to Play as White with nothing clipped.
- [ ] With VoiceOver, check the card is read top to bottom: rung and room, name, tendency, words, facts.
- [ ] A ladder started on the release before (prologue read, Pip's room seen) opens on the same rung with no card shown twice.

Not tested: VoiceOver, Dynamic Type on the phone, Neutro's arrival on the phone (its three cards are unchanged and covered by `story.spec.js`).

## One summary of the computer set-up on Home and in Computer, 18 December 2026 (18 December review rank 6, [#99](https://github.com/strikeadeal/neutrochess/pull/99))

**Browser checks.** Main a383e79 reproduced [393-return.jpg](review/2026-12-flagship/393-return.jpg) against [393-setup.jpg](review/2026-12-flagship/393-setup.jpg): with evaluation and feedback on against Femi, Home's **New game vs Femi** read "White · Feedback on" while Computer said both were on. On the branch both say "Evaluation and feedback on" (Home: "White · Evaluation and feedback on"). Dr. Ofori with a random colour, evaluation off, feedback on and takebacks off reads "Random colour · Evaluation off · Feedback on · Takebacks off" on Home and "Evaluation off · Feedback on · Takebacks off" under "Play Dr. Ofori with a random colour". [Before](review/2026-12-flagship/fixes/6/before/) and [after](review/2026-12-flagship/fixes/6/after/) WebKit captures at 393×852, scale 2, simulated 59/34 insets, default and 28 px root text: Home, Computer, and the longest summary. Retake with `node tools/design-fix-shots.mjs --rank=f6`.

Nine tests in `design-review.spec.js` (“18 December rank 6”): one per combination of evaluation, feedback and takebacks (eight), each with Dr. Ofori and a random colour, checking Home's row, its spoken label, Computer's line and its button's label; all eight fail on main and pass on the branch in Chromium. The ninth, the longest summary at 28 px clipping nothing with Import reachable, passes on both as coverage. `game.spec.js`, `home.spec.js` and `nav.spec.js` changed on purpose: "Move feedback off" in the buttons' labels now reads "Evaluation and feedback off", and "Move feedback on" with the bar off reads "Evaluation off · Feedback on".

**Performance.** `taskset -c 0,1 node tools/polish-perf.mjs`, main a383e79 then the branch, twice each (Linux WebKit, a proxy, not A16 or ProMotion). Median / p95 / max ms: 53 menu taps 3/15/20 and 2/15/20 → 2/14/18 and 3/19/22; slide frames 16/31/112 and 16/29/106 → 16/30/97 and 16/31/109; two-player move frames 16/18/34 and 16/18/33 → 16/18/35 and 16/18/38. The change replaces the words of two existing lines; the differences are within the spread between runs.

**Automated checks.** On the branch at main a383e79: all 165 unit tests passed. Local Chromium passed 326 of 328. “buttons work immediately after every screen change” failed once in the full run and passed three times out of three alone on main a383e79 and on the branch. “every handover … (two players, throttled CPU)”, under Known flakes, failed in the full run; run alone three times it passed once and failed twice on main and the same on the branch. Local WebKit (`CI=1 --project=webkit`) passed 325 with the three standing offline exclusions skipped. The branch was then rebased onto 713179c (rank 5) without conflicts in code; CI ran the suites on the result. No threshold, retry or skip changed.

**On the installed iPhone 14 Pro.**

- [ ] Computer → Femi, evaluation and feedback on, start a game, go Home. Check the row reads "White · Evaluation and feedback on", the same words as Computer's button.
- [ ] Turn takebacks off and choose Random against Dr. Ofori. Check both places add "Takebacks off", and at the largest Dynamic Type the row wraps without clipping and Import a position is still reachable.
- [ ] Tap New game with a game in progress: the replacement confirmation still appears.
- [ ] With VoiceOver, check the row and the button read the same summary.

Not tested: VoiceOver, Dynamic Type on the phone.

## A different line in Learn, 18 December 2026 (18 December review rank 5, [#98](https://github.com/strikeadeal/neutrochess/pull/98))

**Browser checks.** Main f2db983 reproduced [393-other.jpg](review/2026-12-flagship/393-other.jpg): 1.d4 in the Italian's Learn reads "Not the line" with the orange `?` icon that move feedback uses for a mistake, then "Not d4. In this line, play e4." On the branch the same move reads "Different line" with the book icon and "d4 is a different line. In this line, play e4."; in the Makogonov line of the King’s Indian Defence, 5.Nf3 (where that line plays 5.h3) reads "Nf3 leads to Bayonet Attack, also in this course: Guard d4 and clear the way to castle. In this line, play h3." Drill still says "Not the line" and "Not Nf3. Try again." [Before](review/2026-12-flagship/fixes/5/before/) and [after](review/2026-12-flagship/fixes/5/after/) WebKit captures at 393×852, scale 2, simulated 59/34 insets, default and 28 px root text: the other move, the line after it, a branch inside the course, and Drill. Retake with `node tools/design-fix-shots.mjs --rank=f5`.

Two tests in `design-review.spec.js` (“18 December rank 5”). The Learn test (neutral cue, no mistake icon, the other line named with its own note, the same words for VoiceOver with the moves spoken) fails on main and passes on the branch in Chromium. The Drill test passes on both: it guards what must stay. `courses.spec.js` changed on purpose: Learn's note for 1.d4 now reads "d4 is a different line. In this line, play e4."

**Performance.** `taskset -c 0,1 node tools/polish-perf.mjs`, main f2db983 then the branch, twice each (Linux WebKit, a proxy, not A16 or ProMotion). Median / p95 / max ms: 53 menu taps 2/15/24 and 2/13/18 → 2/12/14 and 2/15/18; slide frames 16/29/117 and 16/27/89 → 16/28/82 and 16/30/80; two-player move frames 16/18/39 and 16/18/31 → 16/17/31 and 16/19/38; course row taps 6/13/17 and 7/10/11 → 7/13/16 and 7/10/10. Naming the other line reads the course's other lines, each parsed once and then kept: from the tap on f3 to the new note, the first off-line move after opening the Makogonov line took a median of 6 ms on main and 12 ms on the branch (nine loads each, twice, [off-line-probe.mjs](review/2026-12-flagship/fixes/5/off-line-probe.mjs)); the tap-to-selection path is unchanged.

**Automated checks.** On the branch at main f2db983: all 165 unit tests passed, local Chromium passed 319 of 319 and local WebKit (`CI=1 --project=webkit`) passed 316 with the three standing offline exclusions skipped. The branch was then rebased onto a383e79 (rank 4) without conflicts in code; CI ran the suites on the result. No threshold, retry or skip changed.

**On the installed iPhone 14 Pro.**

- [ ] Courses → Italian Game → Learn. Play 1.d4. Check "Different line" with the book icon, no orange `?`, and the note, then that the move is taken back.
- [ ] In a course with a branch (King's Indian, 5.Nf3 in the Makogonov line), check the note names the other line and gives its reason, and fits the panel at the largest Dynamic Type.
- [ ] In Drill, play a wrong move: "Not the line", "Not Nf3. Try again.", and nothing said before your move.
- [ ] With VoiceOver, hear the note once, with the moves spoken ("knight to f3").

Not tested: VoiceOver, Dynamic Type, every branch point on the phone (the eight are listed in DECISIONS).

## A theme's first tries and a retry of its misses, 18 December 2026 (18 December review rank 4, [#97](https://github.com/strikeadeal/neutrochess/pull/97))

**Browser checks.** Main eb23c16 reproduced [393-streak.jpg](review/2026-12-flagship/393-streak.jpg): after four Mate in 1 first tries (one clean, one helped, two missed) Puzzles shows the rating, streak, best and solved for every theme together, and nothing finds a miss again. On the branch, under Theme, "First tries here: 1 clean · 1 helped · 2 missed"; Any theme counts all of them; **Retry a miss** opens the latest Mate in 1 miss with "Practice · unrated" where the chip said "Rated 403", and a second tap walks back to the miss before it. [Before](review/2026-12-flagship/fixes/4/before/) and [after](review/2026-12-flagship/fixes/4/after/) WebKit captures at 393×852, scale 2, simulated 59/34 insets, default and 28 px root text: Puzzles and the retry board. Retake with `node tools/design-fix-shots.mjs --rank=f4`.

Two tests in `design-review.spec.js` (“18 December rank 4”) fail on main and pass on the branch in Chromium: the counts by theme, the retry unrated with the attempts record unchanged and the daily puzzle untouched, and the walk back to the earlier miss; and a theme with no first tries saying so with no retry offered.

**Performance.** `taskset -c 0,1 node tools/polish-perf.mjs`, main eb23c16 then the branch, twice each (Linux WebKit, a proxy, not A16 or ProMotion). Median / p95 / max ms: 53 menu taps 2/14/16 and 3/13/26 → 2/15/21 and 2/13/14; slide frames 16/29/90 and 16/30/128 → 16/29/99 and 16/26/83; two-player move frames 16/18/27 and 16/19/33 → 16/18/37 and 16/18/37. The counts are worked out each time Puzzles is drawn: with 1,000 first tries saved (Any theme, so all are counted), tap to second frame on the Puzzles tab was median 71 and 74 ms on main against 73 and 80 ms on the branch (nine taps each, [puzzles-tab-probe.mjs](review/2026-12-flagship/fixes/4/puzzles-tab-probe.mjs)): 2–6 ms more at the median.

**Automated checks.** On the branch rebased onto main f2db983 (rank 3): all 165 unit tests passed, local Chromium passed 319 of 319 and local WebKit (`CI=1 --project=webkit`) passed 316 with the three standing offline exclusions skipped. Before that rebase, on eb23c16, the same suites passed 165, 315 and 312. No threshold, retry or skip changed.

**On the installed iPhone 14 Pro.**

- [ ] Choose Mate in 1, play a few, miss one on purpose. Check the line under Theme counts it, and that changing the theme changes the counts.
- [ ] Tap **Retry a miss**. Check the board's chip reads "Practice · unrated", solving it leaves the rating, streak and solved count alone, and a second Retry a miss gives a different miss when there is one.
- [ ] With VoiceOver, check the counts line is read as text after Theme, and the chip says "practice, unrated".
- [ ] At the largest Dynamic Type, check the counts wrap and Retry a miss stays a full-size button above Difficulty.

Not tested: VoiceOver, Dynamic Type, a long attempts record on the phone.

## Your own mistakes in Puzzles, 18 December 2026 (18 December review rank 3, [#96](https://github.com/strikeadeal/neutrochess/pull/96))

**Browser checks.** Main 92b9315 reproduced the review's gap: after a checked game ([393-report.jpg](review/2026-12-flagship/393-report.jpg), [393-retry.jpg](review/2026-12-flagship/393-retry.jpg)) Puzzles offers only the daily puzzle and the rated stream, and the mistake is reachable only through Records → Recent games. On the branch Puzzles shows **From your games**, "1 to practise · unrated · from games vs Dr. Ofori"; tapping it opens Try again at 3.a3 with "Practice 1 of 1 · unrated", four moves in the list and "Back to Puzzles" on Next. [Before](review/2026-12-flagship/fixes/3/before/) and [after](review/2026-12-flagship/fixes/3/after/) WebKit captures at 393×852, scale 2, simulated 59/34 insets, default and 28 px root text: Puzzles, the practice position and the solved position (before shows Puzzles in all three, since main has no way in). Retake with `node tools/design-fix-shots.mjs --rank=f3`.

Four tests in `design-review.spec.js` (“18 December rank 3”). Three fail on main and pass on the branch in Chromium: the checked mistake offered unrated with the continuation hidden and nothing saved (records, rating, streak, history and saved games compared before and after); a set of two with an alternative as good ("Nxg5 works too.") and Next while a game is pushed out of history; and practice left half-way leaving the daily puzzle in progress untouched. The first also seeds a checked two-player game and expects it left out. The fourth, no row for a game whose check isn't complete, passes on both as coverage. `try.spec.js` changed on purpose: an alternative with a reason no longer names the engine's move as well ("Nxg5 works too. It takes the queen on g5."), so the bubble fits beside a long name.

**Performance.** `taskset -c 0,1 node tools/polish-perf.mjs`, main then the branch, twice each (Linux WebKit, a proxy, not A16 or ProMotion). Median / p95 / max ms: 53 menu taps 2/19/28 and 2/16/18 → 3/13/16 and 2/14/20; slide frames 16/32/153 and 16/31/92 → 16/29/88 and 16/31/104; two-player move frames 16/18/37 and 16/18/29 → 16/19/25 and 16/18/25. The Puzzles tab now reads `history` when drawn: with 50 checked games (98 KB) seeded, tap to second frame on the Puzzles tab was median 81 and 76 ms on main against 84 and 75 ms on the branch (nine taps each, [puzzles-tab-probe.mjs](review/2026-12-flagship/fixes/3/puzzles-tab-probe.mjs)). The difference is within the spread between runs.

**Automated checks.** All 165 unit tests passed. Local Chromium passed 312 of 317. Three `added-old.spec.js` cases failed because a server left over from an earlier local run held their reserved port 4177; with it stopped they passed on the branch. “engine search never blocks taps (full strength, throttled CPU, move feedback on)” and “every handover … (two players, throttled CPU)”, both under Known flakes, failed in the full run and passed alone on main eb23c16 and on the branch. Local WebKit (`CI=1 --project=webkit`) passed 313 with the three standing offline exclusions skipped; “a live game upgrades from #58” failed because the run's own server was given its reserved port 4189, and passed alone on main and the branch. The e2e specs reserve 4173–4177, 4183, 4185, 4189 and 4192: a local run on another port must avoid them. No threshold, retry or skip changed.

**On the installed iPhone 14 Pro.**

- [ ] Lose or draw a game against the computer with a clear mistake, wait for the report to finish, then open Puzzles. Check **From your games** shows under the daily puzzle with the count and opponent, and doesn't push Next puzzle off the first screen.
- [ ] Tap it. Check "Practice 1 of N · unrated" above the bubble, the move list stops before your move, and the game's continuation isn't shown until **Back to …**.
- [ ] Solve it, tap Next to the end of the set, and check it returns to Puzzles. Then check Records, the puzzle rating, the daily tick and days in a row are unchanged.
- [ ] Start a daily puzzle, leave it half-way, practise one of your mistakes, and check the daily puzzle is still there to resume.
- [ ] With VoiceOver, check the row reads its name and count once, and the practice label is read before the prompt.
- [ ] At the largest Dynamic Type, check the row's text wraps without clipping and the practice label fits above the bubble.

Not tested: a real 50-game history on the phone (the probe pads the checks of one short game), VoiceOver, Dynamic Type.

## Move feedback says which move it is checking, 18 December 2026 (18 December review rank 2, [#95](https://github.com/strikeadeal/neutrochess/pull/95))

**Browser checks.** Main can't hold its check back on demand, so the main reproduction is the review's own [393-live.jpg](review/2026-12-flagship/393-live.jpg): Femi had answered 1.f3 while the feedback line was blank under "Checking…". The new tests seed Rosa after 1.e4 e5 with feedback on and play 2.Nf3 with the check delayed (a test hook, `window.__slowReview`); on main the line stays empty until the verdict, on the branch it reads "2. Nf3 · Checking…", a quick 3.Bc4 replaces it, and Nf3's late verdict lands only on its glyph in the move list, unannounced. [Before](review/2026-12-flagship/fixes/2/before/) and [after](review/2026-12-flagship/fixes/2/after/) captures (`node tools/design-fix-shots.mjs --rank=f2`, before served from the rank 1 build, which is main once [#93](https://github.com/strikeadeal/neutrochess/pull/93) merges): the live line, the verdict, and the next move; the before "live" capture shows the verdict already in, since main has no hook to delay it.

Tests in `design-review.spec.js` (“18 December rank 2”): the pending line with a quick second move and an unannounced late verdict, and the line emptying when Stockfish fails, fail on main and pass on the branch in Chromium; of the three aid combinations, "both aids" (pending line, then Undo empties it) fails on main, "bar alone" and "neither aid" pass on both as coverage.

**Coach and reply timing.** `ROUNDS=4 taskset -c 0,1 node tools/coach-probe.mjs <main> <branch>` (Linux WebKit, two CPUs: a proxy, not A16 or ProMotion), main df0a576 against this branch before its rebase onto rank 1 (rank 1 doesn't touch the live path), medians in ms, 32 rows in [timings.jsonl](review/2026-12-flagship/fixes/2/timings.jsonl):

| Measure | Main | Branch |
|---|---:|---:|
| Launch to board | 347 | 341 |
| Tap to highlight | 2 | 2 |
| Femi reply, feedback off / on | 577 / 577.5 | 577 / 576.5 |
| Neutro reply, feedback off / on | 1308 / 1454.5 | 1278.5 / 1501 |
| Verdict after the move, Femi / Neutro | 253.5 / 298 | 233.5 / 274.5 |
| Pending caption after the move | none | 0 (same frame as the move) |

In all 16 feedback trials here the verdict arrived before the reply; the review's 1,831 ms late verdict was not reproduced on this host. Neutro's reply with feedback on was about 150–220 ms slower than with it off on both builds: the coach and the opponent share two CPUs. That contention is the same on main and the branch, and the coach budget in `src/engine.js` is unchanged.

**Performance.** `taskset -c 0,1 node tools/polish-perf.mjs`, the rank 1 build then the branch, twice each (Linux WebKit, a proxy, not A16 or ProMotion). Median / p95 / max ms: 53 menu taps 2/13/15 and 2/14/16 → 2/13/15 and 2/15/19; slide frames 16/30/92 and 16/32/86 → 16/29/92 and 16/29/88; two-player move frames 16/20/38 and 16/18/37 → 16/17/37 and 16/19/36. The differences are within the spread between the two runs of each build.

**Automated checks.** All 165 unit tests passed. Local Chromium passed 312 of 313: “every handover … (two players, throttled CPU)”, listed under Known flakes, failed in the full run and passed when run alone on the rank 1 base and on the branch. Local WebKit (`CI=1 --project=webkit`) passed 310 with the three standing offline exclusions skipped. No threshold, retry or skip changed.

**On the installed iPhone 14 Pro.**

- [ ] Computer → Neutro, feedback on. Play 1.e4 and watch the line above the board: "1. e4 · Checking…" in grey, then the verdict. Note whether Neutro's reply ever lands first, and that the line still names e4 then.
- [ ] Play two moves quickly against Pip: the line names the second move; the first move's glyph appears in the move list without being read out.
- [ ] With VoiceOver, check only the verdict for the move just played is announced.
- [ ] Turn on Airplane Mode after the app is cached, play a move, and check the line doesn't stay on "Checking…" if the check fails.
- [ ] At the largest Dynamic Type the line fits without the move number clipping.

Not tested: the phone's own timing (the review's late verdict was on the phone's numbers), VoiceOver itself, and a check failing for a reason other than a stopped worker.

## Try again explains the correction, 18 December 2026 (18 December review rank 1, [#93](https://github.com/strikeadeal/neutrochess/pull/93))

**Browser checks.** Main df0a576 reproduced 393-correct.jpg: after Sam v Jo's 3…Nf6?? 4.Qxf7#, Try again at Nf6 accepts 3…g6 with "g6: that's it." while the strip still reads Nf6?? and nothing names the practice board or the reason. On the branch the bubble's first line reads "Practice · Black to move", then "Practice · 3…g6", with "That's it. It blocks the queen's path to f7." and a red arrow from h5 to f7 through g6. **Show mate** returns to the Nf6 position and plays 4.Qxf7# ("Game · 3…Nf6 4.Qxf7#", "After Nf6, White mates with Qxf7#."). **Back to 3…Nf6** ends the try at ply 6. [Before](review/2026-12-flagship/fixes/1/before/) and [after](review/2026-12-flagship/fixes/1/after/) WebKit captures at 393×852, scale 2, simulated 59/34 insets, default and 28 px root text: error, try, wrong, correct, show and back. The 28 px pairs match the default ones because the game screen's type is fixed. Retake with `node tools/design-fix-shots.mjs --rank=f1` against each served build.

Three new tests in `design-review.spec.js` (“18 December rank 1”) fail on main and pass on the branch in Chromium: the labelled correction with the block, Show mate and the return with focus and nothing saved; leaving during the replay, and the replay under reduced motion; and Show reply with no reason claimed for a wrong move. `try.spec.js` changed on purpose: an accepted capture of the queen now adds "It takes the queen on g5.", and Back first returns to 3.a3, then to the game. A punishment missing from the record (no score at the next ply) hides Show mate by construction; no test reaches that state.

**Performance.** `taskset -c 0,1 node tools/polish-perf.mjs` against main then the branch, Linux WebKit, a proxy, not A16 or ProMotion. Median / p95 / max ms: 53 menu taps 4/20/23 → 3/18/20, slide frames 16/49/165 → 16/35/112, two-player move frames 16/23/43 → 16/20/51. The change adds a label and one button's text to the status render during Try again only; the tool doesn't time Try again itself.

**Automated checks.** All 165 unit tests passed. Local Chromium passed 306 of 308. Two throttled responsiveness cases failed in the full run, “the first tap after opening Home or switching modules” and “See the board and Result answer at once”; both passed when run alone on main df0a576 and on the branch. Local WebKit (`CI=1 --project=webkit`) passed 305 with the three standing offline exclusions skipped. No threshold, retry or skip changed.

**On the installed iPhone 14 Pro.**

- [ ] Finish Sam v Jo with 3…Nf6?? 4.Qxf7#. Review → Nf6 → Try again. Check "Practice · Black to move" is readable above the prompt and the strip still shows Nf6??.
- [ ] Play g6. Check "Practice · 3…g6", the red arrow h5–f7 through g6, and that the bubble doesn't run off the panel at the largest Dynamic Type.
- [ ] Tap Show mate. Check the board goes back to Nf6, then the queen slides to f7 with the move sound. Repeat with Reduce Motion: no slide.
- [ ] Tap Back to 3…Nf6. Check the review sits on Nf6, the same board orientation, and VoiceOver focus stays on the button, now Back to game.
- [ ] With VoiceOver, hear "From the game · move 3, knight to f6, then move 4, queen takes f7, checkmate" once after Show mate.
- [ ] After all of it, check Records, the puzzle rating and the game's PGN are unchanged.

Not tested: VoiceOver itself, Dynamic Type, a record with no reply score.

## WebKit as its own CI job, 18 December 2026 ([#94](https://github.com/strikeadeal/neutrochess/pull/94))

**Browser checks.** None: no app file changed. The problem was reproduced on GitHub Actions: run 50320849804 for [#93](https://github.com/strikeadeal/neutrochess/pull/93) passed the unit tests and Chromium (15 min 53 s), then was cancelled by the job's 40-minute limit after 21 minutes of WebKit with 275 tests passed and none failed. Main's two previous runs took 37 and 38 minutes in the same single job (WebKit 19 min 16 s and 20 min 25 s).

**Automated checks.** This pull request's own run is the check: `test` (docs history, unit, Chromium) and `webkit` each finish inside 40 minutes, and `build` and `deploy` need both (on main). The suites, their retries and their thresholds are unchanged. Not tested: a WebKit failure blocking a deploy on main (it would need a red main); the `needs: [test, webkit]` line is what enforces it.

**On the installed iPhone 14 Pro.**

- [ ] Nothing to check: no app file changed, and the next deploy carries the same build as before.

## Review at 100,000 nodes, 18 December 2026 ([#91](https://github.com/strikeadeal/neutrochess/pull/91))

**Browser checks.** Compare [main 4b10c20](review/search/before/) and [the branch](review/search/after/) with `taskset -c 0,1 node tools/review-budget-shots.mjs review/search/after 4173` against each served build, changing the directory for main. Linux WebKit at 393×852, scale 2, simulated 59/34 insets and default and 28 px root text. Two CPUs are a proxy, not A16 or ProMotion. One cold run per length used the first 40 moves of the Aiko fixture and an 80-move extension with a fixed endgame. Both ran from Continue through saved scores including confirmations. The JSON rows give UCI command, last reported nodes, wall ms and engine ms. Exclude searchmoves confirmations from position statistics.

| Measure | Main | Branch |
|---|---:|---:|
| Nodes min / median / max | 6,509 / 50,030 / 50,108 | 100,000 / 100,067 / 100,174 |
| Below target at time cap | 1/242 | 0/242 |
| Search median / p95 ms | 66.5 / 93 | 124 / 159 |
| 40 / 80 moves, seconds | 8.25 / 12.68 | 12.12 / 22.14 |
| Largest timer gap, 40 / 80 moves, ms | 267 / 305 | 273 / 476 |
| Live feedback and bar median, ms | 256 | 328 |
| Aiko reply median, ms | 502 | 501 |

Five settled games per build timed 2.Nf3 from the move list changing, outside the repertoire with fixed pacing. The largest live timer gap rose from 34 to 75 ms. WebKit’s 4 ms timer probe includes scheduling delays and cannot attribute long tasks. No new main-thread search or ongoing work was added. Power, thermal behaviour and hardware timing need the phone.

**Automated checks.** All 165 unit tests passed, including the unchanged line and principle checks. The new `review-budget.spec.js` passed in Chromium and WebKit. Black’s 2…Qh4 is a live Blunder, counted once in the report and rejected when replayed in Try again. In the first local Chromium run `course-lines-old.spec.js` saw the benchmark build on its reserved port 4176. With that server stopped it passed on main and the branch. Stop the capture servers before running the full suites. See [PR checks](https://github.com/strikeadeal/neutrochess/pull/91/checks) for the full browser runs.

**Calibration.** The [fixed-game comparison](review/search/labels.csv) covers 154 moves. Reproduce with `node tools/calibrate.mjs budgets 50000 60000 65000 75000 80000 90000 100000 500000`. G2’s 24…Nf3+ expectation now checks the missed mate and exact alternative. The old expectation passed on main. Two content digests reflect the changed Italian and London lessons. No category, course or timing threshold changed.

**On the installed iPhone 14 Pro.**

- [ ] Reopen after the update, go offline and check a saved report retains its scores.
- [ ] Enable feedback and the bar. Play by touch and check the rating appears before the reply.
- [ ] With VoiceOver, compare the spoken blunder with the report and retry it.
- [ ] At large Dynamic Type read the Italian and London hints and the challenge explanation.
- [ ] Time fresh 40- and 80-move reports and check responsiveness, warmth and battery use during repeated reviews and after leaving.

## Sicilian Defence, 17 December 2026 ([#89](https://github.com/strikeadeal/neutrochess/pull/89))

**Browser checks.** The [list on main e7c0bc3](review/sicilian/before/) ends with the King’s Indian. [After](review/sicilian/after/), Sicilian Defence follows it. WebKit captures at 393×852, scale 2, simulated 59/34 insets and default and 28 px root text show the list, both ends of the course, the information sheet and the first turn of each colour. Retake with `tools/design-fix-shots.mjs --rank=sicilian` and use `--only=list` on main. At 28 px scroll down to see Play as Black. The pinned Learn button still names the next line and colour.

**Performance.** Sequential WebKit runs of `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Median / p95 / max ms from main to branch for course taps (48 → 56) were 9/20/32 → 9/14/27, detail frames 16/105/220 → 16/85/170 and information frames 16/29/67 → 16/27/48. For 53 general taps 3/32/45 → 3/21/25, slide frames 16/51/191 → 16/39/158 and move frames 16/23/101 → 16/22/48. Sample counts vary. These runs cannot establish a speed gain.

**Automated checks.** All 165 unit tests passed locally, including all six lines under the existing engine limits and a check that all six count towards completion. Eleven focused cases passed in each of Chromium and WebKit without retries. `both-colours.spec.js` plays all six in Learn and Drill. `sicilian.spec.js` opens the same game after 5…g6 as White (Yugoslav Attack) and Black (Dragon) and checks the board. `courses.spec.js` checks note fit at 393 and 375 px, the course list, progress and an unmatched report. Expectations changed for seven openings, eight courses and 61 items in Home’s total. The French replaces the Sicilian as an opening without a course. No threshold, retry or skip policy changed. [Full PR checks](https://github.com/strikeadeal/neutrochess/pull/89/checks).

**Local timing failures.** The local Chromium run passed 297 of 302 cases before the two report cases were added. Both engine search checks, Courses, two-player handover and puzzles missed timing limits. All five also failed on unchanged e7c0bc3 across two runs. Main passed 8 of 18 responsiveness checks, including search without feedback. Running just the five on main and then the branch, both passed only puzzles. For Courses the original branch run had a 79 ms worst response and 284 ms longest gap, main 153 and 482 ms (limits 100 and 250 ms). The [first PR run](https://github.com/strikeadeal/neutrochess/actions/runs/49968537100) passed the full Chromium step with both report cases.

**On the installed iPhone 14 Pro.** These checks still need the phone.

- [ ] Update with existing courses learnt. Check their ticks and review dates, then find Sicilian Defence with six unlearnt lines.
- [ ] Increase Dynamic Type. Scroll past the three White attacks and tap Najdorf. Check Black is at the bottom and White plays e4 for you.
- [ ] With VoiceOver, check the line and colour in the list and on the board. Open Read and return to the same turn.
- [ ] Close during a Sicilian drill. Reopen offline and check the same variation, side and moves resume.

## Both colours in each opening, 16 December 2026 ([#88](https://github.com/strikeadeal/neutrochess/pull/88))

**Browser checks.** Main 9c570bc has no White King’s Indian drill. [Before and after](review/both-colours/) show Home, the list, the top and bottom of the course and both drill colours. The earlier White drill is the Italian. `tools/both-colours-shots.mjs` uses WebKit at 393×852, scale 2, simulated 59/34 insets and default and 28 px root text. An early capture cut off “Classical: Bayonet Attack” and said only the first four lines were learnt. The retake shows “Bayonet Attack” and “6 of 8 lines learnt. 2 new lines to learn.” The line row, Home and the player panel name the colour. Whether a player always notices a change of colour needs the phone.

**Performance.** Sequential WebKit runs of `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Median / p95 / max ms from main to branch for 48 course taps 13/46/79 → 10/21/46, detail frames 17/252/371 → 16/166/402 and information frames 17/61/109 → 16/46/132. For 53 general taps 5/38/67 → 4/48/51, slide frames 17/148/449 → 17/85/368 and move frames 17/49/206 → 16/30/151. Other browser tests ran on the host during both measurements. The frame stalls and variable sample counts make this unsuitable for a speed claim.

**Automated checks.** All 164 unit tests passed locally, including the unchanged Stockfish limits, bad-move controls and a digest of all 36 existing lines. All 15 new cases in `both-colours.spec.js` passed in Chromium and WebKit. They play every new line in Learn and Drill, check each turn and orientation, a White report link, the previous six-line finish and a mixed queue. The content tests advance the scripted delay on a test clock. Timing checks use real time. WebKit disconnects after reloading as in `courses.spec.js`, Chromium before. Both browsers fitted all notes at 393 and 375 px. Existing expectations changed for eight lines, the resulting new counts, colour labels, learnt totals and the Black Italian report destination. No threshold, retry or skip policy changed. [Full PR checks](https://github.com/strikeadeal/neutrochess/pull/88/checks) cover 296 cases per browser including the standing WebKit offline exclusions.

**Baseline.** The [documentation-only run](https://github.com/strikeadeal/neutrochess/actions/runs/49914124805) failed the puzzle picker’s rating below 600 assertion. On unchanged main the isolated test passed normally but failed with `Math.random` fixed at 0.99609375, which selects rating 600 from 128 candidates. No puzzle code or test changed.

**Local suite limits.** Running the two full Playwright commands together on a two-CPU quota was a test setup error. Chromium alone reported 284 passes and 12 responsiveness failures. The two suites also staged conflicting service-worker versions in the same build directory (expected feedc0de99, saw v2test0001). The sibling Story test passed on main and all ten Chromium offline cases passed separately on the branch. A WebKit SE Black hit test logged “Load failed”, passed on its existing retry and passed separately on main.

With other browser work still running, the 18 throttled Chromium responsiveness checks passed 5/18 on main and 5/18 on the branch, with different failures. For Courses, main’s worst response was 151 ms and longest gap 248 ms, the branch’s 78 ms and 502 ms. The limits remain 100 and 250 ms. [GitHub’s sequential run](https://github.com/strikeadeal/neutrochess/actions/runs/49917715882) passed the full Chromium step on the same app and tests. Use the PR checks for the final isolated runs.

**On the installed iPhone 14 Pro.**

- [ ] Update an install with six King’s Indian lines learnt. Check the tick when nothing is due, two new White lines and the existing review dates.
- [ ] Increase Dynamic Type. Scroll from Play as Black to Play as White. Tap Makogonov, read the notes and finish a clean drill with White at the bottom.
- [ ] With VoiceOver, check the variation and colour on Home and at a change of colour in a drill. Confirm the spoken move belongs to the side at the bottom.
- [ ] Open a White game report after the Classical King’s Indian. Check that From your game is visible on the White line. Leave halfway through a drill and reopen offline to the same board and turn.

## Readable opening notes and spoken moves, 16 December 2026 (design review rank 5, [#87](https://github.com/strikeadeal/neutrochess/pull/87))

**Browser checks.** Main 17e99da kept See the board at 12 px, Import at 16 px and the opening note at 14 px with a 28 px root. Its Petrov drill announced “Against 2knight to f6”. [Before and after](review/2026-12-design/fixes/5/teaching/) show WebKit at 393×852, scale 2, simulated 59/34 insets, default and 28 px root. At large text the shortcut is 22 px and the input and reader are 28 px. Shots 03 and 04 show the same position after …d6. Shot 05 uses a later position to check the end of a longer explanation. The earlier build stays on the board because it has no Read button.

**Performance.** Sequential WebKit runs of `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Median / p95 / max ms from main to fix for 53 taps 2/18/21 → 2/16/16, slide frames 16/37/108 → 16/31/102, move frames 16/19/62 → 16/20/33. Course taps 7/12/16 → 7/12/15, detail frames 16/81/246 → 16/90/199, information frames 16/24/100 → 16/27/36. The higher p95 for the course transitions warrants a phone check. These timings sample navigation, not the new reader directly.

**Automated checks.** All 163 unit tests passed. The four initial teaching cases in `design-review.spec.js` failed on main in both browsers. A fifth checks a paused reply and a hidden drill answer. The first reading sample fitted without scrolling, so the scroll check uses the longer history after 6…Nc6. All eight selected checks per browser passed in Chromium and WebKit without retries, including the SE result card, every opening note fitting the board strip and the six large-text opening overviews. `speech.test.mjs` covers both sides, captures, checks, promotion, castling, unnumbered moves and squares in prose. [Full PR checks](https://github.com/strikeadeal/neutrochess/pull/87/checks) cover 281 cases per browser including the standing WebKit offline exclusions.

**On the installed iPhone 14 Pro.**

- [ ] Increase Dynamic Type. Finish a game, read See the board and tap it. Open Import, paste a long PGN and check scrolling and both actions with the keyboard open and closed.
- [ ] Learn Italian Game → Petrov. After …d6 open Read. Check the reply and suggested move separately. Later, scroll to the last earlier move and close. Check the same board, arrow and turn.
- [ ] With VoiceOver, finish the Petrov drill. Listen for “On move two, Black plays knight to f6”. Open Read and check each paragraph is read once. Close should return to Read. Browser checks inspect text and focus only.
- [ ] In Airplane Mode after installation, open Read just after a drill move with a note. Check the reply waits until Close. With Reduce Motion on, check the sheet opens without sliding.
- [ ] With an update waiting during a line, close Read and resume. Check the update preserves progress. The keyboard, installed update and iOS speech were not tested on a device.

## Promotion stays on its position, 16 December 2026 (design review rank 4, [#86](https://github.com/strikeadeal/neutrochess/pull/86))

**Browser checks.** Main 85e5667 reproduced the review in Two players. After 1.h7 c6, opening promotion and tapping Previous or h7 in the notation showed a pawn back on c7. Choosing a queen still won. See the board left the pawn on h7. [Before and after](review/2026-12-design/fixes/4/promotion/) show the four steps in WebKit at 393×852, scale 2, simulated 59/34 insets and both default and 28 px root text. The same taps now leave c6 current. The final board shows the queen on h8 and Black in mate.

**Performance.** Sequential WebKit runs of `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Median / p95 / max ms from main to fix for 53 taps 2/15/16 → 2/22/89, slide frames 16/40/164 → 16/34/116, move frames 16/18/194 → 16/22/34. Course taps 7/13/112 → 8/13/38, detail frames 16/85/157 → 16/89/179 and information frames 16/25/87 → 16/25/70. The higher tap maximum warrants a phone check. This general comparison cannot attribute that change to promotion.

**Automated checks.** All 161 unit tests passed. The first three new cases in `design-review.spec.js` failed on main in Chromium and WebKit. They cover conflicting taps, drag, keyboard cancellation, focus, Black choosing a knight and a simulated page return. A fourth checks a replaced save before its storage event. An intermediate build let the mouse take focus from the queen, so Tab followed by Enter chose the wrong piece. Preventing the opening press from taking focus fixed both browsers. The two piece selectors in `board.spec.js` now target the four promotion pieces separately from Cancel. All 14 promotion checks per browser passed locally without retries, including every file both ways round, the opening tap, the VoiceOver-style keyboard path, puzzles and responsiveness. [Full PR checks](https://github.com/strikeadeal/neutrochess/pull/86/checks) cover 276 cases per browser including the standing WebKit offline exclusions.

**On the installed iPhone 14 Pro.**

- [ ] In Two players import `k7/ppp5/7P/8/8/8/8/4K3 w - - 0 1`. Play h7 and …c6. Tap h7 then h8 once. Check that the column waits for another tap. Try Previous, the h7 notation, Options and Undo. Choose queen, then See the board. Check h8 and c6.
- [ ] With VoiceOver, drag or select a pawn to promote. Reach the four pieces and Cancel without reaching the move list. Check focus on the pawn after Cancel and on the new piece after selection.
- [ ] At large Dynamic Type with the board flipped, check Cancel clears the column and all four pieces remain reachable. Try a knight.
- [ ] Offline, background the picker and return. Check that the same position still accepts a choice. After a full relaunch, check the unplayed pawn remains.
- [ ] With an update waiting, check that promotion completes before a reload. Actual iOS suspension, updates during promotion and VoiceOver speech were not tested in the browser runs.

## Puzzle scoring, 16 December 2026 (design review rank 3, [#85](https://github.com/strikeadeal/neutrochess/pull/85))

**Browser checks.** Main 4b68cda replaced a hinted puzzle without warning, also from the daily row with a computer game open. Completing the line after a mistake paired “Solved” with a loss. [Before and after](review/2026-12-design/fixes/3/scoring/) show Next, daily replacement, a piece hint, a nudge, a repeat, the rules and a recovered miss. Playwright WebKit at 393×852, scale 2, simulated 59/34 insets, default and 28 px root. The seeded mate keeps the board constant for the finishes. The new sheet leaves 14 px between choices and the board keeps its width.

**Performance.** Sequential WebKit runs of `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Median / p95 / max ms from main to fix for 53 taps 2/16/21 → 3/14/22, slide frames 16/34/152 → 16/29/94 and move frames 16/19/40 → 16/21/46. Course taps 7/11/14 → 7/12/38, detail frames 16/88/186 → 16/84/130, information frames 16/25/52 → 16/25/46. This samples general interaction, including a higher course tap maximum in this run. It does not measure the new sheet directly.

**Automated checks.** All 161 unit tests passed. The local selection passed 9/9 in each of Chromium and WebKit without retries, including failure to load the set. The three new `design-review.spec.js` cases failed on main in Chromium and WebKit. They check a nudge through Home and relaunch, focus, two rapid confirmations, daily replacement and a wrong move followed by a solve. The finish expectations in `puzzles.spec.js` now distinguish a first miss, half credit and practice. In `offline.spec.js` the update waits through Next until confirmation. No thresholds, retries or exclusions changed. [Full PR checks](https://github.com/strikeadeal/neutrochess/pull/85/checks) cover 272 cases per browser including the standing WebKit offline exclusions.

**On the installed iPhone 14 Pro.**

- [ ] Take a nudge, go Home, resume and tap Next. Keep playing returns to the same position. Quit and reopen. Confirm once and check that a single miss counts.
- [ ] With VoiceOver, open the daily puzzle over an attempted puzzle. Hear the consequence, reach Keep playing first and dismiss back to the daily row. Finish after a mistake and hear both the solve and first miss.
- [ ] At large Dynamic Type, read the expanded rules, both choices and the full rating change after a piece hint. Check the capture row and board edges.
- [ ] In Airplane Mode after installation, skip an untouched puzzle, solve with a nudge and retry. Check half credit, then unrated practice.
- [ ] With an update waiting during a puzzle, make a correct move and tap Next. Check that the new version opens on the replacement only after confirmation.

## Match continuity, 16 December 2026 (review rank 2, [#84](https://github.com/strikeadeal/neutrochess/pull/84))

**Browser checks.** [Main 732b036 and the fix](review/2026-12-design/fixes/2/match/) show 15 states in WebKit at 393×852 with simulated 59/34 insets, scale 2 and both 17 and 28 px roots. Main reproduced the warm surround of IMG_8315 and IMG_8316. Compare the navy behind both seats, the brass edge on Christopher after 1.e4, and review with neither seat marked. Check the late endgame against the opening for capture space. The clips show a normal handover and a reduced-motion handover followed by Options and Home. The original zero-move review keeps its own before and after directories.

**Performance.** Sequential WebKit 26.6 runs of `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Median / p95 / max ms from main to fix for 53 taps 2/16/16 → 2/17/18, slide frames 16/39/91 → 16/36/128 and move frames 16/22/53 → 16/21/69. Course taps 8/13/16 → 7/12/14, detail frames 16/87/173 → 16/90/153, information frames 16/25/70 → 16/25/40. Higher move and slide maxima warrant a phone check. One comparison does not establish cause.

**Automated checks.** All 161 unit tests passed. The two new `design-review.spec.js` cases failed on main in both browsers. The surround differed from Home and Two players had no mode label. Both pass here, including the 393 px board, flip, return from review and fixed-board handover. The local selection passed 7/7 in each of Chromium and WebKit without retries, including capture fit and Try again at large text. [PR checks](https://github.com/strikeadeal/neutrochess/pull/84/checks) run the full suites of 269 cases per browser including the usual WebKit offline exclusions. No saved data changes.

**On the installed iPhone 14 Pro.**

- [ ] Launch offline after the update. Compare the top and bottom edges of Home, the board, Options, Settings, Records and Italian Game. Check for flashes or uncovered insets.
- [ ] Play as Black against Femi with all aids off, then on. Flip, step back and return. Check king colour and the turn marker, and that the position stays steady as messages arrive.
- [ ] Try long names and full capture rows at large Dynamic Type. Check VoiceOver reads the right player and colour after handover.
- [ ] Interrupt a board turn, then repeat with Reduce Motion. Check the first tap after Options and a quick sequence of captures.
- [ ] Compare Story, a puzzle, a drill and a middlegame exercise. Read the task and reach every action above the home indicator.

## Square contrast, 16 December 2026 (design review rank 1, [#83](https://github.com/strikeadeal/neutrochess/pull/83))

**Browser checks.** Main f170f92 reproduced the faint a1 file and knight targets. [Before and after](review/2026-12-design/fixes/1/) cover a1, b1, Qh5 attacking f7 and h8 from Black’s side after 1.h4, on all three boards. WebKit at 393×852 with 59/34 insets, scale 2 and 17 and 28 px roots. The edge labels sit 1 px further out. The dark ink remains visible on amber, the dots have pale rims and the occupied corners have two bands.

Estimated contrast to one, rounded sRGB blends and WCAG luminance as in REVIEW.md. The ink on its solid backing measures 17.87. Values exclude antialiasing and the display.

| Dark square | Last move, before → after | Selected, before → after | Dot core against square, before → after |
|---|---|---|---|
| Sage | 2.92 → 6.37 | 2.30 → 8.07 | 1.74 → 3.62 |
| Walnut | 2.76 → 6.74 | 2.21 → 8.40 | 1.77 → 3.90 |
| Slate | 2.87 → 6.47 | 2.29 → 8.11 | 1.77 → 3.78 |

**Performance.** WebKit 26.6, `taskset -c 0,1 node tools/polish-perf.mjs`, a proxy, not A16 or ProMotion. Sequential runs after captures finished. Median / p95 / max ms on main → fix for 53 taps 2/14/35 → 3/22/24, slide intervals 16/38/257 → 16/38/159, move intervals 16/20/123 → 16/21/42. The higher tap p95 deserves checking on the phone. One pair of runs cannot establish cause. No input code changed.

**Automated checks.** All 161 unit tests passed. Three new square contrast cases in `design-review.spec.js` failed at selected a1 on main in Chromium and WebKit. All six passed on the fix without retries, including the last move, knight dot, capture edge and a Plan mark over a5. [PR checks](https://github.com/strikeadeal/neutrochess/pull/83/checks) cover the full suites of 267 cases per browser including the usual WebKit offline exclusions. No threshold or retry policy changed. No saved data changes.

**On the installed iPhone 14 Pro.**

- [ ] Select a1, then b1 on Sage, Walnut and Slate in daylight. Read both corner labels and both knight targets. Flip and check the files beside the rook bases.
- [ ] Play 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6. Select the queen and compare f7 with empty targets. Turn Show legal moves off and confirm both disappear.
- [ ] Check a marked edge square, a checked king, a hint and a drag at large Dynamic Type. Verify VoiceOver square names and double-tap moves.
- [ ] Accept the update, resume offline and try fast taps and a two-player handover. Check for a delayed first response or a board shift.

## An "i" page for each opening course, 16 December 2026 ([#81](https://github.com/strikeadeal/neutrochess/pull/81))

**Browser checks.** [Each opening's course screen, its page and the page's end](review/course-info/) compare main `8b66733` with this change in WebKit at 393×852, scale 2, simulated 59/34 px safe areas, default and 28 px root text, with Middlegame Principles' screen, which has no "i". Main's course screens have no "i" and are otherwise the same. All three cases of the new `course-info.spec.js` failed on main in Chromium: the "i" named "About the Italian Game" wasn't found, and clicking it timed out. They pass here in Chromium and WebKit: each of the six pages opens by that name, with focus on its title, four `h3`s in order and three numbered principles. Close and Escape return focus to the "i", and a tap on the scrim also closes it, each with the course at the same scroll position. Over a Caro-Kann drill at move 5 the Continue label, the drill and every storage key stay the same. At 28 px with reduced motion every page opens without a transition, nothing is clipped at its top or end, and Close ends at or above 818 px, clear of the home indicator. The first captures split "3…Nf6" after its ellipsis and "h-pawn" at its hyphen at large text. Both now stay on one line. The Courses dead-button check in `responsive.spec.js` now taps the "i" and Close. In throttled Chromium they answered in 20 and 10 ms, worst input delay 7.6 ms, and the course took the next tap at once.

**Content checks.** The new unit test in `test/courses.test.mjs` passes. It checks the four parts, exactly three principles, two or three themes and at most 350 words (252–320 here). It checks that every move written in notation is played by that course's lines, by the right side and, if numbered, at that move. Its control fails on five moves the lines don't play. Bare squares and pawn moves ("f7", "c3 and d4") aren't machine-checked. A scratch script played the lines with the rules core and checked 78 position claims, all of which hold (pins, guarded and attacked squares, isolated and doubled pawns, open files, material). Two plans past a line's end were checked with Stockfish at the course test's settings. After the Sämisch line White's best is 9.e4 and …Ba6 is Good. After the 4.Qc2 line White's best is 9.Bf4 and …Ba6 is Excellent. Re-reading every claim against the lines found four overstatements before the PR, all rewritten: two Italian claims about "the 4.d3 lines" held for one line, the Caro-Kann's "…c5" can't apply to the Exchange, and two Nimzo-Indian claims said "doubles" where the 4.Qc2 line doesn't. The PR lists every claim and its check.

**Automated checks.** All 161 unit tests passed. The full local Chromium run passed 264 of 264. The full local WebKit run (`CI=1`, one retry allowed) passed 261, none flaky, and skipped the 3 offline-reload cases Playwright WebKit can't emulate. Its Courses dead-button check answered the "i" in 10 ms and Close in 5 ms. No threshold, retry or existing expectation changed. No saved data changes.

**Timing.** Linux WebKit on two CPUs (`taskset -c 0,1`, `tools/polish-perf.mjs`, a proxy, not A16 or ProMotion). Milliseconds, median / p95 / maximum, two runs each. The course series (new) taps each opening's row and Back, and the "i" and Close where the build has them. Its frames for the "i" and Close are counted apart, so course frames compare like with like.

| Measurement | Main | "i" page |
|---|---:|---:|
| 53 taps | 2 / 12 / 12 · 2 / 11 / 14 | 2 / 13 / 14 · 2 / 11 / 15 |
| Slide frame intervals | 16 / 24 / 78 · 16 / 23 / 69 | 16 / 25 / 81 · 16 / 22 / 76 |
| Move frame intervals | 16 / 17 / 24 · 16 / 17 / 25 | 16 / 17 / 21 · 16 / 17 / 22 |
| Course taps (24 on main, 48 here) | 7 / 8 / 9 · 7 / 7 / 8 | 6 / 8 / 9 · 6 / 8 / 10 |
| Course row and Back frame intervals | 16 / 67 / 89 · 16 / 61 / 83 | 16 / 67 / 87 · 16 / 61 / 82 |
| "i" and Close frame intervals | none | 16 / 22 / 28 · 16 / 23 / 28 |

Opening a course screen has a p95 of 61–67 ms on both builds. The sheet's own frames stay near 16 ms.

**On the installed iPhone 14 Pro.** Not tested on the phone: touch, VoiceOver, Dynamic Type, Reduce Motion, offline and the update below.

- [ ] Open the updated app, then Courses → Italian Game. Check the "i" sits quietly at the right of the Back row, and a tap near its edge still opens the page.
- [ ] Scroll the Nimzo-Indian's screen halfway, open the "i", scroll to Middlegame themes and tap Close. Check the course is where you left it and a line answers the next tap at once.
- [ ] Leave a Caro-Kann drill partway, go Home and open the course. Open and close the page, then Continue. Check the drill resumes at the same move.
- [ ] With VoiceOver, swipe from Back: hear the title, then "About the Caro-Kann Defence, button". Open it: hear the title, the four headings, and the principles as a list of 3. Close returns to the "i".
- [ ] With large Dynamic Type, open each page and scroll to the end. Check nothing is cut off, no move splits after its ellipsis, and Close clears the home indicator.
- [ ] With Reduce Motion on, open and close a page. Check there is no slide.
- [ ] After an online launch, reopen in aeroplane mode and open each page. Check the text is all there.
- [ ] Open Middlegame Principles. Check it has no "i".

Not tested: whether the pages are clear to a beginner-to-club player, and the reading time ("a couple of minutes" is an estimate at about 200 words a minute). VoiceOver itself wasn't run; Playwright checked the accessible names, headings and list roles.

## A colour for each mode, 15 December 2026 ([#80](https://github.com/strikeadeal/neutrochess/pull/80))

**Browser checks.** [Six tabs and 16 Home states](review/mode-colours/) compare main `cddaa81` with the five colours at 393×852, scale 2, simulated 59/34 px safe areas, default and 28 px root text. On main, the new `mode-colours.spec.js` failed in Chromium on the inactive Computer icon (grey). The icon now stays coral. A violet game beside a coral start distinguishes resuming Two players from starting against the computer. The minimum calculated contrast across the five solid palettes was 7.80:1 on the bar, 5.87:1 for accent on shade, 8.12:1 for pinned text and 3.96:1 for the table edge against its shade. These figures exclude the illustration pixels and phone display conditions.

**Automated checks.** All 160 unit tests passed. The focused run passed 12 cases in Chromium and the same 12 in WebKit. `mode-colours.spec.js` checks each palette through the interface and the shared game slot. `open-tables.spec.js` includes puzzle failure, reviews and four concurrent saves. `table-modes.spec.js` checks layout and unchanged saves. Two expectations changed on purpose. `design-review.spec.js` now expects five distinct mode icons, neutral inactive labels and one outlined selection. The keyboard check in `home.spec.js` expects the dark coral Computer choice and keeps the separate ivory focus ring. No timing threshold or retry policy changed. No saved data changes.

The full local Chromium run passed 255 of 261 cases. The navigation check expected “Continue vs Aiko” while the game was still before move one (“Play Aiko”). It passed unchanged on main and the branch in isolation. Module switching recorded a 266.7 ms gap against 250 ms and Import took 52 ms against 50 ms. Both passed on main and the branch on the comparison run.

Three other throttled checks missed their limits on both builds. Engine response was 102.4 ms and returning from Courses took 311.6 ms here against a 100 ms limit. On the first comparison main passed both, while the branch recorded 101.4 ms on engine response and a 315.8 ms Courses gap. Two alternating runs then measured 114.5 and 117.5 ms for engine response on main against 79.7 and 85.7 ms here. Courses passed twice on main and once here, then took 133.3 ms here. Four further Courses runs per build gave 82–114.3 ms on main and 72.4–98.1 ms here. Two-player handover frames had a 33.3 ms p95 against 17.5 ms, then 33.4 ms on main and 50 ms here. GitHub's Chromium job passed on `087ac32`. These variations limit conclusions about phone performance.

**Timing.** Linux WebKit on two CPUs (`taskset -c 0,1`, `tools/polish-perf.mjs`, a proxy, not A16 or ProMotion). Milliseconds, median / p95 / maximum.

| Measurement | Main | Mode colours |
|---|---:|---:|
| 53 taps | 3 / 23 / 38 | 3 / 20 / 30 |
| Slide frame intervals | 16 / 33 / 185 | 16 / 33 / 174 |
| Move frame intervals | 16 / 20 / 42 | 16 / 21 / 33 |

Across nine launches on the same two CPUs, `tools/direction-perf.mjs` recorded a median 353 ms until Records was exposed to touch on main and 364 ms here. Median first response was 5 ms on both builds. After returning from a game the medians were 8 and 9 ms respectively. The first-tap and idle check in `responsive.spec.js` also passed in both browsers. Its first Records tap after returning answered in 32 ms in throttled Chromium and 9 ms in WebKit.

**On the installed iPhone 14 Pro.** Physical display, touch, VoiceOver, Dynamic Type and the installed update remain untested.

- [ ] Open the updated app with a saved game. Confirm the position and settings survive the update.
- [ ] Leave a two-player game after one move. Check the violet game and coral New game side by side. Tap New game, cancel replacement, then resume the same position.
- [ ] Tap each tab immediately after returning Home. Check the icon matches the set-up and action, with only one outline. Check contrast in daylight.
- [ ] With VoiceOver, hear each tab name and selected state, then the saved game and its move. Double-tap to resume.
- [ ] With large Dynamic Type, scroll to the last row in each set-up. Check the action, bar and home indicator leave it reachable.
- [ ] After an online launch, reopen in aeroplane mode. Check the five colours, illustrated headers and saved positions remain available.

## Open tables across the five modes and tab bar, 15 December 2026 (includes design review rank 15, [#79](https://github.com/strikeadeal/neutrochess/pull/79))

**Browser checks.** [All six tabs beside IMG_8267–8272](review/table-modes/) and [empty seats](review/2026-12-design/fixes/15/) compare main `5160a9b` with this change at 393×852, scale 2, simulated 59/34 px safe areas, default and 28 px root text. Main reproduced the isolated v and single paragraph in IMG_8269. The two fields now sit side by side and stack at large text. The handover has its own line. The six labelled tabs keep the same positions. Import and The Ladder keep their one-tap routes.

**Automated checks.** All 160 unit tests passed. The new `table-modes.spec.js` and rank 15 case in `design-review.spec.js` failed as expected on main in Chromium (missing selection outline, floating v). Both passed in Chromium and WebKit alongside the Computer import check (eight passes). An earlier run flagged three compact switch descriptions in 1 px boxes in both browsers. The descriptions now stay within the labels and are visually hidden at normal size. The existing checks for tab icons, large text at SE and 393, and immediate taps and idle Home in `responsive.spec.js` passed in both browsers. No timing thresholds, retries, existing expectations or game logic changed. No saved data changes.

The full local Chromium run passed 255 of 257 cases. The keyboard check passed on main and caught the new palette changing the ivory focus outline. The corrected build keeps the root focus colour and original selection fill. The unchanged test passed in Chromium and WebKit. The throttled two-player handover check recorded 102 ms input delay against 100 ms. On the follow-up run it missed the 17.5 ms frame budget with a 33.3 ms p95, also 33.3 ms on main. WebKit passed its handover check.

GitHub's first Chromium run also found Import's title 12 px below the permitted limit with IMG_8268's extra line breaks. The same check passed on main and the first build locally. The shorter Computer header and smaller gaps moved the title up 38 px in the local comparison. A new 17 px case adds the beaten key and missed the limit on main by 4 px. It passed on the corrected build in both browsers alongside the original check, keyboard path and six-tab tests (10 passes).

**Timing.** Linux WebKit on two CPUs (`taskset -c 0,1`, `tools/polish-perf.mjs`, a proxy, not A16 or ProMotion). Milliseconds, median / p95 / maximum.

| Measurement | Main | Five modes |
|---|---:|---:|
| 53 taps | 2 / 16 / 20 | 2 / 16 / 20 |
| Slide frame intervals | 16 / 29 / 113 | 16 / 33 / 168 |
| Move frame intervals | 16 / 19 / 33 | 16 / 19 / 69 |

**On the installed iPhone 14 Pro**

- [ ] Open the updated app and switch through all six tabs. Check one outlined icon, the Home update dot when available and clearance from the home indicator.
- [ ] Tap each module's controls immediately after switching. Return via Options → Home and check Records answers at once.
- [ ] Use VoiceOver to select tabs. Check the title, Computer switch explanations, name labels, first mover and due counts. The pictures should stay silent.
- [ ] Set large Dynamic Type. Check that both names are editable, the full puzzle rating and counts fit, and the final course and Import scroll above Play.
- [ ] Turn on Reduce Motion and move between the board and Home. Check the first tap and the absence of a slide.
- [ ] Relaunch in Airplane Mode after the update. Check all four scenes and return to the same saved positions.


## Open tables on Home, 14 December 2026 ([#78](https://github.com/strikeadeal/neutrochess/pull/78))

**Browser checks.** [Before and after, IMG_8267 and tap counts](review/open-tables/) cover 13 states at default and 28 px root text, including the ends of scrolling screens (81 WebKit captures at 393×852, scale 2, 59/34 px safe areas). In the four-save example the daily puzzle, New game and the progress totals now fit above the tabs. With large text the tables stack. The actions take the same number of taps as main. In Chromium and WebKit, `open-tables.spec.js` checked ordering, targets, prefix labels, the review count, unchanged saves, two-player resume and puzzle retry. Focused cases in `home.spec.js`, `design-review.spec.js` and `nav.spec.js` checked first launch, all four returns, the last game, mixed headings, another tab's save, replacement and reflow. Both first-tap checks in `responsive.spec.js` passed, including idle Home.

**Timing.** Linux WebKit on two CPUs (`taskset -c 0,1`, a proxy, not A16 or ProMotion), main `aeeda6f` then Open tables. In nine fresh contexts per build, `tools/direction-perf.mjs` measured the first frame where Records received a hit at its centre, then the time from click timestamp to the open Records panel in the DOM. Sound and service workers were off. Times in ms, median / maximum.

| Measurement | Main | Open tables |
|---|---:|---:|
| Navigation to first tappable frame | 346 / 454 | 334 / 478 |
| First Records tap on launch | 4 / 11 | 5 / 9 |
| First Records tap after Options → Home | 7 / 10 | 9 / 11 |

In `tools/polish-perf.mjs` the 53 mixed taps took 2 / 8 / 12 ms on main and 3 / 13 / 15 ms after (median / p95 / maximum). Slide frame intervals were 16 / 27 / 87 and 16 / 32 / 113 ms. Move intervals were 16 / 22 / 53 and 16 / 21 / 43 ms. The longer slide tail needs checking on the phone. Rank 13's transition is unchanged.

**Automated checks.** 160 unit tests passed. Two focused runs passed 14 Chromium and 13 WebKit checks. Chromium decoded the four backgrounds offline. The existing WebKit offline reload skip remains because Playwright cannot emulate it there. The new retry check first expected “Puzzle” in both browsers. The daily opened correctly with “Puzzle of the day”, so the assertion now checks that title. Existing Home assertions changed only for names beginning with the visible title and New game following the gallery. No threshold or retry policy changed. No saved data changes.

The local Chromium suite passed 251 of 254 on its first run. On main the navigation check passed with the old hidden label. The updated check now covers both the visible “Continue vs Aiko” title and its matching hidden label. Story's result → ladder took 117 ms against a 100 ms limit (37 ms on main). Two-player handover recorded a 61 ms task. Main also missed that check with 131.5 ms input delay and a 73 ms task. All three passed together on the branch on a separate run (79 ms to the ladder and no long tasks in turns).

Local WebKit passed 251 distinct cases across the run and follow-up checks, with three existing offline reload skips. A workspace restart interrupted the run after 31 cases. The remaining 223 ran in two batches. A Pro Max board check logged a Stockfish access error once and passed on its existing retry and on main. In `home.spec.js` Pip sometimes replied before the first assertion saw “Move 1 · Pip to move”. The card already said “Move 2 · Your move” on both attempts on B and once on main. The same test passed unchanged on main's retry and in isolation on B.

**On the installed iPhone 14 Pro**

- [ ] Open from the Home Screen after the update. Check the old game, colour, opponent and feedback survive.
- [ ] Return through Options → Home and tap Records immediately. Check the entrance, response and bar with Reduce Motion both off and on.
- [ ] With several activities saved, return to each position in one tap. Cancel New game and check the previous moves remain.
- [ ] Use VoiceOver headings with live, finished and mixed activities. Check In progress, Last game and Recent activity, then swipe through the buttons in row order.
- [ ] Raise Dynamic Type. Scroll to the end and back, checking long names, all reviews, the island and the home indicator.
- [ ] Relaunch in Airplane Mode after the updated cache installs. Check all four scenes, resume and play the daily.

## Home directions, 14 December 2026 ([#77](https://github.com/strikeadeal/neutrochess/pull/77))

**Browser checks.** [Comparison, tap counts, timing and 56 captures](review/home-directions/COMPARISON.md) against main `6a28919`. Playwright WebKit, 393×852, 59/34 pt insets, default text. Each prototype and main passed a separate walkthrough of all four resumes, replacement cancellation, the six tabs and both header tools. Across 13 states per prototype at default and 28 px root, the probe found no horizontal scroll, undersized Home hub buttons or visible action titles missing at the start of accessible names. It checked DOM attributes and dimensions, not speech.

With WebKit on two CPUs (`taskset -c 0,1`, a proxy, not A16 or ProMotion), median time to the first frame that could receive a Records tap was 324 ms on main, 320 ms on A, 364 ms on B and 331 ms on C. After returning from a game, the same tap took 7, 11, 8 and 7 ms respectively to open Records in the DOM. See the linked comparison for methods and ranges.

**Automated checks.** 160 unit tests passed. The first run of the Home tap check on unchanged main overlapped the suite and captures. Chromium exceeded the 100 ms answer budget at 190 ms. The local full run stopped after 85 Chromium passes to isolate timings. On isolated runs, the first-tap and idle check in `responsive.spec.js` passed on each of main, A, B and C in Chromium and WebKit (8 passes). No thresholds or retry settings changed. The full browser suites run on the docs PR. No app change or rank fix ships. No saved data changes.

**On the installed iPhone 14 Pro**

The three branches are outside the Pages deployment. These checks need a build of the chosen direction.

- [ ] Return via Options → Home and tap Records immediately. Check the first tap opens it and the last control scrolls clear of the bar.
- [ ] With VoiceOver, visit the saved region with live, finished and mixed saves. Check the heading and the start of each button name against its label.
- [ ] Increase Dynamic Type and turn on Reduce Motion. Reach all four saves, the new game and each tab.
- [ ] Update online with a game saved. Reopen offline, resume each activity and cancel replacing the game. Confirm the original position remains.

## Takebacks against the computer, 14 December 2026 ([#76](https://github.com/strikeadeal/neutrochess/pull/76))

**Browser checks.** Chromium and Linux WebKit passed `takebacks.spec.js` and `takebacks-old.spec.js`. Takebacks started on. Switching off survived reload, kept Hint available and blocked Undo even through a direct click event and after resignation. Switching back on left the resumed game alone and allowed Undo in the rematch. Games from before the switch kept Undo. The previous app refused to overwrite a game with Takebacks off. Both Computer layout checks in `design-review.spec.js` passed. See [before and after](review/takebacks/) at 393×852 with simulated insets and normal and 28 px text.

The first timing runs caught a failure returning from Two players. The shared colour picker now moves back before the switch group, covered by the Computer → 2 players → Computer check. With WebKit on two CPUs (`taskset -c 0,1`, `tools/polish-perf.mjs`, a proxy, not A16 or ProMotion), median/p95 in ms on main `494d2d4` and this branch were 2/10 and 2/10 for 53 taps, 16/30 and 16/32 for slide frames, and 16/19 and 16/19 for move frames.

**Automated checks.** All 160 unit tests passed. The focused Playwright run passed 12/12 checks, six per browser including the two-player PGN check. No threshold or retry policy changed.

**On the installed iPhone 14 Pro**

- [ ] Open online to pick up the update. Resume a computer game started before the update and check Undo still works after a move.
- [ ] In Computer, turn Takebacks off by tapping its label. Start a game and play a move. Hint should work and Undo should be absent.
- [ ] In Airplane Mode, quit and reopen. Check the same position returns without Undo. Turn Takebacks on in Computer, start a fresh game and check Undo takes back both moves.
- [ ] With VoiceOver, check the switch announces its purpose and state. At large Dynamic Type, scroll to all three switches and Import a position and check the start button stays reachable.

## Middlegame Principles, 14 December 2026

**Browser checks.** The five new course scenarios passed in Chromium and Linux WebKit on the production build at the Pages subpath. They covered playing both colours, two ways to activate a rook, a wrong move, three hint levels, a clean review, shuffled challenge scoring and targeted reviews, and finishing a legacy save without new credit. At 393×852 with 59/34 pt insets the board stayed full width. At 375×667 with a 28 px text root the choices scrolled without moving the board and kept 44 px touch targets. See [Home](docs/home.jpg) and [a plan choice](docs/middlegame.jpg).

Chromium reloaded a lesson offline and continued into Play here. Playwright WebKit reports an internal error if offline emulation is on during reload. I also shut down the local server after the service worker took control, reloaded in WebKit, played the guided bishop move and reached the next position from cache.

**Automated checks.** All 159 unit tests passed, including Stockfish review of the 58 credited moves in 30 distinct positions. The throttled Chromium Courses screen check passed with one worker. The separate two-player handover timing check missed its frame budget on both the branch and the unchanged starting commit `cc64f29` (33.4 ms p95 on both).

**On the installed iPhone 14 Pro.**

1. Open the installed app online to pick up the release. Check that Home still shows your opening progress and Courses lists Middlegame Principles. If an old middlegame line was in progress, finish it and check that the new lessons start fresh.
2. Open Think like your opponent. Play g3 and tap Next. Check that Black faces you and that the board, choices and bottom actions clear the Dynamic Island and home indicator. Increase Dynamic Type and scroll the choices. Try selecting a plan and moving a piece using VoiceOver.
3. During Apply, choose a plan, turn on Airplane Mode, close the app from the app switcher and reopen it from the Home Screen. Check that the same board and prompt return. Move either rook to d1 and check that the explanation matches your rook. Try Play here and wait for a computer reply.
4. Use Hint in an exercise and finish the lesson. Check that the missed position returns for review. Solve it without help. After mastering all six lessons, check the shuffled challenge, its five-of-six pass threshold and the topics suggested for review.

## Recent games as something to open, 14 December 2026 (design review rank 11, [#72](https://github.com/strikeadeal/neutrochess/pull/72))

**Browser checks.** With seven losses to Priya at 10:54 PM, main reproduced W96 at 28 px: no sign the rows open, and "PM" alone on a line ("Dec 9, 10:54 / PM"). Now every row, Earlier games included, ends with Home's chevron, and the date and time stay together on one line. Accessible names are unchanged ("Your game against Priya: You lost, 2 moves, …"), and so is the five-then-Earlier split. In an empty Records (W21), the Recent games line leads, and the computer and Story tables of zeros fold behind their lines ("No games finished yet.", "Not started yet. Open Story on Home to begin."). These open to the full tables; with games played, both show as before (W98). A new test in `design-review.spec.js` fails on main and passes in Chromium and WebKit. The first-launch test now finds the Story line as the summary. [WebKit before and after](review/2026-12-design/fixes/11/) at 393×852 with 59/34 insets, 17 and 28 px roots, for W21, W60, W96, W97 and W98 (W61, the reopened result, is unchanged). REVIEW's "1 day" quick win for W98 was already on main. In WebKit on two CPUs, opening Records with 30 recent games took 19–20 ms median to the next frame, against 18–20 on main; a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** Open Records after a few games: each Recent games row has a chevron and opens its result in one tap, and at accessibility text sizes the date and time wrap together. On a fresh install, or another device with no games, Records leads with the Recent games line, and the zero tables open from their lines. With VoiceOver, a row reads its game as before, and the folded lines announce as collapsed.

## The move list's cut edge, 14 December 2026 (design review rank 10, [#71](https://github.com/strikeadeal/neutrochess/pull/71))

**Browser checks.** In the cited positions (IMG_8273.png/W51 Femi after 4…Bb4, W65 a missed chance in review, W80 flipped), Linux fonts put the cut inside the list's 18 px fade, so main looks clean there. A 22-ply game shows the phone's artefact on main: a stray "3" at the left of the live list, and a cut "N" at the right while reviewing. Now neither shows, while the current move's brass chip and every whole token stay as they were. In W65 the list keeps "Qg6×" rather than trading it for "2." on the left. A new test in `design-review.spec.js` walks the long game back move by move, checking that at rest no visible token crosses either edge and the current move is whole. It fails on main from the first state and passes in Chromium and WebKit. The player's own scroll shows every token, and a keyboard-focused token is never hidden. [WebKit before and after](review/2026-12-design/fixes/10/) at 393×852 with 59/34 insets, 17 and 28 px roots, including `long-live` and `long-review`. README's `docs/review.jpg` was remade with `module-shots.mjs --polish --only=36-review --normal`; against main's output only the cut “Nc6” on the left changes. In WebKit on two CPUs, `polish-perf.mjs` over two runs gave taps 2 ms median and 10–11 ms p95 and moves 16 / 19–20 ms, against 2–3 / 10 and 16 / 20–21 on main; this is a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** Play past move 4 against Femi with the evaluation bar on, as in IMG_8273.png: the list's left edge shows only whole moves and numbers, never a lone digit, and Bb4's chip is whole. Swipe the list: every move appears at once and the swipe feels as immediate as before. Tap a move in review: it opens at once, and the edges tidy after the list settles.

## What the course rows and the pinned button say, 14 December 2026 (design review rank 9, [#70](https://github.com/strikeadeal/neutrochess/pull/70))

**Browser checks.** With courses finished before their added lines and lines due, main reproduced IMG_8272.png (W10): "Complete · 3 lines added" beside "3 due", with nothing tying the pinned drill to a row. Now those rows read "Original lines learnt · 3 new", a finished course reads "All 6 lines learnt", and due shows once, at the right edge. The course the pinned button drills carries "— Up next" (spoken first), and only that row does. From the report link for a Queen's Gambit Declined (W101), the Nimzo-Indian screen marks "3.Nf3: a Queen’s Gambit Declined" with "From your game" (W102). The order and the "Learn · Rubinstein: 4.e3" button are unchanged, and reopening the course from Home shows no mark. Updated tests in `design-review.spec.js` and `courses.spec.js` fail on main and pass in Chromium and WebKit. The older-release test still sees the old "Complete", as it should. [WebKit before and after](review/2026-12-design/fixes/9/) at 393×852 with 59/34 insets, 17 and 28 px roots, for IMG_8272/W10, W11, W38, W39, W101 and W102. With WebKit restricted to two CPUs, the Courses tab rendered in 19–22 ms median against 19 on main, and `polish-perf.mjs` taps were 2 ms median and 11 ms p95 against 2 / 10; a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** On Courses, as in IMG_8272.png, the drill button's course shows "Up next" with a short brass rule, and no row says "Complete" while lines are due. Finish a game that reaches a course line, open Game report, then tap the course link: the matched line says "From your game", and the button still offers the course's own next step. With VoiceOver, check both marks are read first on their rows.

## Whose puzzle the pinned button continues, 14 December 2026 (design review rank 8, [#69](https://github.com/strikeadeal/neutrochess/pull/69))

**Browser checks.** With an unfinished puzzle saved and Harder chosen, main reproduced IMG_8271.png (W56): "Next puzzle" over theme and difficulty, and directly below them the pinned "Continue the puzzle / Rated 1418 · Black to play". Now the heading reads "For your next puzzle" and the button reads "Mate in 3 · Black to play", as Home's row and the board say. Its spoken name is "Continue the puzzle, rated 1418. Mate in 3 · Black to play." With no save, the heading stays "Next puzzle" and Start reads "Harder · any theme" (W09). Changing theme or difficulty leaves Continue's name alone, and it still opens the saved position. The updated test in `design-review.spec.js` fails on main and passes in Chromium and WebKit; a new test guards the no-save state. [WebKit before and after](review/2026-12-design/fixes/8/) at 393×852 with 59/34 insets, 17 and 28 px roots, for W56, W57, W09 and W104 (the board, unchanged). The heading stays on one line at 28 px. With WebKit restricted to two CPUs, `polish-perf.mjs` taps took 2 ms median and 10 ms p95, as on main; this is a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** Leave a puzzle unfinished, then open the Puzzles tab, as in IMG_8271.png: the heading says "For your next puzzle", and the pinned button names the puzzle's goal and side. With VoiceOver, the button reads its rating too. At accessibility text sizes, check the heading wraps cleanly if it doesn't fit, and Continue still opens the saved position in one tap.

## What opponents say at the end, 14 December 2026 (design review rank 7, [#68](https://github.com/strikeadeal/neutrochess/pull/68))

**Browser checks.** On main, resigning three moves into a game against Dr. Ofori showed "The endgame rarely forgives." (W60–61), and a quiet opening resigned against Femi showed "Worth every pawn." Now Ofori says "I’ll take the point. Another game?" and Femi "Fortune favours the bold!"; after a scholar's mate Femi says "Fine. Next time I gamble twice as hard." The verdict under the portrait is unchanged in each. Seven lines changed across Priya, Tomasz, Femi, Margit, Joon and Ofori; every other line and greeting is as before. A new unit test, `test/opponents.test.mjs`, fails on main's lines and passes. [WebKit before and after](review/2026-12-design/fixes/7/) at 393×852 with 59/34 insets, 17 and 28 px roots: the longer lines stay within the card at large text. With WebKit restricted to two CPUs, `polish-perf.mjs` taps took 2 ms median and 12 ms p95 against 3 / 13 on main; a proxy, not A16 or ProMotion. Lines aren't saved, so existing games show the new line when reopened.

**On the installed iPhone 14 Pro.** Resign early against Dr. Ofori: the card reads "I’ll take the point. Another game?" above the factual verdict. With VoiceOver, check the line is read once when the card opens. At accessibility text sizes, check the longest line (Femi's loss line) wraps without pushing the card's buttons off screen.

## The report before and without a check, 14 December 2026 (design review rank 6, [#67](https://github.com/strikeadeal/neutrochess/pull/67))

**Browser checks.** On main, a reopened game with the engine worker stalled showed "Checking move 0 of 6…" over a table of zeros. With the worker blocked it showed "couldn't be checked" over the same zeros, and both had the bare baseline and "Tap to review" (W70–72). Now they read "Checking move 1 of 6…" and "The game couldn't be checked. Try again later.". Every count cell is a dash that is spoken "not checked", the plot has no baseline, and its caption says the evaluation will draw or isn't available. Start review still opens unscored replay. A complete report has its hint back and names "Biggest swing: 2…Qg5, Dr. Ofori’s blunder" (W62). Three new tests in `design-review.spec.js` fail on main and pass in Chromium and WebKit. The partial case ("The counts cover moves 1–N") follows the same code but isn't tested by a fault injection here. [WebKit before and after](review/2026-12-design/fixes/6/) at 393×852 with 59/34 insets, 17 and 28 px roots. In WebKit restricted to two CPUs, the report opened from Options in 30–32 ms median against 29–34 on main, and `polish-perf.mjs` taps were level. This is a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** Finish a short game and open Game report straight away: until moves are checked, the cells show dashes (VoiceOver: "not checked") and no "Tap to review" hint shows under the empty plot. Once checked, the hint returns and one line names the biggest swing. Tap the plot near that point and check review opens on the nearest move.

## Puzzle set unreachable, 14 December 2026 (design review rank 5, [#66](https://github.com/strikeadeal/neutrochess/pull/66))

**Browser checks.** With `puzzles.txt` aborted on a clean launch, main reproduced W73 and W78: Start closed Home, the toast went and a blank board with "Opponent" remained. Now Home stays, Start reads "Try again / Puzzles couldn’t be loaded" (its spoken name agrees) and the puzzle-of-the-day and Home rows say "Couldn’t load. Tap to try again." The announcer speaks the failure once and focus stays on the tapped control. No puzzle save is written. Unblocking and tapping again starts a puzzle. During a started puzzle, Next with the set unreachable keeps the puzzle on the board and records no miss. Three new tests in `design-review.spec.js` fail on main and pass in Chromium and WebKit. [WebKit before and after](review/2026-12-design/fixes/5/) at 393×852 with 59/34 insets, 17 and 28 px roots. With WebKit restricted to two CPUs, `polish-perf.mjs` taps took 2–3 ms median and 10 ms p95, as on main; a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** The installed app precaches `puzzles.txt`, so this fault can't sensibly be triggered there (clearing website data would also wipe saves), and the failure state is verified in the browser only. On the phone, check nothing regressed: Puzzles → Start, the puzzle of the day and Home's puzzle row each open a puzzle in one tap. Continue still opens an unfinished puzzle, and Next moves on.

## Computer's last row and the start button's fade, 14 December 2026 (design review rank 4, [#65](https://github.com/strikeadeal/neutrochess/pull/65))

**Browser checks.** Linux WebKit does not show the ghost row, because its fonts break two lines fewer than the phone. With those two lines added back (`#opponents` +13 px, Femi's blurb at two lines), main puts Import's card at 678 px against the phone's 675.5 pt and reproduces IMG_8268: letter tops under a 36 px fade. Now the fade is 16 px and Import's title sits fully above it (text box bottom 688 px, fade from 682 px, the button still at 698 px and 53 px tall). At 28 px root Computer scrolls and its last row stops clear of the fade. Courses, Puzzles, Two players, Story, The Ladder and a course screen show a little more of the row under the fade. Two new tests in `design-review.spec.js`: the phone-break check fails on main (fade 36) and both pass in Chromium and WebKit. [WebKit before and after](review/2026-12-design/fixes/4/) at 393×852 with 59/34 insets, 17 and 28 px roots, including `68-computer-phone-breaks`. In WebKit restricted to two CPUs, `polish-perf.mjs` gave taps 2–3 ms median and 11 ms p95 against 3 / 10–11 on main, with slides and moves also level. This is a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** Open Computer with Femi chosen and the evaluation bar on, as in IMG_8268.png: "Import a position" reads in full above the start button, with only its subtitle fading. On Courses (IMG_8272.png), check the row above the drill button still reads as more list below. Use actual default and accessibility text sizes: scroll Computer to the end and check Import stops above the button and opens in one tap.

## Unavailable Options commands, 13 December 2026 (design review rank 3, [#64](https://github.com/strikeadeal/neutrochess/pull/64))

**Browser checks.** On 8309447 Share game (PGN) and Game report looked the same as Flip while disabled (IMG_8274's state). They now take `--text-off` (5.45:1 on the sheet, against 12.88:1 for enabled rows) and show the reason at the right: "After a move", "After the game", "Games only" (puzzles and drills) or "After a reload" (read-only). The reason is the row's accessible description; the names are unchanged. Two new tests in `design-review.spec.js` walk untouched, live and finished games, a two-player game reopened from Records, a puzzle and a drill, checking disabled state, reason, name, description, contrast band and 44 px height; Share enables after the first move and the finished report opens. They fail on main and pass in Chromium and WebKit. [WebKit before and after](review/2026-12-design/fixes/3/) at 393×852 with 59/34 insets, 17 and 28 px roots: the reason stays on one line and Close stays reachable. With WebKit restricted to two CPUs, `polish-perf.mjs` taps took 2–3 ms median and 10 ms p95, as on main; a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** Open Options before and after the first move, and after a finished game: with VoiceOver, Share and Game report announce as dimmed with their reason, and Share works only after a move. At large text, check Close is reachable. Check OLED separation of floor, cards and disabled rows in a dark room.
## Home before move one, 13 December 2026 (design review rank 2, [#63](https://github.com/strikeadeal/neutrochess/pull/63))

**Browser checks.** IMG_8267's state (Femi as White, no move, Story and a puzzle alongside) reproduced on 8309447 in WebKit: "Continue vs Femi / Not started · Your move" above "New game vs Femi". The featured board now reads "Play Femi / White · Your move", Black reads "Black · Femi to move", two players read "Play Ada v Ben / Ada moves first as White", and imported or Play here starts add "Imported position" or "Set position" above. The New game row says the next set-up ("White · Feedback off"). Visible and spoken names agree. Enter on the card returns to the same board; after e2-e4 it reads "Continue vs Rosa / Move 1 · Rosa to move". Five new tests in `design-review.spec.js` fail on main and pass in Chromium and WebKit. [WebKit before and after](review/2026-12-design/fixes/2/) at 393×852 with 59/34 insets, 17 and 28 px roots. With WebKit restricted to two CPUs, `polish-perf.mjs` taps took 2 ms median and 10–11 ms p95, as on main; this is a proxy, not A16 or ProMotion.

**On the installed iPhone 14 Pro.** Repeat IMG_8267.png by returning through Options before White moves. Compare ordinary touch, keyboard and VoiceOver focus. Check that the ivory ring tracks the correct element, and that cancellation restores focus without scroll jumps. Listen for "Play Femi. White · Your move." and check the New game row's set-up line fits at your text size.

## Random rematches, 13 December 2026 (rank 8, [#61](https://github.com/strikeadeal/neutrochess/pull/61))

**Browser checks.** A deterministic draw of White reproduced the repeat on 190f23f in Chromium and WebKit. The same draw now gives White, Black, White, Black, White over the initial game and four rematches. The visible and accessible button names agree with the next board, including at 28 px. Home keeps Random selected. A fixed Black game stays Black. The older-release test reopens a completed check and a live Random rematch as Black, with the same moves and unchanged recent-games key.

[WebKit before and after](review/2026-12-play/fixes/8/) show the result and next board at 393×852 with 59/34 insets and scale 2. With WebKit restricted to two CPUs, ten rematches with identical alternating sides on both builds took 2 ms median from click timestamp through the handler, with maxima of 12 ms before and 11 ms after. The browser measurement cannot reproduce A16 scheduling or ProMotion.

**On the installed iPhone 14 Pro.** Start with Random, resign and listen to the Rematch button with VoiceOver. Check that the board gives you the named colour, then repeat to switch back. Check that Computer still offers Random for a fresh game.

## Home with VoiceOver, 13 December 2026 (rank 7, [#60](https://github.com/strikeadeal/neutrochess/pull/60))

**Browser checks.** Finding 7 failed in Chromium and WebKit on 190f23f. Both now expose the region and level-two heading as “Last game” over Pip’s result. Adding live Story changes the name to “Recent activity”. A live Story alone keeps “In progress”. The [WebKit accessibility snapshots and screenshots](review/2026-12-play/fixes/7/) show the changed names and byte-identical visible Home at 393×852 with 59/34 insets and scale 2. Eight returns from Computer to Home in WebKit restricted to two CPUs took 2 ms median and 3 ms maximum from click timestamp through the handler, before and after. This is a timing proxy for the phone.

**On the installed iPhone 14 Pro.** With VoiceOver on, finish a game and choose Options → Home. Swipe to the heading and last-game row. Listen for “Last game” and the result. With an unfinished puzzle alongside it, listen for “Recent activity” and check that each row opens in one tap.

## Updates across windows, 13 December 2026 (rank 6, [#59](https://github.com/strikeadeal/neutrochess/pull/59))

**Browser checks.** The original Finding 6 reloaded Story on 801566d in Chromium and WebKit. Both kept the same document after the fix. The regression uses two controlled pages at the Pages subpath, the real worker and a release staged by Home. Chromium freezes Story before the update and thaws it after the manual request. WebKit leaves both pages open.

| Stage | Worker and cache | Story |
|---|---|---|
| Before, Home finds feedc0de99 | fb67031ade replaced, only the new cache remains | 1 navigation after launch, 2 plies, Plan gone |
| After, Home finds feedc0de99 and taps Update ready | 9faeaa28ce active, successor installed and waiting, both caches present | 0 navigations, same saved game, 2 plies and d4 marked |
| Story closes, Home returns to foreground | feedc0de99 activated, no waiting worker, only its cache remains | Saved position unchanged |

The separate upgrade test builds 801566d, installs this release, then stages a successor with a new version stamp. Both manual restarts preserve the full saved 1. e4 e5 game. A fresh same-origin page reads the final registration because WebKit can leave the reloaded document’s worker object reporting “activating”. Chromium also reopens the final position offline. Playwright WebKit cannot emulate offline reload. Existing cases cover first launch, Story cards, live puzzles, finished games at Home and explicit restart.

[WebKit screenshots](review/2026-12-play/fixes/6/) at 393×852 with 59/34 insets and scale 2 show Story and the sibling that started at Home. Before the fix both reopened on the board. Afterward Settings explains why the restart waits. With Linux WebKit restricted to two CPUs, the first h2 tap after the update request took 2 ms before and 1 ms after, from pointer timestamp to document handler. Median over 12 taps was 1 ms both times. This is a scheduling proxy, with no A16 calibration or physical ProMotion measurement.

**On the installed iPhone 14 Pro**
- During a real Pages update mid-game, check for no automatic reload. Options should show Update ready and an explicit restart should resume the position.
- Open a site link from Notes or Messages. Does it open separate Safari storage or a second copy of the app?
- In two Safari tabs sharing storage, leave Story with d4 marked and return to Home in the other. Check the plan after backgrounding. Close the other tab and confirm a restart still works offline once the update is ready.

## Stale tabs, 13 December 2026 (rank 5, [#58](https://github.com/strikeadeal/neutrochess/pull/58))

**Browser checks.** Both Finding 5 reproductions failed on d1220f1 in Chromium and WebKit. Both passed after the fix. The regressions also cover a suspended tab missing storage events, a rejected Undo after another finish of the same game, and a real Stockfish reply held until a different position at the same ply took its place. The previous release d1220f1 and b73a20f both opened the updated live game with a hint and takeback, reopened a completed check without another search and preserved the raw recent-games key.

WebKit trace with two tabs. Each cell shows the slot revision and PGN fragment. A changed the game while B was open. After B woke it left via about:blank, saving on hide and pagehide. A fresh page then loaded the slot.

| Stage | Before | After |
|---|---|---|
| Both open | r1 `{Hints: 0, takebacks: 0} *` | r1 `{Hints: 0, takebacks: 0} *` |
| A asks for help | r2 `{Hints: 1, takebacks: 0} *` | r2 `{Hints: 1, takebacks: 0} *` |
| B wakes | r2 `{Hints: 0, takebacks: 0} *` | r2 `{Hints: 1, takebacks: 0} *` |
| Relaunch | r4 `{Hints: 0, takebacks: 0} *` | r4 `{Hints: 1, takebacks: 0} *` |
| Both open another game | r1 `{Hints: 0, takebacks: 0} 1. e4 e5 *` | r1 `{Hints: 0, takebacks: 0} 1. e4 e5 *` |
| A takes back and replaces | r4 `{Hints: 0, takebacks: 1} 1. d4 d5 *` | r4 `{Hints: 0, takebacks: 1} 1. d4 d5 *` |
| B wakes | r4 `{Hints: 0, takebacks: 0} 1. e4 e5 *` | r4 `{Hints: 0, takebacks: 1} 1. d4 d5 *` |
| Relaunch | r6 `{Hints: 0, takebacks: 0} 1. e4 e5 *` | r6 `{Hints: 0, takebacks: 1} 1. d4 d5 *` |

[WebKit screenshots](review/2026-12-play/fixes/5/) at 393×852, 59/34 insets, scale 2 show B’s board and the hint count on resignation after relaunch. For the visible hint comparison both tabs started after 1. e4 e5.

**Timing.** Linux WebKit restricted to two CPUs, 12 wakes per case, integer milliseconds. Median first h2 tap handling stayed at 1 ms in both cases. Unchanged visibility handling stayed at 0 ms median, 1 ms maximum. For alternating equal-length lines the old code skipped the rebuild (0 ms median, 23 ms maximum). Restoring the correct board took 1 ms median, 2 ms maximum. This proxy cannot reproduce A16 scheduling or measure the installed display’s 120 Hz presentation.

**On the installed iPhone 14 Pro**
- Open a site link from Notes or Messages while the app is installed. Does iOS open Safari with separate storage or ever show two copies of the app?
- In two Safari tabs, ask for a hint, undo and choose another opening in one. Return to the other, close it and reopen. Check the line and PGN counters.
- Lock during the computer’s reply and during the post-game check. Check that one reply lands on the right line and the check resumes.

## Course line in the report, 13 December 2026 (rank 4, [#57](https://github.com/strikeadeal/neutrochess/pull/57))

**Browser checks.** The original Finding 4 failed on b8cbbd7 in WebKit. The Margit game showed “Opening: Nimzo-Indian Defence”. The regression now checks the exact Queen’s Gambit Declined line, the course action, accessible name, 28 px layout and destination. Chromium and WebKit also passed the Italian match, opposite-side guidance and no-match cases. [WebKit before and after](review/2026-12-play/fixes/4/) at 393×852 with 59/34 insets and scale 2 show default text and the scrolled report at 28 px.

**Approximate timing.** Playwright WebKit 2359 on two CPUs (`taskset -c 0,1`), production builds, the same 14 plies against Margit. Measure click timestamp through the handler for Options → Game report and the first tap on the course link, excluding presentation. An initial 12 taps per path gave medians within 1 ms. Repeated in blocks of 15 in order main, PR, PR, main. Across 30 taps per path per build, median report time was 24 → 21.5 ms and course time 23 → 21.5 ms. Worst times were 106 → 28 and 33 → 26 ms respectively. Runner variation limits the comparison. This is not calibrated A16 timing.

**On the installed iPhone 14 Pro**

- [ ] At your largest text size, check the line and course read distinctly, VoiceOver names both, and Start review remains reachable. Tap the link to open the named course.

## Post-game check, 13 December 2026 (rank 3, [#56](https://github.com/strikeadeal/neutrochess/pull/56))

**Browser checks.** On b73a20f the new WebKit regression heard only “Try again” while its comparison was held at the worker boundary. Check the visible reason, accessible name, original button when enabled and the comparison order. The history cases cover relaunch without another engine request, Undo, adopting a changed line with the same id, Play here and the previous release reading a finished check. [WebKit screenshots](review/2026-12-play/fixes/3/) show progress, the pending missed chance and the confirmed move at 393×852, simulated 59/34 insets, scale 2.

**Approximate timing.** Production builds in Playwright WebKit 2359, `taskset -c 0,1`, sound, feedback and bar off. This limits CPU parallelism and cannot reproduce A16 speed. Resign against Dr. Ofori after 100 plies. Start with the six plies of the history test (3.a3), then choose legal moves by index from seed 42, multiplying by 16807 modulo 2147483647 and taking the remainder modulo the number of legal moves. Measure from the result sheet opening, separately for the visible accuracy and for Try again enabling at 3.a3 after See the board. One run per path and build, plus the screenshot pass.

| From result card | b73a20f | #56 |
|---|---:|---:|
| Accuracy | 10.71 s | 10.64 s |
| First confirmed Try again | 11.35 s | 2.85 s |
| First confirmed Try again during captures | 10.55 s | 2.52 s |

The first retry arrived earlier. The full accuracy time was similar. Later mistakes can still wait for scoring. A completed check survives relaunch. Interrupted partial checks are not saved.

**On the installed iPhone 14 Pro**

- [ ] Finish about 50 moves with feedback off. Time the first confirmed Try again and both accuracies. Check VoiceOver explains why Try again is dimmed and reads it when ready.
- [ ] After checking finishes, swipe the app away or let iOS evict it. Reopen the game and check accuracy, key moments and Try again return without another wait.

## Evaluation while waiting and in review, 13 December 2026 (rank 2, [#55](https://github.com/strikeadeal/neutrochess/pull/55))

**Browser checks.** On eb4f980 both new WebKit cases failed. A move produced a gradient with both stops at 0%, and tapping the graph left the bar hidden. The fixes passed both cases and the original Finding 2 from 797714d in Chromium and Playwright WebKit. The tests inspect the computed gradient while waiting, step through Black mating in one and checkmate, and check the board description. A game with no bar setting still reviews without a bar. [Before and after](review/2026-12-play/fixes/2/) show waiting, settled, mate in one and review at 393×852 with 59/34 simulated insets and device scale 2. For the waiting capture only, the Stockfish script request was held until the screenshot.

**Approximate timing.** Linux Playwright WebKit 2359, production builds at the same dimensions and insets, `taskset -c 0,1`. This limits parallelism. WebKit has no calibrated A16 throttle. Used the bar-on path of `tools/evaluation-perf.mjs` for both builds, including the four-ply review. Six Aiko replies after Nf3, sound off and pacing fixed. Times in ms.

| Measure | eb4f980 | #55 |
|---|---:|---:|
| Reply median / max | 502 / 515 | 502 / 502 |
| Frame median / p95 / max over first 350 ms | 16 / 32 / 130 (110 frames) | 16 / 21 / 40 (124 frames) |
| Slide frame median / p95 / max | 16 / 36 / 104 (50 frames) | 16 / 20 / 40 (61 frames) |
| First graph tap median / p95 / max, 10 taps | 10 / 25 / 25 | 13 / 20 / 20 |
| Repeat, 30 taps per build | 12 / 15 / 26 | 12 / 18 / 18 |

The first baseline move run overlapped the end of screenshot collection. Treat the high outlier with caution. Graph taps measure click timestamp through the handler, excluding presentation. Repeated in blocks of 15 in the order PR, main, main, PR. The repeated median matched and the tail varied in both directions. No consistent slowdown appeared. Neither run establishes frame delivery on ProMotion.

**On the installed iPhone 14 Pro**

- [ ] Play ten moves against Margit with Evaluation bar on at 60 and 120 Hz. Check that Checking… reads clearly without a dark flash or a jump in board size. Note how long it lasts on the A16.
- [ ] Tap the report graph and step both ways. With VoiceOver, check the board gives the selected score once on demand and stays quiet as scores arrive.

## Recent games, 13 December 2026 ([DECISIONS.md](DECISIONS.md#history))

### Browser checks

- `history.spec.js`, three cases, passed in Chromium and WebKit. Each guard it relies on was removed in turn, and each removal failed a case: saving a reopened game, settling Story progress from one, loading saved scores, asking before Play here replaces the game in progress, and resync swapping the stored game in on a return from the background. `test/store.test.mjs` adds the history key's merge and cap. The first full Chromium run passed 205 of 210. The five failures were Records tests that expected the computer table to be the first section; they now find the tables by heading. The nine affected specs (77 cases) then passed in Chromium, and in WebKit 76 passed with the existing offline-reload skip.
- A scripted play-through in Playwright WebKit 2359 (dev harness, not committed), using [nine screenshots](review/history/) at 393 × 852 with 59/34 px simulated insets. Touch taps only, pinned to two cores (`taskset -c 2,3`); timings are approximate. Finished through the UI: a 48-ply game against Margit with feedback off, a two-player game and a Story game against Pip, each resigned at 12 plies. All three were listed. The check was kept 4.7 s after the result card (7.3 s at 76 plies and 8.7 s at 82 in earlier runs). Reopening the Margit game showed its accuracy 69 ms after the tap (91 ms in an earlier run; wall clock, including Playwright). Start review went to a Blunder with Try again ready and no Undo. Play here asked first. The Story game hid Rematch, and Review spans the card. The game in progress against Pip was unchanged and continued. At 28 px root text the rows wrap, full width (118 px tall).

### On the installed iPhone 14 Pro

Finish a game with move feedback off, wait for the accuracy, swipe the app away and reopen it: the result card should show the accuracy at once. Open Records → Recent games with VoiceOver and the largest Dynamic Type: each row should read who, the result, the length and the time, and **Earlier games** should open. Reopen a game while another is in progress, then try Play here: it should ask first, and Home's Continue should bring the game in progress back. Check that the list survives an update from Pages. Safari and the installed app keep separate lists, as they keep separate games.

## Evaluation bar and report graph, 12 December 2026

### Browser checks

- [Ten WebKit screenshots](review/evaluation/) at 393 × 852 with 59/34 px simulated insets. Setup, equal (forced capture into a draw), winning, losing, mate in one, four- and 78-ply reports, review after tapping, and 28 px root text for feedback plus bar and the report. The board measured 393 × 393 with both options on. The large report scrolls above Close and Start review.
- 149 unit tests passed. Across the full runs and focused checks, 207 distinct Chromium cases passed and 204 WebKit cases passed with the existing three offline reload skips. All five evaluation scenarios passed on both engines, including opening a new save in def3b8c. The suites started while the new tests were being added, so the five also ran as a separate group. The first Chromium run shared CPUs with WebKit. Four responsiveness checks passed on retry (screen and Home transitions, long import and See the board). Chromium’s server closed during WebKit. All 52 affected cases passed on a dedicated server.
- Two isolated runs of `taskset -c 0,1 node tools/evaluation-perf.mjs` against the local production build under /neutrochess/. Linux Playwright WebKit 2359 at the dimensions above, sound off. Two CPUs limit parallel work like the previous A16 approximation. WebKit has no calibrated iPhone speed throttle. Six replies per setting per run, alternating order, Aiko outside repertoire after Nf3, pacing randomness fixed at its midpoint (500 ms). Reply runs from the player move list update to the reply update. Frames are successive animation callbacks over the first 350 ms. Ten centre taps per run just after opening the four-ply report, measured from click timestamp through the handler.

| Milliseconds, runs 1 / 2 | Median | p95 | Max |
| --- | --- | --- | --- |
| Reply, off | 501 / 501 | 502 / 502 | 502 / 502 |
| Reply, on | 501 / 501 | 510 / 502 | 510 / 502 |
| Slide (170 ms), off | 16 / 16 | 18 / 24 | 28 / 30 |
| Slide (170 ms), on | 16 / 16 | 20 / 23 | 23 / 35 |
| Full window, off | 16 / 16 | 17 / 17 | 28 / 30 |
| Full window, on | 16 / 16 | 18 / 21 | 23 / 35 |
| Report tap | 9 / 9 | 10 / 12 | 10 / 12 |

Earlier runs starting coach work at move time had 51 and 62 ms worst bar-on frames. New bar searches now wait for the piece to land. All 18 Chromium responsiveness cases passed in isolation and all five feature cases passed again in both browsers after the scheduling change. No median reply penalty in this sample. Both settings sometimes exceeded 16.7 ms. Frame intervals alone cannot establish the absence of long tasks or dropped frames. The tap sample excludes screen presentation time.

### On the installed iPhone 14 Pro

Check 60 and 120 Hz motion, taps on edge squares, VoiceOver reading the score on demand and stepping through review, Dynamic Type and precise selection on a long graph. Force-quit after a move and confirm the setting and position return while Stockfish rechecks the score. Compare battery drain, warmth and reply pacing in extended games with the bar off and on, including against Neutro. Linux WebKit cannot verify these.

## Portrait polish on 11–12 December 2026

### Browser checks

- [Review gallery](review/polish/) and [ranked findings](DECISIONS.md#portrait-polish). Built 5989e0c and the polished app (dist 6c5dfeff7b) at the Pages subpath. Checked 46 states in Playwright WebKit at 393 × 852, touch, 59/34 pt simulated insets, 2× captures and 17/28 px roots. All 92 plates are 1588 × 1704 pixels including the centre gutter. The Browser plugin was unavailable. Linux font substitution and the large root approximate Dynamic Type.
- White coordinate contrast on plain dark squares changed from 4.03 to 5.13 on Sage and 4.45 to 4.92 on Slate. Walnut stays at 4.76. These are calculated sRGB ratios, before highlights. Checked both orientations of the promotion column, the dark seat and captured pieces, focus, 44 pt controls, reduced motion and long scrolling lists. Review scores and computer replies can vary between captures.
- Visual assertions changed for deeper Sage, the inset selection stroke and flat fill, Story wording on Home, and moving the duplicate due count to one visible badge while keeping it in the accessible name. No timing, rules or storage assertions relaxed.
- `npm test` passed all 148 tests. Chromium passed all 202 cases across the full run and isolated reruns. The GitHub Actions Chromium step also passed at fdda2e7. The first local run shared CPUs with WebKit. It missed timing budgets during search, analysis, Courses, Home and handover, and my preview server occupied the older course fixture’s port. After moving it, the rollback test and all 18 responsiveness tests passed in isolation, with one handover retry (frame p95 33.4 then 16.8 ms). At 4× CPU, worst responses for game, Home, Story and Courses screen changes were 36.6, 39.4, 40.6 and 40.4 ms respectively.
- WebKit passed 199 distinct cases, with the three existing offline reload skips. A workspace restart interrupted the run after 177 distinct cases. Resumed with the remaining specs and overlapping checks, including both earlier retries (a worker fetch during reload and Pip replying before the intermediate Home assertion). Both passed again. Worst game, Home, Story and Courses screen-change responses were 20, 86, 30 and 11 ms. These are browser checks. The app was served locally, with no access to an installed iPhone.

### WebKit timings

With the two builds served as in the gallery, run `BASE_URL=http://localhost:4276/neutrochess/ taskset -c 0,1 node tools/polish-perf.mjs` and repeat for port 4275. Run order was original, polished, polished, original with no concurrent suite. Linux Playwright WebKit 2359, AMD EPYC 9V74, 393 × 852, scale 1, sound off, no service worker. As in §33, the CPU limit is two cores to approximate the two A16 performance cores. WebKit offers no calibrated A16 speed setting. This constrains parallelism only.

Each run cycles through the modules, starts a two-player game, plays e4 through the automatic turn, opens Options and returns Home six times. Tap time runs from the browser click timestamp through the control handler. Animation samples are successive animation frame callbacks over the panel and move windows. Neither measures touch-to-photon latency. Each cell gives both runs in ms.

| Sample | Median before / after | 95th percentile before | 95th percentile after | Worst before | Worst after |
| --- | --- | --- | --- | --- | --- |
| 53 taps per run | 2 / 2 | 8, 8 | 8, 8 | 14, 10 | 8, 10 |
| Move and handover frames | 16 / 16 | 18, 20 | 20, 18 | 27, 37 | 38, 35 |
| Screen and sheet frames | 16 / 16 | 24, 27 | 26, 25 | 79, 99 | 103, 81 |

Medians and the midpoint of the paired 95th percentiles were unchanged. The slowest individual frames were 1 ms longer during moves and 4 ms longer during panel transitions. The ranges overlap. These samples cannot establish that every frame is as fast or that the phone sustains 120 Hz.

### Check on the installed iPhone 14 Pro

- [ ] Check the status area and bottom edge with normal and maximum Dynamic Type. Scroll Options, About, the ladder and a long report to the end, including with the keyboard open in Import.
- [ ] Check the green squares, coordinate contrast through highlights, ivory focus and brass selection cues, the checker texture and shadow edges on the OLED display in daylight and low light.
- [ ] Verify first taps, drags, interruption of handover, 60/120 Hz pacing, Reduce Motion, and VoiceOver focus and announcements on the installed build. Verify the offline upgrade with existing progress.

## On the iPhone 14 Pro

### Launch, layout and navigation

- [ ] Add to Home Screen. Check the icon, name and full-screen launch. Check that the document paints to the bottom and no action is hidden by either safe area, at normal and maximum Dynamic Type and after supported rotation. The manifest requests portrait.
- [ ] On cold launch tap as soon as there is something to tap. Open and close Options during Neutro's reply. If only the first tap feels sticky, compare Sound off. Time the first tap after switching each module, opening a course or Story card, and opening or closing a sheet.
- [ ] Home with nothing in progress: the featured portrait starts the displayed computer set-up. Home with a game in progress: the featured board continues the exact saved position, and New game in Up next asks first. Check Home with a saved game, puzzle, Story game and course line. Resume each from its own control and verify the real position on its small board. Check that Up next opens the daily puzzle, next rung and course step as labelled. Scroll through the last row. Check the short labels and progress figures at a glance, and confirm the accessible names of the Records and Settings icons.
- [ ] Try all six bar items. The chosen item alone is brass, the next module opens at the top, and each label including “2 players” clears the home indicator. Listen for the tab count and module titles in VoiceOver. With large text, check that the content above the bar wraps and scrolls, including the last course row above its pinned action. Try larger settings, import, result, review and Story sheets. With Reduce Motion, opening Home, Records, Settings, a course or the ladder should feel immediate.
- [ ] In Computer, check the selected opponent, beaten key and record. In Two players, enter names and confirm whose move is first. After closing either the name keyboard or native theme picker, the page should return to its original position. In Import a position, paste a FEN and a PGN using the iOS menu with the keyboard up. Check the preview, help text, Play, and VoiceOver's announcement when starting from that position.

### Board, help and review

- [ ] Tap and drag, castle onto a rook, mark a light and dark square in each theme, draw and erase lines, and underpromote from the edge files for both colours and orientations. The four choices must stay reachable. With VoiceOver, move by double-taps, Undo, plan and erase, and hear manual Flip name the bottom colour once. Compare move and capture smoothness with Limit Frame Rate on and off.
- [ ] Pass the phone for several moves. Check the turn waits until the move lands, an immediate tap finishes it and still counts, and the bottom player is clear. Compare fixed board, Reduce Motion and normal motion, at 60 and 120 Hz. Listen for names and next player without duplicates. Try both hints, an Undo, agreed draw, colour-swapping Rematch and returning mid-game.
- [ ] Finish a game and time review, ideally using the same 78-ply G3 game as the browser probe. Check category wording and colours, both accuracies, report scroll, Start review, key moments, arrows and the announcement of both colours and move numbers. See the board should focus Result and Result should return focus to Review. Check both sheets at large text.
- [ ] Use Try again at a confirmed mistake and check readiness, timing, wrong and right attempts, VoiceOver and the longest caption. Play here and import should name exactly what starts and accept the first board tap. Share ongoing and finished PGNs through iOS, and replay them in a strict reader including the result comment.
- [ ] Play with feedback on and off. The rating belongs to your move, appears without shifting the board, and the rated move opens its review arrow. In check, try a non-answer by tap and drag in feedback, a puzzle and Try again. Listen for the polite reason once, its order relative to the square label, and the next tap. With feedback off, check that the reason stays quiet.
- [ ] Play Pip and Rosa for beginner mistakes, Tomasz for hanging pieces without the habitual defended-minor grab, and Aiko or Dr. Ofori for stronger play. Check how the ladder feels, especially depth-4 Aiko and the step to Neutro. Compare first replies (Tomasz as Black's opponent and Neutro), a middlegame hint, repeated strong replies and a full review. Record speed, heat, battery and any unexpected reload after sustained play and feedback with both instances running. Prior Linux timings and memory are in [history](VERIFICATION-HISTORY.md#stockfish-as-the-engine-decisionsmd-33).

### Story, puzzles and courses

- [ ] In Story, check the first cards, text, heading focus, Skip, the room transition and the first win. Turn on feedback in Computer first and verify club rules still hide hints and takebacks and suppress live ratings. Resign and check the next colour, then win and check that the next rung opens. Resume after leaving, and verify Neutro's boss presentation and full-strength play. On the ladder, listen to beaten, next and locked rungs in VoiceOver. The historical boss shortcut is for a separate test profile because it replaces progress.
- [ ] In Puzzles, try today's puzzle, theme and difficulty, three hint stages, a miss, an alternative mate, Solution, Retry and Next. Check the pace of the first move and replies, goal, verdict, rating, speech, colours and sound. With a puzzle in progress, change Difficulty and resume it. The button should describe the saved puzzle and reopen it. Relaunch mid-puzzle, including during a verdict and before a reply. The normal game should still be there.
- [ ] Learn a course line at your text size (try a long opening line, the Scotch Gambit's f7 trick, a Black line and a middlegame plan). Check notes fit while the board stays put and VoiceOver speaks moves and notes once. Drill it: miss once for the lit piece and twice for the arrow. Kill and resume mid-drill. Compare the saved move and help, and check that a waiting update applies on the next line. Read the notes and summaries for teaching quality and test natural sidelines you actually meet.
- [ ] In Courses, scroll to the end at normal and large text. Check the right edge shows due counts, the button names what it drills, earlier completion survives added lines, and new lines read as new. With nothing due, try Learn again and drill from memory. With Reduce Motion, inspect the switch between lines.

### Sound, offline and updates

- [ ] Force-quit, relaunch and move immediately after the first tap. Listen for latency and the ordinary move, capture, castle, check, promotion, mate, and error/notify sounds. Compare silent switch positions and whether existing music or a podcast keeps playing. Try both backgrounding and returning from a call. Check mute persists and offline sound still plays.
- [ ] After the first online install, enable Airplane Mode, kill and cold-launch each mode. Confirm art, opponent replies, hint, review, the daily board, a puzzle verdict needing Stockfish and a course all work offline. Lock or take a call during search, a puzzle reply and a Story transition, then resume and replay after termination. Check the actual moves, turn and first tap.
- [ ] Stage an update on a private copy at the same subpath. Verify first installation, a single busy client, the between-games handoff, puzzle Next, course Next, a Story card and explicit Update ready. Check About and the saved position after reload, including offline relaunch. In two Safari tabs check Home's refresh and selection after a save elsewhere and after suspension. Record which contexts share saves. Try an idle sibling alongside a busy or suspended tab, watch the controller and position, and record whether the transient plan survives. REVIEW.md N1 and N2 remain open.

## Femi, Margit and Joon ([DECISIONS.md](DECISIONS.md#added))

### Checked here (Node, Linux Chromium and WebKit at 393×852-class sizes)

- **Strength, in Node with the app's Stockfish 19 lite wasm:** every step from Tomasz to Aiko, 768 games each, with 95% intervals clear of 50%; five cross matches; the existing levels against the previous release's build; the ladder above and below; §39's material-blunder measure against a native Stockfish 16 referee. Tables in DECISIONS.md. These are bot-against-bot numbers: how the three feel to a person of 1200–1400 is not measured.
- **Unit tests (`npm test`):** every opponent id resolves to a level, a repertoire profile and a portrait; the existing ten keep their ids, names, levels, ratings, styles and settings; Story progress from the release before at six points (Marco, Priya, Tomasz, Aiko, the captain, the champion) and finished loads with the same next opponent; two tabs merge, including a previous-release tab's win; the release before's `store.js`, kept verbatim, refuses and never overwrites games against the three, while records still merge.
- **End-to-end (`added.spec.js`, `added-old.spec.js`, and the existing specs updated for eleven and thirteen), Chromium and WebKit:** each of the three picked from the line-up (a labelled radio, in view), played at its own engine level, resumed after a reload, resigned and shown in Records; a new climber taken from Tomasz through Femi to Margit, with Femi's introduction card and challenge, a draw that moves nothing and a win that does; a player from before keeping Aiko as next, the three plates open and **New**, the news card once, and a passed plate filled without moving up; a finished player still finished; the previous release, built from `33979fd`, refusing a casual game against Femi and a Story game against Margit (never loaded, read-only rather than overwrite), keeping its own pick, and merging its own Story win without losing their plates or records, after which this release picks it all up. The existing specs now expect eleven opponents and thirteen rungs; the complete-flows test plays a move against each of the eleven, and the large-text, 44 px, first-tap timing and no-idle-animation checks run over the new line-up and ladder. Full suites: WebKit 199 passed, 3 skipped (the three offline reloads it always skips); Chromium 202 passed, none flaky. Locally, WebKit is Playwright's Linux build, not Safari.
- **Screenshots** at 393×852 with the 59/34 insets, normal and large text, in `review/opponents/`.

### Still to check on the iPhone 14 Pro

- [ ] Computer: the 6 + 5 line-up at normal size, every portrait, name and the colour choice above the start button; then at the largest Dynamic Type sizes (three across, scrolling). VoiceOver: the line-up is still one radio group of eleven, each read with name, rating and record.
- [ ] Play a full game against each of Femi, Margit and Joon. Do they feel distinct and in order (Femi's pawn offers, Margit's waiting game, Joon's book), and does each reply land within Tomasz's and Aiko's reply times? Note any queen-for-a-minor or other piece drop that looks out of character.
- [ ] Story on a phone with progress from the release before (past Tomasz): after the update, the next opponent is unchanged, the strip and The Ladder show the three as **New**, the *Three new plates* card shows once, and a win on Femi fills his plate without moving you. With a finished story: still finished. VoiceOver reads a passed plate as "new since you climbed past, open to play".
- [ ] A Story game and a casual game against one of the three in progress, then the app killed and relaunched, then updated: both resume against the right opponent.
- [ ] Only if a rollback to the release before is ever served: it shows *A newer version is open elsewhere* over a game against one of the three and never plays it as Pip.

## Known flakes and harness limits

| Check | What has been seen |
|---|---|
| Chromium at 4× CPU, two-player handover | 33 ms frame p95 against 17.5 ms under load on main, and occasional long tasks or a missed observation of the turning class. A Linux runner frame is no substitute for ProMotion measurement. |
| Chromium, update during a puzzle | Intermittent timeout waiting for the new version after Next, including on main. This is distinct from the sibling-tab defect. |
| Chromium, update between two-player games | Intermittent timeout waiting for the new version after New game, on a loaded machine: 2 of 10 on main 9e25599 (24 December 2026). Cause unconfirmed. |
| Chromium, feedback/search and short interaction windows | A faster search can end before the required taps land. Shared-runner gaps can also trip the timing gate. Import timing and the first puzzle have had one-off late runs. |
| WebKit, Courses screen-change taps | GitHub Actions recorded a 2.3 s main-thread stall despite 2–10 ms responses once taps landed. It passed on retry. CI runs WebKit at normal speed with the existing 1 s limit. Squeezed Linux WebKit also has occasional unrelated stalls. |
| WebKit, Play here | A retry passed after Undo was still disabled following the computer reply on the first GitHub Actions run. There was also an isolated SE hit-test console error while the Stockfish worker loaded. |
| Review performance probe | An older stall seen before and after §39: after three failed searches the review could give up, and the tool would time out. Cause unconfirmed. |
| WebKit, Bea's Take back | On the first CI run of #122 (1 January 2027) “Take back gives you another go” failed twice on a console error, `sw.js due to access control checks`. It then passed on the re-run of the same commit and on #123. None of the 27 earlier green runs checked shows that error. Cause unconfirmed: the test's reload may cut off the service worker's own fetch. |
| WebKit offline reloads | Three cases are intentionally skipped in Playwright WebKit. Chromium gates these and the installed iPhone check remains open. |

Use the existing Node, Chromium (4× input test throttle) and WebKit suites in CI. The old verification file also records issues tied to the removed 3D renderer and replaced Home layouts.
