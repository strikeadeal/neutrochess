# Verification notes

What was checked, where, and what still needs a real iPhone. No iOS Simulator was available: the work was done in a Linux container, and the Simulator needs macOS and Xcode. So **nothing here was run on iOS itself.** The closest stand-ins were real WebKit on Linux (Playwright's WebKit 26.6, and WebKitGTK) and Chromium with iPhone emulation.

## The bots' blunders (DECISIONS.md §39)

**Nothing here was run on an iPhone.** It was checked in Node (the app's Stockfish 19 lite wasm, as shipped), against a referee (native Stockfish 16 at 1,500,000 nodes), and in Playwright's Chromium and WebKit, in a Linux container. The phone checks are at the end of this section.

### Checked here (Node and browsers)

- **The cause, measured.** Each level and Story rung played the rung above it and Stockfish, before and after, and every move was judged by the referee: 24–48 games per level, 16 for Neutro. Lichess rapid games were judged the same way as the human reference. DECISIONS.md §39 has the tables.
  - Before the fix, from Tomasz up, the queen for a minor came 8 to 50 times as often as from humans of the same rating, all of it from tunnel vision.
  - After, over 120 games each: none at Tomasz, Aiko, Dr. Ofori and the champion, and 1 at the captain (0.8 per 100 games; humans 0.5).
- **Unchanged where it should be.**
  - Pip, Rosa, Marco and Priya play the same move as before in 411 of 411 positions each, with the same random numbers. So their hanging pieces and missed mates are §33's.
  - Neutro plays the same move in 99 of 99 middlegame positions, and made no material blunder in 16 games.
- **Strength:** each changed level scored 44–59% against its current self over 48 games (the band is 30–70%). The ladder keeps its order: over 72 games a pair, each rung beats the one below 66–95%.
- **The review, hints, puzzles and Courses** read Stockfish's output exactly as before, and §33's checks say so on the final code:
  - the review's analysis matches the build before in all 154 positions of the four fixed games (move, score, second score, depth, nodes), and all 154 labels match;
  - puzzle verdicts: 0 of 2,091 wrong moves accepted, 312 of 312 mates, the solution seen winning in 330 of 391, as in §33;
  - `review.test.mjs`, `puzzles.test.mjs` and `courses.test.mjs` pass unchanged.
  - I tried switching them to the parser fix too. The labels and puzzle verdicts came out no better and the Courses check failed, so they kept the old reading (DECISIONS.md §39).
  - The first label comparison was itself flawed (the referee shared an engine with one review, so their hashes differed). `labels` is fixed, and the numbers above are from the fixed tool.
- **Unit tests** (`npm test`): 131 of 131.
  - On the pre-fix engine (`c0c7023`), 11 of the new and changed tests fail, including all five example games in `test/fixtures/blunders/`. The other three new ones pin behaviour that was already right.
  - Before the fix was committed, the branch's CI failed at its unit-test step, as it should have.
- **End to end** (`CI=1`, `tools/runner-fonts.conf`), Chromium and WebKit together: 383 passed and 3 skipped (WebKit's offline reloads, as before), with no retries needed. The review there analysed G3's 79 positions in 8.9 s.
- **Measured in WebKit pinned to two cores** (`tools/perf.mjs`), before (`c0c7023`) and after, medians of three runs each with the builds alternated (DECISIONS.md §39 has the table):
  - first tap at launch 347 → 323 ms;
  - first computer move: Tomasz 1.03 → 1.13 s, Neutro 0.81 → 0.77 s;
  - hint 0.80 → 0.81 s;
  - Neutro's middlegame reply 1.28 → 1.32 s;
  - full review 8.5 → 8.2 s;
  - memory with both engines searching 481 → 483 MB.
  - **None of it is slower beyond noise.** Tomasz's first move is a book move whose code didn't change, and its samples overlap (0.97–1.31 s before, 0.90–1.26 s after). Neutro's samples overlap too. The same Neutro searches timed in Node took 12.8 s before and 12.0 s after over 12 positions.
  - **A review stall, older than this change:** in 1 of 8 runs on this build and 1 of 8 on the build before, the full-game review gave up after three failed searches and never finished. I didn't find the cause.
- **Saves and settings:** no key, field or value added; `store.js` unchanged.

### What I couldn't verify

- **Anything on iOS**, as in §33: Safari's WebAssembly speed, thermal throttling and memory limits. Two Xeon cores stand in for the A16.
- **How the levels feel.** The numbers say the queen for a minor is gone and the strength is kept. Whether depth-4 Aiko feels like a 1500 player is a judgement made at the board.
- **The human reference** is Lichess online rapid, on a different rating scale from §12's labels, with no games below 400. Pip and Rosa have nothing to compare with.
- **Small samples:** 24–48 judged games per level, 120 for the queen for a minor. Zero in 120 games still allows up to about 2.5 per 100 (95% bound).

### On your iPhone 14 Pro (about 15 minutes)

- [ ] **Update first.** Open the app on wifi once so this version installs, then relaunch.
- [ ] **Aiko, the captain or Dr. Ofori:** play a game. Leave a piece defended where their queen can take it: they don't take it. They can still lose a piece to a tactic a few moves deep.
- [ ] **Tomasz:** he still drops pieces now and then, but doesn't take a defended piece with his queen.
- [ ] **Pip and Rosa** still hang pieces and miss mates as before.
- [ ] **Speed:** against Tomasz as Black the first move comes in about 1 s; against Neutro within about 3 s. Neutro's middlegame replies take 2 s or less, as before.
- [ ] **Review:** finish a game and open it; the labels and accuracy read as they did.

## The design review's fixes (DECISIONS.md §38)

**Nothing here was run on an iPhone.** Checked in Playwright's Chromium (iPhone 13 emulation) and WebKit at 393×852 with the 14 Pro's insets, with `tools/runner-fonts.conf`.

### Checked here (browsers)

- **The review's four checks**, as tests in `design-review.spec.js` (all pass in Chromium and WebKit):
  - With a game in progress, Home's button reads "Continue against Aiko · Move 2 · Your move" and reopens that same saved game; Up next's "New game against Aiko · Computer · as Black · Move feedback on" asks first, Cancel keeps the game, New game replaces it with your set-up. Once the game is over the button replays your set-up again and the row goes. A two-player game reads "Continue Ada v Ben".
  - Today's puzzle done and another unfinished: Puzzles' button reads "Continue the puzzle · Rated 1418 · White to play" before and after changing Difficulty and Theme, and opens the saved puzzle, not a new one.
  - Courses with work due show their count at the right edge, lined up to the pixel; the two courses finished before their new lines (the review's Italian and Scotch Gambit) show "3 due" there and "Complete · 3 lines added · 3 due" in their detail; a finished course with nothing due keeps its check. The headline counts across all courses; the button names the course it drills.
  - Scrolled to the end, the last course row is above the pinned button and opens on a tap at its centre, at normal and 28 px root text.
- **The other findings**, in the same spec: the beaten key on Computer (and none before anyone's beaten), "Your record:", no level meter; Story's heading "2 of 10 rungs climbed." and a strip with every portrait one size; who moves first under Two players' button and in the import sheet; "Import a position" with its chevron and FEN/PGN caption; the bar's glyphs all in the text's colour with one brass tab and every name on one line, at normal and large text.
- **A bug the suites found, fixed:** my new Home helper was named `newGame`, which hid the app's own `newGame()` inside the same scope, so the result card's Rematch started your Home set-up instead of the rematch. Three existing specs (Play here, the review's new-game, the rematch path in `nav.spec.js`) failed on it; it's renamed and they pass.
- **Existing specs updated** for the new words ("2 of 10 rungs climbed.", "due across all courses", "Drill 1 Italian Game line", "Your record: 1 win", "Bob moves first as White", "2 players"), and three that pressed Home's button to start a new game over one in progress now use the New game row.
- **Saves and settings:** no key, field or value added; `store.js` unchanged.
- **Full suites** here, on the final code (`CI=1`, runner fonts, port 4178; retries allowed, none needed):
  - unit: 118 of 118;
  - Chromium and WebKit together: 383 passed and 3 skipped (WebKit's offline reloads, as before), nothing flaky. That includes the 11 new tests in each browser.
- **GitHub Actions on `dc8561d`:** unit 118 of 118; Chromium 193 passed; WebKit 189 passed, 3 skipped (its offline reloads) and 1 flaky, which passed on retry.
  - The flaky test was "buttons work immediately after every Courses screen change". Every timed tap answered in 2–10 ms, but one tap waited behind a 2.3 s main-thread stall (the retry's worst was 314 ms; WebKit's CI limit is 1000 ms).
  - **Not caused by this change.** The test and the Courses screen's code are unchanged.
    - Run 15 times here, `main` stalled over 100 ms in 4 runs (115–131 ms) and this branch in 3 (134–144 ms).
    - `main`'s own CI runs show the same in this test (429 ms on `174aa31`).
    - The workflow notes 0.6–1 s stalls from GitHub's shared runners in the WebKit step.
  - In 20 more runs here, the one stall over 100 ms delayed the tap on a course in the Courses module. I didn't find what runs then.
- **Speed:** the first tap after opening Home and after each module switch (`responsive.spec.js`) stays within budget. Chromium at 4× CPU: worst answer 38.9 ms. WebKit: Home 14 ms, each module switch 2–7 ms.
- **Screenshots** at 393×852 with the 14 Pro's insets, normal and large text: `review/design-review/` (22, the same set as §37's). §37's `review/modules/after/` is the before. `docs/home.jpg` retaken.

### What I couldn't verify

- **Anything on iOS**, as before: VoiceOver's real speech of the new labels, Dynamic Type beyond AX1, Safari's rendering of the new bar glyphs.
- **Whether "2 players" reads well to you** beside the other five names. It fits; the call is yours.

### On your iPhone 14 Pro (about 5 minutes)

- [ ] **Home with a game in progress:** the brass button says "Continue against …" with the move under it and goes back to that game. Up next's first row says "New game against …"; it asks before replacing the game.
- [ ] **Puzzles with a puzzle unfinished:** change Difficulty; the button still says "Continue the puzzle · Rated … · White/Black to play", and that puzzle opens.
- [ ] **Courses:** every course with lines due has its count at the right edge. Scroll to the end at your normal text size and at a large one: the last course clears the button.
- [ ] **The bar:** only the tab you're on is coloured; "2 players" sits on one line.

## Home as five modules (DECISIONS.md §37)

**Nothing here was run on an iPhone.** It was checked in Playwright's Chromium (iPhone 13 emulation, 4× CPU in the timing tests) and Playwright's WebKit, at 393×852 with the 14 Pro's insets (`?debugsafe=59,34`) and with `tools/runner-fonts.conf` (so text is as wide as on GitHub's runner). WebKit was also run squeezed, on one core shared with a busy loop.

### Checked here (browsers)

- **Before the change:** `main` (`174aa31`) here, full suites in `CI=1` mode, run in a separate checkout. Chromium and WebKit: 352 passed and 3 skipped (offline reloads Playwright's WebKit can't do). 1 was flaky: Chromium's "Start from a position … (throttled CPU)", which passed on retry. That run shared the machine with my own runs, so its timing tests had competition.
- **Tap counts:** `nav.spec.js` walks every path in DECISIONS §37's table by tap, counting taps, in 11 tests. Each test seeds its saves and launches the app fresh, so every path starts from a cold launch. All pass in Chromium and WebKit.
- **The bar** (`home.spec.js`): checked at SE, 393×852, and 393×852 with large text (AX1, 28 px). Six items in one row, each at least 44 pt, labels fitting at a fixed 11 px. The bar's items end 34 pt above the screen's foot (818 pt at 393×852), the start button sits above the bar, the scroll view ends at the button, and nothing is clipped. Measured at 393×852: items 65.5 × 68 pt, button 686–739 pt.
- **No feature lost:** each feature is covered by an existing spec that was updated to reach it through the bar, and all of them pass:
  - resume rows for the game, puzzle, Story game and course line;
  - the line-up with ticks, records and nameplates; colour, move feedback and Start from a position;
  - two-player names, head-to-head and Turn the board;
  - the ladder and club rules; puzzle rating, puzzle of the day, theme and difficulty;
  - every course and what's due; Records and Settings.
- **Saves and settings:** no key, field or value was added; `store.js` is unchanged. Choosing a module no longer writes `settings.mode`.
  - `home.spec.js`: settings saved by the previous release load and are written back byte for byte the same.
  - Four specs build older releases from git and run them over this release's saves: `story-old`, `course-old`, `course-lines-old` and `from-old`. They pass.
- **Offline and updates** (`offline.spec.js`): an update still waits through Home, the modules, a story card and a Story game, and installs only as a new game starts. While you're in a module, the update dot shows on the bar's Home.
- **Accessibility** (`home.spec.js`):
  - The bar is one tablist named "Home and the ways to play", and each module is a tab panel named by its tab.
  - Arrow keys move through the six and wrap; each module has a heading.
  - Focus lands on the first row of Home, or on the module's own tab.
  - Large text (AX1) at SE and 393×852 has nothing clipped and every control at least 44 px.
  - Reduced motion: Home, Records and Settings appear without sliding.
- **Idle:** Home requests no animation frame and runs no animation over a second (`responsive.spec.js`, new).
- **Speed:** the first tap after opening Home and after each module switch, in Chromium at 4× and in squeezed WebKit against `main`. The numbers are in DECISIONS §37 ("As built"). In short:
  - Chromium answers in 5–63 ms, within the 100 ms budget.
  - Squeezed WebKit is as fast as `main` or faster at every step.
  - Neither build meets 100 ms everywhere under that squeeze.
- **Bugs the suites found, fixed before merging:**
  - A focused Up next row lost focus when Home redrew.
  - The update dot was out of sight in a module.
  - Up next redraws made the page jump in WebKit (Chromium's scroll anchoring hid it).
  - Resetting the scroll after a module's redraw forced a layout inside the tap.
  - Opening Home for the first time after launch took twice main's script time, so the hub is now built in advance.
- **Full suites** here, on the final code (`CI=1`, runner fonts, retries allowed but none needed):
  - unit: 118 of 118;
  - Chromium: 182 of 182;
  - WebKit: 179 passed and 3 skipped (the offline reloads).
- **Screenshots** at 393×852 with the 14 Pro's insets, normal and large text: `review/modules/before/` (`main`) and `review/modules/after/`, 22 each. The set: first launch, Home with everything in progress (and its end), Home after some play with nothing in progress, each of the five modules, and Computer's and Courses' ends. `docs/home.jpg` is the new Home with everything in progress.
- **Two of my local runs were wrong, and were rerun:**
  - Port clashes: `course-lines-old.spec.js` serves an old release on 4176 and `from-old.spec.js` on 4175. My own servers were on those ports, so one run failed and others silently tested the new build in place of the old one. The final runs used port 4178, and GitHub uses 4173.
  - One Chromium run measured Records over the game at 101 ms, against a 100 ms budget. It measured 22–37 ms in three reruns, and 26 ms on `main`'s run here.

### What I couldn't verify

- **Anything on iOS:** the safe areas, the home indicator, Safari's rendering of the bar, VoiceOver's real speech, and Dynamic Type beyond AX1.
- **Speed on the A16.** The squeezed WebKit run approximates a slow device; it isn't an iPhone, and Safari's own scheduling isn't measured.
- **Safari's scroll anchoring.** I rely on Playwright's WebKit having none. Home now keeps its place itself, so either way it should hold, but that's inferred.
- **Whether it reads as well as Chess.com's app to you.** The structure is taken from it; the look is NeutroChess's own. That's a judgement for you.

### On your iPhone 14 Pro (about 10 minutes)

- [ ] **The update.** Open the app and let the new version install (it waits until you're between games). Anything you had in progress (a game, puzzle, Story game or course line) comes back exactly where it was, and your settings are as you left them.
- [ ] **Home.** The bar sits above the home indicator, and the brass button above the bar. Scroll to the end of Home: the last row clears the button.
- [ ] **The bar.** Tap each of the six. Each answers at once, its name and glyph turn brass, and the module opens at its top.
- [ ] **One tap from Home:**
  - Home's button plays your last computer set-up.
  - Puzzle of the day opens today's puzzle (its board appears on the row after a moment).
  - Story's row plays the next rung.
  - Courses' row starts the next step.
- [ ] **Story.** The strip of ten portraits: beaten ones ringed in brass, the next one larger.
- [ ] **VoiceOver.** Swipe through the bar: it reads "Home, tab, 1 of 6" and so on. In each module, the title is read as a heading.
- [ ] **Larger Text** at AX1 or above: rows grow and wrap, and the bar's labels stay the same size and fit.
- [ ] **Reduce Motion** on: Home, Records and Settings appear without sliding.
- [ ] **Offline** (Aeroplane Mode, then relaunch): Home opens, and Puzzle of the day still shows its board.

## More lines in each opening course (DECISIONS.md §36)

**Nothing here was run on an iPhone.** It was checked in Node (Stockfish's WASM build, as the app ships it) and in Playwright's Chromium with iPhone emulation at 393×852 with the 14 Pro's insets (`?debugsafe=59,34`), using `tools/runner-fonts.conf` so text is as wide as on GitHub's runner. WebKit is the pull request's GitHub Actions run.

### Checked here (Node and Chromium)

- **Coverage, before and after** (`tools/course-coverage.mjs`, 200 games per opponent per course): the table in DECISIONS §36. The "before" run used `main`'s `course.js`.
- **Every move, by the app's own review** (`test/courses.test.mjs`): all 39 lines pass at the review's 50,000 nodes, the 14 new ones (249 plies) included. Your 128 new moves are Book, Best, Excellent or Good; the opponent's side has 2 Inaccuracies (11…c6 and 6.g4), which the rule allows. The per-course counts are in DECISIONS §36.
- **The first lines are untouched:** a unit test pins each course's first line ids and order, and a digest of every first line's moves (the same digest as on `main`).
- **A finished course isn't failed** (unit and e2e): with the Italian's first three lines learnt, its row keeps the tick and reads "3 lines learnt · 3 new"; the course reads "The first 3 lines are learnt. 3 new lines to learn."; each new line is "New"; the start button offers line 4. Learning all six makes it Complete.
- **Existing progress kept** (`courses.spec.js`, new test): saves from before this change (a finished Italian, two other lines learnt, and a Caro-Kann drill five moves in with another line queued). Nothing is rewritten at launch; the drill resumes where it was, finishes clean, and changes only its own line; Next goes to the queued line; every other entry is byte for byte the same.
- **The release before reads these saves** (`course-lines-old.spec.js`, new): `de67eaa` built from git, over saves with progress on new lines and a drill of a new line 18 plies in. It resumes and finishes that drill, records it, keeps every other entry, and shows the Italian as Complete.
- **The review's course link** prefers the player's side where a White and a Black course share a position (unit test); the existing e2e link test passes.
- **Notes fit** their three-line box at 393 and 375 pt in GitHub's fonts (the e2e note test, every note of every line). Four summaries were shortened to pass.
- **Note claims on the board:** a script checked what each note says attacks, pins or guards what; one false claim was found and fixed (DECISIONS §36).
- **Full suites** (`CI=1`, runner fonts): unit 118 of 118. Chromium e2e 177 passed and 1 flaky: the two-player handover frame check (`responsive.spec.js`), a known flake on main in this container (noted further down this file), which passed on retry. That run was before the review-link fix; after it, the course specs (`courses.spec.js`, `course-old.spec.js`, `course-lines-old.spec.js`) passed 20 of 20 and the unit suite 118 of 118. On GitHub (PR #41, commit `b30599a`): unit 118 of 118, Chromium 178 of 178, and WebKit 175 passed with 3 skipped (the offline reloads Playwright's WebKit can't do), with nothing flaky. The commit after `b30599a` only adds this line.
- **Screenshots** at 393×852 with the 14 Pro's insets, in `review/courses/`: `393-14-longest` and `-15-longest-end` (the Nimzo-Indian, the longest course screen, at the top and scrolled to the end: nothing under the start button), `-16-finished-list` and `-17-finished-course` (the Italian finished before its new lines: the tick, "3 lines learnt · 3 new", and the new lines marked New). `-01`, `-02`, `-03`, `-10` and `-12` were retaken for the new counts.

### What I couldn't verify

- **Whether the notes teach well.** I wrote them from standard opening theory. The moves are engine-checked and the concrete claims are board-checked; the plans and advice are my judgement, and no coach or club player has read them.
- **How real people play against these courses.** The coverage numbers are for NeutroChess's computer opponents; a human opponent will leave a course elsewhere.
- **The Caro-Kann's 6.g4** is an Inaccuracy by White by the review: the line teaches the answer to a move the opponents choose about 1 time in 10 there. 6.h4 is a little more common (DECISIONS §36).
- **WebKit** isn't installed here: its results are GitHub Actions' (above).

### On your iPhone 14 Pro (about 5 minutes)

- [ ] **Home → Courses.** If you'd finished a course before, its row keeps the tick and reads "3 lines learnt · 3 new" (or 2 new). Nothing you'd learnt shows as not learnt.
- [ ] **Open the Nimzo-Indian** (the longest course). Scroll to the end: line 6 clears the start button, and the description reads whole at your text size.
- [ ] **Learn one new line,** for example the Caro-Kann's "2.Nf3, and 6.g4". The notes fit the box, the board doesn't move, and Drill after Learn works as before.
- [ ] **If you had a drill in progress** when you updated, it continues where it was.

## Two more courses: the Scotch Gambit and the King's Indian (DECISIONS.md §35)

**Nothing here was run on an iPhone.** It was checked in Node (Stockfish's WASM build, as the app ships it) and in Playwright's Chromium with iPhone emulation, using `tools/runner-fonts.conf` so text is as wide as on GitHub's runner. WebKit is the pull request's GitHub Actions run.

### Checked here

- **Every move, by the app's own review** (`test/courses.test.mjs`, 13 of 13): 7 new lines, 135 plies, all legal, none ending the game on the way. Stockfish at the review's 50,000 nodes, from an empty hash.
  - **Scotch Gambit, White's 31 moves:** 18 Book, 8 Best, 3 Excellent, 1 Great (7.Qd5+) and 1 Brilliant (6.Bxf7+).
  - **King's Indian, Black's 38 moves:** 31 Book, 3 Best, 3 Excellent and 1 Good.
  - No Inaccuracy or worse by either side, in either course.
  - Also passed: the repertoire is consistent within each course, and a game that reaches the end of each line links back to it.
- **On the board** (`courses.spec.js`, a new test): the Scotch Gambit's f7 trick learnt as White, and the King's Indian's Four Pawns as Black, from the first move to the summary, through Home's Courses tab and each course's screen. White's 1.d4 plays itself, the board is turned for Black, and the progress is saved.
- **The notes fit:** every note of every line, the new ones included, fits its three-line box at 393×852 and 375×667 in GitHub's fonts. The longest new pair is 111 characters.
- **Layout with six courses:** Home's Courses tab and the course screens at SE and 393×852, with and without large text (AX1): nothing clipped, every control reachable and at least 44 px.
- **Specs run before the full suite** (courses, home, nav and the previous release over course saves): 43 of 43.
- **Full suites:** all pass.
  - Here (`CI=1`, runner fonts): unit 112 of 112, Chromium 173 of 173.
  - On GitHub (PR #38, commit f960432): unit 112 of 112, Chromium 173 of 173, and WebKit 169 passed with 3 skipped (offline reloads Playwright's WebKit can't do).
  - WebKit also had 1 flaky test: board.spec's SE hit test (black), the first test in the run. It failed only on a console error (WebKit refused `stockfish-19-lite-single.js` "due to access control checks"), then passed on retry.
  - That error isn't in the previous 11 CI runs. This change doesn't touch the board, the engine or how it loads, but I couldn't find the cause: WebKit isn't installed here.
- **Size:** only `course.js` changes, +5,671 B (+1,552 B gzip). Same 27 precache files.
- **Screenshots** at 393×852 with the 14 Pro's insets, in `review/courses/`: `393-02` (the list, six courses), `-10` the Scotch Gambit, `-11` Learn before 6.Bxf7+, `-12` the King's Indian, `-13` Learn before 10…f5.

### What I couldn't verify

- **Whether the notes teach well.** As in §32, I wrote them from standard opening theory, and no coach or club player has read them.
  - Checked: every move is legal and engine-approved.
  - Checked on the board: the concrete claims, for example that Bb5 pins the c6 knight to the king, that Qc2 hits e4 a second time, that Re8 and Nf6 both attack e4 with only the c3 knight guarding it, and that material is level after 9.Qxc3 in the f7 trick.
  - Not checked: whether the plans are explained well for a beginner, or whether a coach would call an idea essential that the notes leave out.
- **The lines are short on purpose (17 to 22 plies),** and both courses leave out sidelines (DECISIONS.md §35). A real opponent will leave the course sooner than in a full repertoire book.
- **"Engine-checked" means Stockfish at the review's 50,000 nodes,** which is what the brief's rule asks for. A deeper search could rank some moves differently.

### On your iPhone 14 Pro (about 5 minutes)

- [ ] **Home → Courses.** The six courses scroll, and the King's Indian row (the last) reaches above the start button.
- [ ] **Scotch Gambit → Against 5…dxc3.** Learn it. The two notes before 6.Bxf7+ fit the box at your text size, and VoiceOver reads "bishop takes f7, check".
- [ ] **King's Indian → any line.** The board is from Black's side, White's first move plays by itself, and Drill after Learn works as in the other courses.

## Home, reorganised (DECISIONS.md §34)

**Nothing here was run on an iPhone.** It was checked in Playwright's Chromium (iPhone emulation, 393×852 with the 14 Pro's 59/34 insets faked by `?debugsafe=59,34`) in a Linux container, and in Playwright's WebKit on GitHub Actions. The phone checks are at the end of this section.

### Checked here (browsers)

- **The diagnosis** was measured on the shipped build before any code (`review/nav/before/`, and the numbers in DECISIONS §34).
- **Every path in §34's tap-count table** is walked by tap with the taps counted (`nav.spec.js`, 8 tests): resuming each of four things in progress, back to a game from a puzzle, a new game at launch, from a game and from the result card, a rematch, two players and a puzzle from the Computer tab, colour and feedback, today's puzzle, a setting, Records, Story's next rung and a replay in and outside your room, the next drill and a chosen line, and Start from a position.
- **Layout:** the five tabs on one row at 393 and 375 pt, and split between games and practice with large text, every tab at least 44 pt with its label whole; every tab of Home, the Courses screen and the ladder at the top and bottom of the scroll, at SE and 393×852, normal and large text, with nothing clipped and every control reachable (`home.spec.js`, `courses.spec.js`, `story.spec.js`).
- **The stills** (`review/nav/after/`, 24 files) were looked at one by one against the before set: first launch, no game, everything in progress (and scrolled), each tab, Story, Courses, one game in progress, each at normal and large text.
- **Keyboard and VoiceOver paths:** arrow keys move across all five tabs and wrap; choosing a tab never opens a card; Playwright's accessibility tree has one tablist named Play with five tabs (the two groups are layout only); the In progress rows keep their VoiceOver labels word for word.
- **First tap after a change:** `responsive.spec.js`'s throttled dead-button checks now switch through all five tabs, open a story card from Home's room, open the ladder from Home, and open a course from Home's list.
- **Unit tests** (`npm test`): 112 of 112.
- **End to end** (`CI=1`, as CI runs them):
  - **Chromium here** (the runner's fonts, 4× CPU throttle): 171 of 172 on the first full run. The failure was mine: Options' Home line, "Every way to play", wrapped with the runner's wider fonts, so its row was taller than the others and `home.spec.js` caught it. It now reads "Play anything", and `home.spec.js` then passed 20 of 20.
  - **GitHub Actions on `70387ce`:** Chromium 172 passed. WebKit 168 passed, 3 skipped (its offline reloads, as before) and 1 flaky: "Play here: a new game from where the review stands", which passed on retry. It's already listed below as flaky in WebKit; this time Undo was still disabled after the computer's reply. That test never opens Home. The commit after `70387ce` only adds this entry.

### What you need to check on the iPhone 14 Pro (installed from Safari)

1. **Home with nothing in progress:** five tabs in one row under the header, Computer chosen; "Two players" on two lines; nothing under the Dynamic Island; the start button clear of the home indicator.
2. **Everything in progress** (a game, a Story game, a puzzle, a course line): one list at the top with four rows, no brass in it; the line-up's second row fully above the start button.
3. **Each tab:** tap Story: "N rungs climbed. X is next.", your room's plates, The Ladder row, and the start button naming the rung. Tap Courses: what's due, four courses, and the button naming the drill. Tap a course: its lines, and Back returns to Home.
4. **The first tap after switching tabs** (especially Story, which draws three or four portraits) answers at once at 120 Hz.
5. **Larger Text** (Settings → Accessibility → Display & Text Size, the first accessibility size): the tabs split into two rows, Computer · Two players · Story, then Puzzles · Courses; nothing cut.
6. **VoiceOver:** swipe through Home: Records, Settings, each In progress row, then the five tabs. Each should be announced as a tab, with Safari counting five (Playwright's accessibility tree has one tablist of five; I couldn't listen to VoiceOver). Double-tap Story: nothing plays until you double-tap the start button.
7. **Launch:** close the app on the Story tab with no Story game; it opens on Story. Do the same on Courses: it opens on Courses (not the Courses screen).
8. **Reduced motion:** Home, the ladder and the Courses screen appear without sliding.

## Stockfish as the engine (DECISIONS.md §33)

**Nothing here was run on an iPhone.** It was checked in Node, in Playwright's Chromium and in Playwright's WebKit (the engine iOS Safari uses), in a Linux container. The phone checks are at the end of this section.

### Checked here (Node and browsers)

- **Every level against its old self** (`tools/calibrate.mjs`, Node, the shipped wasm against the house engine rebuilt from `101ea79`): all nine settings that were meant to keep their strength scored 42–58%, inside the agreed band of 30–70% (DECISIONS.md §33 has the table). Neutro, which was meant to get stronger, won all 8 games against its old self at 600,000 nodes (and 7 of 7 at the 1,000,000 tried first).
- **Pip and the low levels still play like beginners:** mate-in-one and free-queen rates within a few points of the old levels (Pip: 63% and 55%, against 59% and 60%), and their mistakes still come from the 1-ply tunnel vision.
- **The steps:** in normal play each level beats the one below it 73–95% (the old ladder: 78–98%). In Story the captain and the champion sit between their neighbours, but the steps around them are smaller than before (the captain beats Aiko 55%, was 80%; the champion beats Dr. Ofori 65%, was 88%), and the last one is far bigger: Neutro beat the champion 12–0 (was 69%). Story's boss is now a wall; DECISIONS.md §33 says why I left it.
- **The review's categories** on four fixed games (154 moves): 82 keep their category. Of the 72 that change, a referee search at 40 times the budget agrees with the new label on 45 and with the old on 13.
- **Courses:** every line passes the check against Stockfish (15 lines), after one reorder in the Italian's …d6 line (7.h3 before castling). The controls fail as they should.
- **Puzzle verdicts:** the unit tests pass against Stockfish. §22's measurement over every tenth shipped puzzle: 0 of 2,091 wrong moves accepted, 312 of 312 mates found.
- **Unit tests** (`npm test`): 112 of 112, including a complete game at every level, a search stopped midway, and the same move from the same request on two engines.
- **End to end** (`CI=1`, as CI runs them):
  - **WebKit:** 158 passed, 3 skipped (its offline reloads, as before), with no retries. The review there analysed G3's 79 positions in 10.5 s.
  - **Chromium** (4× CPU throttle): 159 of 161 on the first run. One failure was mine: the new 7.h3 note in the Italian overflowed its box on the iPhone SE. I shortened it, and `courses.spec.js` then passed 12 of 12.
  - The other Chromium failure is the two-player handover frame check, a known flake in this container (see the notes below). Each failure is one missed frame: p95 33 ms against 17.5. Run 4 times each, it failed 2 of 4 on this branch and 1 of 4 on `101ea79`. That game never asks the engine for a move, and the frames are measured from about 3 s after launch, when Stockfish has normally finished loading (the computer's first move comes at about 1.1 s in the table below).
- **Measured in WebKit pinned to two cores** (`tools/perf.mjs`), before and after, medians:

| | Before (house engine) | After (Stockfish) |
|---|---|---|
| Options opens after the first tap at launch | 434 ms | 443 ms |
| Worst input delay, 8 taps while the engine starts | 34 ms | 81 ms once, otherwise 6–10 ms |
| First computer move after launch: Tomasz / Neutro | 1.19 / 2.87 s | 1.13 / 2.83 s |
| Hint, middlegame | 1.32 s | 1.31 s |
| Neutro's reply, middlegame | 2.08 s | 1.84 s |
| Full-game review (78 moves) | 6.6 s | 11.3 s |
| Memory, page process, both engines searching | 376 MB | 482 MB (496 at most) |

  Medians of six runs (review and memory: four), the builds alternated on the same cores. Everything you wait on to play is the same or quicker; the review is 1.7 times slower but fills in move by move.

- **Offline:** with the web server stopped, the installed app in WebKit still got the computer's first move, so the wasm came from the service worker's cache (`tools/perf.mjs`, both rounds). In Chromium, `offline.spec.js` plays the computer and has a puzzle move judged with the network off.
- **WebKitGTK (`tools/webkit-check.mjs`)** wasn't re-run; Playwright's WebKit was.

### What I couldn't verify

- **Heat and battery.** I can't measure how warm the phone gets. Neutro searches 600,000 nodes a move and the review 79 positions of 50,000; with feedback on, two Stockfish instances search at once while Neutro thinks.
- **Memory on iOS.** WebKit on Linux reports 482 MB (376 MB before) for the page with both engines searching. iOS kills a page that uses too much, at a limit I can't see from here.
- **Speed on the A16.** Two Xeon cores at 2.1 GHz stand in for it; I expect the phone to be faster per core, but Safari's WebAssembly and thermal throttling aren't measured.

### On your iPhone 14 Pro (about 15 minutes)

- [ ] **Update first.** Open the app on wifi once so this version installs (1.2–1.9 MB more than before, for the engine), then relaunch.
- [ ] **No dead buttons.** From a cold launch, tap Options as fast as you can: it opens at once.
- [ ] **The first move.** Start a game as Black against Neutro: its first move comes within about 3 s, with no stall. Against Tomasz, about 1 s.
- [ ] **Hint and review.** A hint in the middlegame takes about 1.5 s. Finish a game and open it: the review fills in over about 10 s.
- [ ] **Memory.** Play a game with move feedback on, review it, solve a few puzzles, go Home and back. The app never reloads by itself (that's iOS killing it for memory).
- [ ] **Heat.** Play Neutro for a whole game with move feedback on, then review it. Note whether the phone gets noticeably warm.
- [ ] **Offline.** Turn on Airplane Mode, force-quit and relaunch. Play a move against Tomasz, ask for a hint, and solve a puzzle with a different winning move, which needs the engine's verdict.
- [ ] **Strength by feel.** Pip still hangs pieces and misses mates; Neutro feels clearly stronger than before.

## Courses: opening lines to learn and drill (DECISIONS.md §32)

**Nothing here was run on an iPhone.** Everything was checked in Chromium with iPhone 13 emulation and in Node, in a Linux container. Playwright's WebKit isn't installed here, so the WebKit run is the pull request's GitHub Actions run.

### Checked here (browser and Node)

- **Every line, by the app's own review** (`test/courses.test.mjs`, Node). The courses have 15 lines and 242 plies. Every move is legal, and no line reaches mate, stalemate or a draw on the way. Every position was searched at the review's budget (50,000 nodes, no time cap, so the result is the same on any machine) and classed the way the post-game review classes a move:
  - **your moves** (the side the course teaches): 124 moves: 72 Book, 19 Best, 14 Excellent, 19 Good, and no Inaccuracy;
  - **the opponent's moves:** 118 moves: 66 Book, 21 Best, 14 Excellent, 7 Good, and 10 Inaccuracies, the kind of move club players actually make;
  - nothing is a Mistake, Missed chance or Blunder.
  - **Controls:** the check fails a line with a blunder added (9.Qb3?? in the Giuoco Piano), with a Mistake added (6…Nf6 in the Caro-Kann Classical, for either side), and with an Inaccuracy by the learner (2…e6 in the Queen's Gambit when learning Black).
  - Also checked: the repertoire never asks two different moves of you in one position, no line is a prefix of another, and every note fits its limits.
- **The flow, end to end** (`courses.spec.js`, 12 tests):
  - From Home: open a course, learn a line, drill it, make a mistake, get the lit piece, then the arrow, finish, and see the progress on the Courses screen and Home's card.
  - The saved games, puzzles, Story and records are byte for byte the same afterwards.
  - **Leaving partway** (a reload, as when iOS kills the app) comes back to the same move. A drill killed with a wrong move still on the board comes back with that move gone, the miss kept and the piece still lit. With nothing in progress, launch opens the Courses screen on the course you had open. Home's Continue card says where you are ("Move 2 of 8").
  - Every note of every line fits its box at 393×852 and 375×667, and the board never moves while you play.
  - The Courses screen at SE and 393×852, with and without large text (AX1): nothing clipped, every control reachable and at least 44 px.
  - Also covered: Play here (the abandon sheet when a game is in progress, and the game isn't recorded), the game report's link (and none for a Sicilian), reduced motion, and what a line leaves out: Undo and Resign are hidden, and Options can't share or report.
- **The release before this one over these saves** (`course-old.spec.js`, built from `3babd0f`). It plays its own game, opens the Computer tab, has no Courses card, keeps `settings.course` when it writes settings back, and leaves both course keys byte for byte the same. This holds with a game saved, and with only course saves.
- **Tap response** (`responsive.spec.js`, Chromium, 4x CPU throttle). Taps straight after each Courses screen change were answered in 6 to 39 ms. The worst input delay was 12.3 ms and the longest main-thread gap 116 ms, against budgets of 100 and 250 ms.
- **Full suites** (`CI=1`, GitHub's fonts via `tools/runner-fonts.conf`):
  - **Unit:** 109 of 109.
  - **Chromium, locally:** 161 of 161, with no retries.
  - **GitHub Actions on `3e26daf`:** Chromium 160 passed and 1 flaky, and WebKit 158 passed with 3 skipped (its offline reloads, as before).
  - **The flaky test was a fault in the test, not in this change:** "puzzles work offline…" plays a move that isn't the puzzle's, then always tapped the queen in the promotion picker. In 3 of the 3,000 puzzles the puzzle's move is a queen promotion, and the move the test picks is a rook promotion of the same pawn. When one of those was drawn (`a1dai`, b2b1q, as on CI), the tap played the puzzle's own move. The test now taps the piece of the move it chose.
- **A pass-and-play fault this branch exposed:** see DECISIONS.md §32, "A fix outside Courses". duo.spec's rematch test failed 4 of 4 here, and 1 of 2 on main, with the board refusing taps after Rematch.
  - The cause was traced in Chromium, logging every frame: once the result card had made the game inert, the next turn left the scene's squares unhittable and unfocusable from its first frame.
  - Any style change on the scene cleared it.
  - With the fix, the test passed 5 of 5, twice.
- **GitHub's fonts:** the first CI run failed three course layout tests, because DejaVu is wider than the fonts here. Two notes overflowed at 375 pt (shortened), and a tall row scrolled under the header was counted as covered (the helper fixed). With `tools/runner-fonts.conf`, all 12 course tests passed.
- **Size:** the precache grew by 49,764 B (14,787 B gzip), and the JavaScript by 45,681 B (14,107 B gzip). DECISIONS.md §32 has the table.
- **Screenshots** at 393×852 (Chromium, device scale 2, 59/34 pt insets), in `review/courses/` (`tools/course-shots.mjs`): Home's card, the course list, a course, Learn, a drill, a mistake, the help after a second miss, a completed line, and the progress it made.

### What I couldn't verify

- **Whether the explanations teach well.** I wrote the notes myself from standard opening theory, and no coach or club player has read them. What was checked:
  - every move they name is legal and is the line's move;
  - no move they recommend is marked as an error by the review;
  - where a note makes a concrete claim (a piece attacks a square, a move would drop a piece), it was checked with the rules core or the engine. One claim failed that check, the London's …Bf5 "trap", and the line was changed to avoid it.
- **What wasn't checked about the explanations:**
  - whether the plans they describe are the best plans;
  - whether they're pitched right for a beginner;
  - whether they leave out an idea a coach would call essential;
  - whether a note oversimplifies ("the usual plan").

  Australian spelling and plain English were checked by reading, not by a tool. A club player reading `src/course.js` would settle this; it's plain move text with each note in braces.
- **"Checked by the engine" means the app's engine at the review's depth**, which is shallow next to Stockfish. The brief's rule is the app's own review categories, and that's what was checked. A stronger engine could rank some opponent moves differently.
- **WebKit, until the pull request's CI run finishes,** and everything on the phone (below).

### On your iPhone 14 Pro (about 10 minutes)

- [ ] **Layout.** Go to Home → Puzzles → Opening courses. The card sits above the start button, the Courses screen's header clears the Dynamic Island, and its start button clears the home indicator.
- [ ] **Learn.** Learn a line (the Caro-Kann's Classical is the longest). The note box under the top panel shows all of each note at your text size, and the board doesn't jump between moves.
- [ ] **Drill.** Drill it, then play a wrong move. The square turns red, the error sound plays, the move is taken back and the piece is lit. A second wrong move draws the arrow.
- [ ] **Kill and resume.** Swipe the app away mid-drill in the app switcher and reopen it. You're on the same move, with the same help showing.
- [ ] **VoiceOver.** The notes are read as words ("knight to f3", not "N f 3"), each once, and the opponent's move is announced with its note in Learn.
- [ ] **Reduce Motion.** With it on, nothing fades between lines.
- [ ] **Updates.** With an update waiting, finish a line and tap Next. The update applies then, not in the middle of a line.
- [ ] **Large text.** At the largest Dynamic Type, the course rows wrap and Learn again stays reachable.

## 2D-only release (DECISIONS §31)

**Browser and build checks.** Compared the production build against main at `8641633` with its 2D preference selected. Headless Chromium produced byte-identical JPEGs of Home, a game, the promotion picker, move review and the result card at 393 × 852 CSS pixels, 3× scale and simulated 59/34 pt portrait insets. The five captures are in `docs/`. All 96 unit tests passed. The board suite resumes games with stored `3d` and `flat` preferences, checks the vector pieces and plays another move on the same game ID.

The full Chromium suite passed in GitHub Actions. Local WebKit passed 143 tests and skipped its three existing offline-emulation cases. Running both browsers concurrently on this two-core machine exceeded several Chromium timing limits. An isolated rerun passed all five affected checks, with one retry to catch the pass-and-play board during its turn.

In Chromium, installed the previous production worker, opened a saved two-ply game in 3D and served the new build at the same URL. The previous version remained active with the update waiting. Selecting Update ready applied it. An offline relaunch showed the same moves and game data. For rollback, the previous release also loaded a four-ply game written by this release and preserved its full save envelope.

| Uncompressed bytes | Before | After |
| --- | ---: | ---: |
| Entire production directory | 1,535,044 | 1,143,950 |
| Files named in the stamped precache | 1,166,651 | 776,212 |
| Precache entries | 54 | 24 |

Summed file lengths after running the same build on both revisions. All 24 relative URLs resolve to files under `dist/`.

**On the iPhone 14 Pro.** With a game saved on the installed release, bring it to the foreground online. Verify the current game stays open while the update downloads. Let it switch between games, then relaunch offline and check the saved position. Check the controls clear the Dynamic Island and home indicator, drag and promote by touch, listen to Flip in VoiceOver, and try a pass-and-play turn with Reduce Motion both on and off. Physical safe areas, standalone Safari's update timing and ProMotion smoothness require the phone.

## The four November defects: marks, promotion, Flip, PGN (DECISIONS.md §30, REVIEW.md rank 3)

**Nothing here was run on an iPhone.** Chromium with iPhone 13 emulation and Playwright's WebKit on Linux, in a container.

### Checked here (browser)

- **REVIEW.md rank 3, as tests.** All twelve fail on main and pass with the change in both browsers.
  - **B1** (`plan.spec.js`), in Sage, Walnut and Slate, 2D: Plan, then d4 (dark) and e4 (light) are marked. On main, d4's drawn colour didn't change at all (Sage 90,138,87 before and after). Now both squares change.
  - **B2** (`board3d.spec.js`), at 393 × 852, 3D: White and Black, each the right way up and flipped, promote on all eight files. Every choice is on screen and is what a tap at its centre hits. On main, the bishop ran to x = 394 on the files nearest the right-hand edge (from f for White the right way up). A tap on the h-file's bishop now makes a bishop.
  - **B6** (`board3d.spec.js`), 3D and 2D: after Plan on and off, Flip says "Board flipped. Black is at the bottom.", then "…White…" when flipped back, the second time cut short by a tap in 3D. Nothing else is said. On main the announcer still read "Plan mode off.".
  - **B7** (`game.spec.js`): the shared PGN of an ongoing game, a resigned two-player game (names `Ann "A" \B` and `{Cy}`) and a mate:
    - the seven-tag roster in order, with `Round "-"`;
    - `Termination "unterminated"`, then `"normal"`;
    - `{Ann "A" \B won, by resignation.}` and `{You lost, by checkmate.}` before the result;
    - names escaped in the tags;
    - each reads back with the app's own reader, and the mate replays to checkmate.
- **B3 to B5** are still covered by their own tests: the spoken full-move numbers in review, the camera reset before the report, and the panels following the board. They pass in the full run below.
- **Responsiveness** (`responsive.spec.js`, 4x CPU throttle in Chromium): three flips in 3D (one cut short by a tap), then the promotion picker on the h-file. Three runs on this branch and three on main gave the same numbers:
  - orbit frames p95 16.8 ms in Chromium (budget 17.5);
  - no long tasks during the orbits;
  - worst input delay 20 to 25 ms, and the picker opening 7 to 12 ms after the tap;
  - WebKit (no throttle, software 3D) about 170 ms per orbit frame on both, which isn't asserted, as in the handover test.
- **Full suites** (`CI=1`, runner fonts): unit 96 of 96. e2e 326 passed, 3 skipped, 1 flaky (the offline puzzle-update test, known on main). 2 failed: duo.spec's two-player PGN test, in both browsers. It expected the result straight after the last move, and the reason comment now comes between them. Its expectation was updated (commit 2dddcc6), and the whole of duo.spec then passed in both browsers (30 of 30). The 3D two-player handover, which fails on main, passed this time.
- **Screenshots** at 393×852 (WebKit, 3x, 59/34 pt insets), in `review/2026-12/fixes/3/` (`tools/r3-shots.mjs`):
  - `before-marks.jpg` and `after-marks.jpg`: 2D, Sage, d4 and e4 marked. Before, only e4 shows.
  - `before-promotion.jpg` and `after-promotion.jpg`: 3D, h7 to h8. Before, the bishop is cut by the screen's right edge.
  - B6 is speech and B7 is text, so they have no picture.

### On your iPhone (from REVIEW.md's checklist)

- [ ] With VoiceOver, play and undo a move, flip, mark both board colours and underpromote. Record the exact utterances and any duplicates. Here: Flip says "Board flipped. Black is at the bottom." once, after the orbit or after a tap that cuts it short; a mark on a dark square shows; all four promotion choices are reachable.
- [ ] At default and maximum Dynamic Type, inspect promotion. Here: on the h-file (and a-file), in 3D, as White and as Black and with the board flipped, the tray sits fully inside the screen, clear of the Dynamic Island and the home indicator.
- [ ] Share a finished game and an unfinished one. Open each in another chess app that's strict about PGN. Check it reads every move and shows the reason comment.

## Saying why a move isn't allowed: the king (DECISIONS.md §29, REVIEW.md rank 8)

**Nothing here was run on an iPhone.** Chromium with iPhone 13 emulation and Playwright's WebKit on Linux, in a container.

### Checked here (browser)

- **REVIEW.md rank 8, as tests** (`feedback.spec.js`). All five fail on main, where the toast stays empty, and pass with the change in both browsers. The sixth, the quiet case, passes on both, as it should.
  - **In check**, after 1.e4 e5 2.f3? Qh4+ with move feedback on, in 3D and 2D:
    - b1 → b3 (not a knight move) says nothing, as before;
    - b1 → c3 by tap, and g1 → e2 by drag, show "Your king would still be in check." The knight stays where it is, and the save is unchanged;
    - g3 is then played as usual.
  - **Pinned:** the knight on e2, pinned by a rook on e8, moved to c3 by the VoiceOver path (focus, Enter). It shows "That would put your king in check." Ke1–f2 then plays, and nothing is said.
  - **A puzzle** in check after the opponent's Re7+ says the same. No attempt is counted.
  - **Try again (§28):** before 3.a3, Ke1–d2 into the queen's diagonal says so, and isn't taken as an attempt.
  - **Move feedback off:** the same in-check taps and drops say nothing.
  - The toast is `role="status"`, `aria-live="polite"`.
- **The rules core** (`rules.test.mjs`): in check, a pin, the king onto an attacked square, a promotion, and the position left unchanged. These stay quiet, being moves the core never generates: a non-move, castling out of check, and an en passant that would expose the king.
- **Responsiveness** (`responsive.spec.js`, 4x CPU throttle in Chromium). Three refused moves in check, then the answer. From the tap to the line showing: 10 to 11 ms in Chromium, 2 to 4 ms in WebKit. The worst input delay was 35 ms and the longest main-thread gap 53 ms, against budgets of 100 and 250 ms.
- **Full suites** (`CI=1`, runner fonts): unit 96 of 96. e2e 297 passed, 3 skipped, 1 failed: the 3D two-player handover in Chromium, which fails on main too. 5 flaky, each passing on retry, on a slower machine (28 min against the usual 23): the offline puzzle-update test and "engine search… feedback on" (both known on main), the import read (54 ms against 50), review "leaving the game pauses analysis" and WebKit "Play here: a new game". The last four were re-run 4 times each on main and on this branch with no retries: every run passed on both.
- **Screenshots** at 393×852 (WebKit, 3x, 59/34 pt insets, 2D board), in `review/2026-12/fixes/8/` (`tools/r8-shots.mjs`). After Nb1–c3 in check: `before.jpg` (main) shows nothing, and `after.jpg` shows the line at the top. That line covers the feedback line for its 2.2 s, as Plan's toasts do.

### On your iPhone (from REVIEW.md's checklist)

- [ ] With VoiceOver: play a move and record exact utterances and duplicate announcements. For this change, in check with move feedback on, pick a piece and a square that doesn't answer the check. Check it's said once, politely, after the square's own label.
- [ ] At default and maximum Dynamic Type: the line at the top, over the feedback line (its text doesn't scale, as the other toasts don't).
- [ ] Check the first tap after every screen change. Here, that's the first tap after the line appears: it shouldn't be blocked.

### Not verified

- What VoiceOver says first on iOS. The square's own label may come before the polite line, after it, or cut it short. Only the phone can show the order.

## Try again at your mistake (DECISIONS.md §28, REVIEW.md rank 6)

**Nothing here was run on an iPhone.** Chromium with iPhone 13 emulation and Playwright's WebKit on Linux, in a container.

### Checked here (browser)

- **REVIEW.md rank 6, as a test** (`try.spec.js`, 3D and 2D). It fails on main, where there's no Try again (Hint stays), and passes with the change in both browsers. The game is 1.d3 e5 2.Nf3 Qg5?? 3.a3?, and White resigns.
  - **Where it's offered.** Try again replaces Hint after the game. It's disabled at the final position and at Black's blunder, and enabled at 3.a3 once confirmed.
  - **Trying.** It goes back to the position before 3.a3: "Find a better move than a3." VoiceOver hears "Try again. White to move. Find a better move than pawn to a3." No arrow gives the answer away.
  - **Wrong moves.** a3 is wrong at once, red, and taken back. h3 is judged in the worker ("Not h3. Try again.") and taken back.
  - **An equally good move.** The other queen capture is accepted: "Nxg5 works too, as good as Bxg5." It stays, tinted green.
  - **Starting over and leaving.** Try again starts the try over and keeps focus. Back to game restores the game's position. The engine's own move is "that's it", and Next shows the review's answer.
  - **Nothing saved.** Every localStorage key is the same before and after, and there's no puzzle progress.
- **The engine on this position** (Node, the app's own searches). The review called 3.a3 a Missed chance (+963 before it, −75 after). The deeper check scores a3 at +47 and Bxg5 at +959, so the mistake stands. Nxg5 scores +923 against +947: as good. h3 scores +55: not.
- **The rules** (`puzzles.test.mjs`): `confirmed` and `asGood` at their margins, including mates.
- **Large text** (`try.spec.js`): at 375×667 with 28 px root text, the action bar with Try again doesn't clip, every key is at least 44 px, and the bubble fits.
- **Responsiveness** (`responsive.spec.js`, 4x CPU throttle in Chromium). Taps during the review and its checks, then during an attempt being judged. Chromium: worst input delay 36 ms, worst response 55 ms, longest main-thread gap 82 ms. WebKit: 16, 25 and 20 ms. The budgets are 100 ms (input and response) and 250 ms (gap).
- **Full suites** (`CI=1`, runner fonts):
  - Unit: 95 of 95 passed.
  - e2e: 287 passed, 3 skipped, none failed, in both browsers. That includes the two-player handover timing tests, which fail often on main. This run was the branch without rank 7's timing test, which is in main and passed on its own (§27).
- **Screenshots** at 393×852 (WebKit, 3x, 59/34 pt insets, 2D board), in `review/2026-12/fixes/6/` (`tools/r6-shots.mjs`). `before-review` is main at 3.a3: Hint, dimmed. `after-review` shows Try again in its place. `after-try` is the position before 3.a3 with the prompt, and `after-right` is Bxg5 accepted.

### On your iPhone (from REVIEW.md's checklist)

- [ ] With VoiceOver: play a move, open the report and step through both colours. Record exact utterances, focus after closing sheets and duplicate announcements. For this change: Try again at a key moment, a move by focus and double-tap, and what's said for a wrong and a right move.
- [ ] At default and maximum Dynamic Type: the action bar with Try again, and the bubble's longest line ("Nxg5 works too, as good as Bxg5.").
- [ ] Check the first tap after every screen change. Here, that's Try again, and the first piece you touch in the try.

### Not verified

- How often a real game of yours gets a Try again. The check drops anything under the Mistake margin, so a game with only small slips gets none. Only your games can show whether that's too strict.
- The checks' cost on the phone. Each is two searches of at most 500 ms in the coach's worker, after the review. Here, with Chromium's CPU throttled 4x, Try again was ready within the tests' waits, but how long the checks take wasn't timed on its own.

## See the board, and Result (DECISIONS.md §27, REVIEW.md rank 7)

**Nothing here was run on an iPhone.** Chromium with iPhone 13 emulation and Playwright's WebKit on Linux, in a container.

### Checked here (browser)

- **REVIEW.md rank 7, as a test** (`game.spec.js`, "the final board…", in 3D and 2D). It fails on main, where there's no See the board, and passes with the change in both browsers.
  - After Scholar's mate the card covers c4. See the board closes it and stops the 3D close-up. c4, f7 and e8 can then be tapped, and focus moves to Result.
  - Result reopens the same card. A tap above the card closes it, and Result stays.
  - Review → Start review hides Result, and Back to game brings it back. So does Home → Continue.
  - Rematch hides it and starts the new game.
- **Large text** (`game.spec.js`): at 375×667 with 28 px root text, nothing on the card or the player panel clips, and every card control is at least 44 px and reachable. Result is a `.pill` like Back to game: 34 px drawn, 44 px to the finger through its `::after`.
- **Responsiveness** (`responsive.spec.js`, 4x CPU throttle in Chromium). The test taps See the board and Result three times each, straight after the mate, while the 3D close-up plays and the game is analysed. Each answered in 15 to 29 ms in Chromium and 7 to 12 ms in WebKit. The worst input delay was 11 ms and the longest main-thread gap 40 ms, against budgets of 100 and 250 ms.
- **Full suites** (`CI=1`, runner fonts):
  - Unit: 94 of 94 passed.
  - e2e: 277 passed, 3 skipped. Everything in WebKit passed.
  - One test failed: the two-player handover timing test in 3D, in Chromium. It also fails on main (the baseline).
  - One test was flaky: "an update never interrupts a puzzle in progress", in Chromium; it passed on retry. It's flaky on main too. Run alone, waiting for the new version timed out 4 times in 16 on main and 3 times in 22 with this change. This change doesn't touch updates or puzzles.
- **Screenshots** at 393×852 (WebKit, 3x, 59/34 pt insets, 2D board), in `review/2026-12/fixes/7/` (`tools/r7-shots.mjs`). `before-*` is main: the card, then the board after a tap above it, with no way back. `after-*` shows See the board on the card, then the whole board with Result under it.

### On your iPhone (from REVIEW.md's checklist)

- [ ] At default and maximum Dynamic Type, inspect the result/report sheets. Check the Dynamic Island, last visible action, home indicator, scroll reach and any supported rotation. For this change: See the board beside the opponent's words at the largest size.
- [ ] With VoiceOver: open the report and step through both colours. Record exact utterances, focus after closing sheets and duplicate announcements. For this change: after See the board, focus should land on Result; after Result, on Review.
- [ ] Check the first tap after every screen change. Here, that's See the board, and Result.

### Not verified

- How See the board feels after a 3D mate on the phone: the close-up stops at once rather than easing back. That's the same call a flip makes, but only the phone shows whether it jars.

## Play here, and starting from a FEN or PGN (DECISIONS.md §26, REVIEW.md rank 5)

**Nothing here was run on an iPhone.** Chromium with iPhone 13 emulation and Playwright's WebKit on Linux, in a container.

### Checked here (browser)

- **REVIEW.md rank 5, as tests** (`from.spec.js`). Both fail on main, where there's no Play here key and no import row, and pass with the change.
  - **Solo.** After a resignation, Play here takes Resign's place. Stepped back to 2.Nf3, it starts a game against Rosa from there: "from move 2, black to move". The three moves stay in the move list, and Rosa replies. Undo never goes past the start. The result card says "From a set position, not recorded". Records keep only the first game. Rematch starts from 2.Nf3 again.
  - **Mate.** Play here is disabled at a mate and enabled a move earlier.
  - **Two players.** The same seats and names, and Undo stops at the start.
  - **Story.** The position becomes a casual game against Pip, after the question about the casual game in progress (Cancel returns focus to Play here). The Story save and the ladder are unchanged byte for byte.
  - **FEN.** It's checked as typed (a broken FEN names its fault). The start button reads "Play Marco as Black". Castling rights carry over (0-0-0 is played).
  - **PGN.** An illegal move is named ("Move 5 for White, Bxf7+, isn't a legal move there."). A good game comes with its 10 moves. A game in progress is kept until confirmed.
- **Reading FEN and PGN** (`test/pgn.test.mjs`, Node). Normalisation, every refusal and its words, NeutroChess's own export read back move for move, and a Lichess-style game (clock comments, nested variations, glyphs, escaped quotes, 0-0, an over-specified knight move). Also set-up positions with promotions and a FEN-only game.
- **The release before** (`from-old.spec.js`, built from its commit and served beside this one, as `story-old.spec.js` does). It loads and plays a game from a PGN start and from a FEN start, castles, and keeps `from` in what it saves.
- **Responsiveness** (`responsive.spec.js`, 4x CPU throttle in Chromium):
  - Pasting a 120-ply game with tags and comments, then a mistake in it, then typing a FEN a key at a time: each input event was read in at most 35 ms in Chromium (11 ms in WebKit), against the 50 ms long-task limit.
  - Play here was handled in 7 to 19 ms. Input delay and main-thread gaps were within the file's budgets.
- **Full suites** (`CI=1`, runner fonts):
  - Unit: 94 of 94 passed.
  - e2e: 271 passed, 3 skipped. Everything in WebKit passed.
  - Two tests failed, both in Chromium: the two-player handover timing tests, in 3D and 2D. 3D fails on main, as in the baseline. 2D is a flake on main too. Run 3 times per version, twice over, it failed once in every set: main before rank 4 (`ac6851b`), main with rank 4 (`0e41679`) and this branch. The failures were a frame p95 of 33 ms, or a single long task of 51 to 68 ms.
- **Screenshots** at 393×852 (WebKit, 3x, 59/34 pt insets, 2D board), in `review/2026-12/fixes/5/` (`tools/r5-shots.mjs`). `before-*` is main, with no Play here and no import row. `after-*` shows Play here in review, Home's row, and the import sheet with a game pasted.

### On your iPhone (from REVIEW.md's checklist)

- [ ] At default and maximum Dynamic Type, inspect Home with all three resume cards, a Story challenge, promotion and the result/report sheets. Check the Dynamic Island, last visible action, home indicator, scroll reach and any supported rotation. For this change, also check the new row and the import sheet with the keyboard up.
- [ ] With VoiceOver, play and undo a move, flip, mark both board colours, underpromote, open the report and step through both colours. Record exact utterances, focus after closing sheets and duplicate announcements. For this change: Play here's name, and what's said when the new game starts.
- [ ] Check the first tap after every screen change. Here, that's Play here, and Play in the import sheet.

### Not verified

- Pasting on iOS: long-press → Paste into the sheet's text box, and whether the keyboard covers the note or the Play button. Only the phone can show this.
- PGN files from every app. Tested: this app's export and Lichess-style PGN. Chess.com uses the same SAN and clock comments, but no file from it was tried.

## Home follows other tabs (DECISIONS.md §25, REVIEW.md rank 4)

**Nothing here was run on an iPhone.** Chromium with iPhone 13 emulation and Playwright's WebKit on Linux, in a container.

### Checked here (browser)

- **REVIEW.md N3, as a test** (`home.spec.js`, "an open Home follows a Story game played in another tab"). It fails on main at the missing card, in both browsers, and passes with the fix. A second tab sits on Home with Marco chosen, scrolled down, Marco focused. The first tab starts the Story against Pip and plays 1.e4, and Pip replies. The second tab's Story card appears ("Move 2 · Your move", e4 on its small board, the right VoiceOver label). Marco is still chosen and focused, the start button still says "Play Marco as White", and Marco hasn't moved on screen (within 1.5 px). A move missed while the second tab was "suspended" (storage events dropped) appears when it comes back to the foreground. When the first tab resigns, the card goes, and focus moves from it to the Computer tab.
- **The game card and the game on screen** (`home.spec.js`). Another tab's move, resignation ("You lost") and new game against Rosa ("Not started") each reach an open Home's card. This also fails on main.
- **Its own game** (`home.spec.js`, found while testing). Open Home while Pip is thinking: the card goes from "Pip to move" to "Move 2 · Your move" when Pip replies. This fails on main.
- **Responsiveness** (`responsive.spec.js`, 4x CPU throttle in Chromium). The second tab is on Home while the first plays four Story moves. Each storage event took 2 to 10 ms there, and taps during it stayed within the existing budgets. Input delay was 22 ms at worst, against the 100 ms budget used elsewhere in that file.
- The four tests passed 3 runs out of 3 in each browser.
- **Full suites** (`CI=1`, runner fonts):
  - Unit: 89 of 89 passed.
  - e2e: 252 passed, 3 skipped, 2 failed and 1 flaky. Everything in WebKit passed.
  - All three timing problems were in Chromium, and all are known to fail on main:
    - The two-player handover failed in 3D, as in the baseline.
    - It also failed in 2D, with a frame p95 of 33 ms. On this machine 2D fails on main too: 1 run of 4 with main's `app.js` (p95 33 ms, long tasks of 65 and 68 ms), against 1 of 4 with this change.
    - "Buttons work immediately after every Story screen change" was flaky. It also failed on main (149 ms against the 100 ms budget).
- **Screenshots** at 393×852 (WebKit, 3x, 59/34 pt insets), in `review/2026-12/fixes/4/` (`tools/n3-shots.mjs`): `before.jpg` (main: no card) and `after.jpg` (the Story card, Move 2).

### On your iPhone (from REVIEW.md's checklist)

- [ ] At default and maximum Dynamic Type, inspect Home with all three resume cards, a Story challenge, promotion and the result/report sheets. Check the Dynamic Island, last visible action, home indicator, scroll reach and any supported rotation.
- [ ] Lock during search, an incoming puzzle reply and a Story transition. Resume immediately and after termination. Compare the actual moves, turn, progress and first playable input.
- [ ] Check which contexts share saves before interpreting a Safari/standalone comparison. For this fix: two Safari tabs at the Pages address (they share storage). Leave one on Home, play a Story move in the other, and switch back: the Story card should be there, with the opponent you'd chosen still chosen.

### Not verified

- Whether iOS delivers storage events to a suspended Safari tab when it comes back, or only fires `visibilitychange`. The fix refreshes on both, so either way should work, but only the phone can show which one runs.

## Story mode (DECISIONS.md §24)

**Nothing here was run on an iPhone or in the Simulator.** Everything below is Chromium with iPhone 13 emulation and Playwright's WebKit (real WebKit, on Linux), in a Linux container. The two things I most want you to judge: whether the ladder and the story cards look and read like part of the same game, and whether the climb feels steady from rung to rung.

### What to try first on your iPhone (about 15 minutes)

1. **Find it.** Home → **Story** (the ladder icon, top right, beside Records and Settings). Three short cards, then chapter I and Pip. Nothing moves on until you tap **Continue**; **Skip** goes straight to the challenge.
2. **Club rules.** Before you start, switch **Move feedback** on at Home. Then **Play as White** against Pip: there should be no Hint and no Undo in the action bar, and no ratings as you play. Plan, the move list (‹ ›) and Resign still work.
3. **Lose, and try again.** Resign (it asks first): "You lost", then **Try again as Black**.
4. **Leave and come back.** Mid-game, **Options → Home**: the Story card is at the top, any normal game below it. Then force-quit the app (swipe it away) and reopen it: the Story game, exactly as you left it.
5. **Win.** Pip is the weakest rung: take what it hangs. The card says **Continue**: Pip's words, then Rosa's introduction. Tap **Not now** and look at the ladder: Pip's plate has a brass check, Rosa's says **Next**, the plates above are dimmed and don't respond.
6. **The boss, without the climb.** From a Mac, open Safari's **Develop** menu → your iPhone → NeutroChess (inspecting Home Screen web apps needs iOS 16.4 or later; Safari and the Home Screen app keep separate storage, so use the one you play in). Paste this into the console:

   ```js
   const ids = ['pip','rosa','marco','priya','tomasz','aiko','ines','ofori','emil'], beaten = {}; ids.forEach((id, i) => { beaten[id] = { at: i + 1, gid: 'dev' }; }); localStorage.setItem('neutrochess:v1:story', JSON.stringify({ schema: 1, rev: 1e6, tab: 'dev', at: Date.now(), data: { beaten, seen: { prologue: 1 }, last: 'b' } })); location.reload();
   ```

   It marks rungs 1 to 9 as beaten (it replaces your Story progress, nothing else). Open **Story**: Emil's words, the last door and Neutro on darker cards, then the challenge. Play a few moves: Neutro should take up to about 3 s a move on a recent iPhone (6 s at most), exactly as on Home. Is the darker panel behind Neutro in the game noticeable, but not distracting?
7. **VoiceOver.** On each card, VoiceOver should start at the heading (the name or title), then the words, then the buttons. On the ladder, a plate reads like "Rung 3, Marco, rated about 600: next." and a locked one as text ("Rung 4: Priya, Rated 800, not reached yet."), not as a button.
8. **Larger Text and Reduce Motion.** At the first accessibility text size, the cards and the ladder should grow and scroll, with nothing cut off. With Reduce Motion on, cards appear in place, without rising.

### Checked here

- **The whole story by touch** (`tools/story-run.mjs`, log in `review/story/run-through.txt`): the built app served under /neutrochess/, the service worker installed, then **offline**, in Chromium at iPhone size, with Stockfish choosing your moves and every move made by tapping the board:
  - the prologue's cards read; game 1 against Pip resigned → "Try again as Black"; **Pip (as Black) and Rosa (as White) played out to checkmate through the UI**;
  - Marco: the app **relaunched mid-game** and resumed exactly (5 plies, Hint still hidden); a **draw** → "Try again as White"; then a win;
  - Priya to Emil settled with the test hook (each card said Continue, and each onward scene played);
  - **the boss game played out by tap**: won as Black by checkmate in 140 plies (Neutro at level 8; Stockfish at 400 ms a move, far stronger than the 2250-ish human this is meant for, so this proves the flow, not the difficulty);
  - the finale's cards, the ladder saying "Every rung beaten. The top plate is yours.", `done` set; a **replay** of Ines resigned → "Play again as Black", progress unchanged. No console errors.
- **Screenshots** in `review/story/` (`tools/story-shots.mjs`): the ladder, an introduction, a challenge, a game, a loss, a win and what follows it, the boss's arrival and words, the boss challenge and game, the finale, the completed ladder and Records, at iPhone SE, 393×852 and Pro Max. Chromium stills at device scale 2, because Playwright's WebKit screenshots flatten the 3D board (§15).
- **Unit tests (Node): 89 of 89.** New: `test/story.test.mjs` (the ladder's order and ratings, normal play's eight levels pinned to their §12 values, the boss resolving to exactly level 8, advancing, colours, the scenes, the catch-up scene, two-tab progress merging) and Story saves in `test/store.test.mjs`, run through exact copies of both earlier `store.js` versions.
- **End to end, the full suite with the CI runner's fonts and `CI=1`, as on GitHub:** Chromium and Playwright WebKit, 236 passed, 3 skipped (WebKit's offline reloads, as before), 1 flaky and 2 failed before the last fix. After it, the Story, update and layout tests were rerun in both browsers: 43 passed, 1 skipped. What failed and why:
  - **the Story update test (Chromium): a real bug, fixed.** An update that had waited behind a story card was told to install as the Story game started, after the board had begun loading. Chromium then never switched service workers, even when told again by hand. It now installs as the card closes, or as the game starts but before it loads. 3 of 3 runs pass in Chromium, and it passes in WebKit.
  - **the two-player 3D handover frame check (Chromium, throttled): not caused by Story.** Its p95 frame is 33 ms against 17.5 here; it fails 3 of 3 times on the commit before Story too, in this container (it's in the notes above as flaky here).
  - **the first puzzle (Chromium, throttled), flaky:** passed on retry; an existing timing test that Story doesn't touch.
  - Earlier in the day, with this container's own fonts: Chromium 118 of 121, the same handover check plus the puzzle-update and 2D handover tests, both of which passed when rerun on an idle CPU.
- **The new tests** (`story.spec.js`, 11 tests; `story-old.spec.js`, 2; one each in `offline.spec.js` and `responsive.spec.js`):

  | Test | What it covers |
  |---|---|
  | Story from Home | The prologue at your own pace (nothing advances by itself; focus on each card's heading), the challenge, a game under club rules with **move feedback switched on at Home**: no Hint, no Undo, no feedback line, **no hint or analysis request ever sent to the engine** (the worker's messages are watched), and **the hidden buttons clicked by script do nothing**; resign → loss → "Try again as Black"; the review's analysis starts only after the game; a **normal game from Home keeps Hint, Undo and feedback**, and the Story game waits beside it |
  | Moving up | A win moves you up and plays the onward scene; a draw doesn't; the ladder's plates (climbed, next, locked); a replay changes nothing, win or lose; Story games count in the records against the eight |
  | Leaving mid-game | A Story game resumes on relaunch, from Home and from the ladder, beside a normal game in progress; replaying another rung over it asks first |
  | Progress is never lost | A game that ended before the ladder moved (killed between the two writes) is settled at the next launch, once; **two tabs**: a challenge card open in one follows the other's games, and its ladder moves up when the other wins |
  | Club rules in a second tab | A save edited to ask for feedback, opened in two tabs, moves in each: club rules in both, and the save is written back with feedback off |
  | The boss | The arrival plays once; **every search in the boss game asks for level 8** and nothing else; beating it plays the finale and completes the story; relaunching after it opens Home |
  | Captain and champion | Their games ask for the Story-only settings by name, and normal play never does |
  | Large text, SE and 393×852 | The ladder and every kind of card: nothing clips, every control at least 44 px and tappable at its centre |
  | Reduced motion / no idle animation | Cards change in place; with motion a card rises once and then nothing runs |
  | **The release before Story** (`story-old.spec.js`) | Built from its commit (`51c95ec`) and served over Story saves: it plays its own game, leaves the Story keys byte-for-byte untouched, and **refuses a Story game** put in its game key (read-only, never loaded, never overwritten) |
  | Update during Story (`offline.spec.js`) | An update never installs while a story card is open or mid-game (through Home, the ladder and back); it installs as the next Story game starts, and that game survives the reload |
  | Dead buttons (`responsive.spec.js`) | Options → Home, the ladder, a card, the challenge, Not now, back, Continue, the result card's The ladder, Play: each tapped the moment the last change happened, with every control on screen checked to receive a tap |

- **The tests fail when Story breaks.** I broke each rule on purpose and ran its tests: Hint shown in Story; Undo allowed (`canUndo`); hints allowed (`requestHint`); feedback not forced off on load; the boss asking for level 7; draws moving you up (unit and e2e); the store accepting any schema-3 save; progress not saved at the end of a game; a finished game not settled when it's opened; the challenge card not following another tab. Every one failed a test. Two of them (Undo allowed with the button hidden; not settling on open) failed nothing at first, so I added the script-click check and the progress test above.
- **Dead buttons, measured** (budgets 100 ms response, 250 ms main-thread gap; three runs in throttled Chromium on an idle CPU):

  | | Worst input delay | Worst response | Longest main-thread gap |
  |---|---|---|---|
  | Story, Chromium 4× throttle | 17–20 ms | 64–77 ms (Options → Home) | 91–115 ms |
  | Home (existing test, same runs) | 15–43 ms | 62–66 ms | 86–105 ms |
  | Story, Playwright WebKit | 5 ms | 52 ms | 184 ms |

- **Found by WebKit and the CI runner's fonts, and fixed:**
  - **Home's header wrapped at SE width** with Story's button, in WebKit and with the runner's fonts in both browsers (up to 36 px too wide), pushing Move feedback under the start button. Where it would wrap, the knight beside the name now gives way, and only if that isn't enough does the header wrap as before. With this container's fonts, Chromium keeps the knight.
  - **Home's start button took taps while Home slid away** (older than Story): for a frame or two after a Continue card, 140 ms once on a cold start, it sat over the game's action bar. It now takes taps only while its screen is open.
- **Found by the tests, and fixed:** a challenge card open in one tab said "Play as White" after another tab's Story game had made the next one Black.
- **Calibration** (DECISIONS.md §24): the captain ≈ 1770 and the champion ≈ 2295 on §12's Stockfish scale, labelled 1750 and 2250; each beats the rung below and loses to the rung above in direct matches. A weaker champion setting was measured and rejected. Neutro v Dr. Ofori directly: 16–0.

### Not verified

- **iOS itself:** the cards' focus moving to their heading under real VoiceOver, Dynamic Type through `-apple-system-body` (emulated here with a 28 px root, as for Home), and how the darker boss table looks on an OLED screen.
- **How the climb feels to a person.** The two new rungs are placed by engine matches and Stockfish anchors (DECISIONS.md §24), with the same caveats as §12: bot-against-bot results overstate gaps, and 16–20 games leave about ±150–170 points of doubt either way.
- **The words.** Read by me, not by anyone else. They're all in `src/story.js` (and the two new characters' lines in `src/opponents.js`), one place to change them.
- **Updates on the phone.** The service-worker update during a Story game was checked in Chromium (below); the iPhone's own update timing wasn't.
- **WebKitGTK (`tools/webkit-check.mjs`)** wasn't re-run; Playwright's WebKit was.

## Sound (DECISIONS.md §9, revised)

**Not run on an iPhone.** Checked in Chromium with iPhone 13 emulation and `--autoplay-policy=user-gesture-required` (audio only after a gesture, like iOS), by logging every `AudioBufferSourceNode.start` (which recording, rate, when) against the moving piece's landing (the end of its flight animation in 3D, its `transitionend` in 2D).

### What to try first on your iPhone (about 5 minutes, silent switch off)

1. **First sound.** Force-quit the app, open it, tap a piece, then its square: the move should knock as the piece lands, with no lag.
2. **Each kind of move.** A plain move, a capture, castling both ways, a check, a capture that gives check (check sound only), a promotion, a mate (the check knock, then the notify). Are the three made from the move recording (castle, check, promotion) distinct enough? They're in one table, `VOICE` in `src/sound.js`.
3. **The computer's move** should knock when its piece lands, not when it starts to move.
4. **Background.** Mid-game, go to the Home Screen for a minute (or take a call), come back and move: sound should still work. If the first move back is silent but the next one isn't, iOS needed a tap to resume; tell me.
5. **Mute.** Settings → Sound off, play a move (silence), close and reopen the app: still off.
6. **Offline.** Airplane mode, reopen the app, play a move: sound plays.

### Checked here

- **Unit test (Node), `test/sound.test.mjs`:** the sound each move gets from the rules core's SAN: a move, captures (en passant too), castling both sides and colours, check, capture with check and castling with check (check), promotion, under-promotion, promotion with check and capturing promotion (promotion), mate (check). 76 of 76 unit tests pass.
- **In the built app, 3D and 2D, by tapping (35 of 35):** each move above plays exactly one move sound and nothing on the pick-up; mate and stalemate add the notify 300 ms after the move's; an illegal drop plays `Error`, a drop back on its own square nothing, a legal drop one move sound at once. The computer's move sound started 2 ms before its piece landed in 3D and 27 ms before the end of the 2D slide's transition (the slide is visually there by then: it eases out). New game: the notify. First move after the first taps: context running, playback starting 0.059 s into the file (the recording's silence skipped). A touch drag as the very first gesture of a session (the sound is due inside the same touch that starts audio): its move sound played, in 3D and 2D. Background: a suspended context is running again after `visibilitychange`. Sound off: no sounds, and still off after a reload. Offline: the four files are in the service worker's cache (`neutrochess-<version>`, versioned by content as before), and with the network off a move plays its sound.
- **The existing e2e suite (Chromium), locally: 104 of 106.** The two failures are flaky in this container and fail on the commit before this change too, with sound off in both: the throttled pass-and-play handover test (turn-frame p95 33 ms against 17.5; base failed 3 of 4 runs) and the update-during-a-puzzle test (the reload after Next took over 15 s; base failed 3 of 6 runs, this branch 1 of 6).
- **Puzzles:** solving a mate in 1 played the check knock, then the notify; a right move in a mate in 2 played its knock and the reply its own; a wrong move played its knock, then `Error`. The puzzle's opening move after a relaunch is silent until the first tap (as on iOS: no sound before a gesture).

### Not verified

- iOS itself: the unlock on `touchend`/`click`, latency, resuming after a call or a long time in the background, and the silent switch (`navigator.audioSession.type = 'ambient'`).
- How the sounds sound: levels and the three derived sounds were set by measurement (loudest 20 ms), not by ear.

## Home and its navigation (DECISIONS.md §23)

**Nothing here was run on an iPhone or in the Simulator.** Everything below is Playwright's WebKit 26.6 (real WebKit, on Linux) and Chromium with iPhone 13 emulation, in a Linux container. What I most want you to judge is whether Home now reads at a glance: what you can do, what's chosen, and what the big button will start, and whether it looks like part of the same game as the board.

### What to try first on your iPhone (about 10 minutes)

1. **First look.** Open the app with no game in progress. Within a few seconds, can you say what you can do? You should see the three ways to play as seats, all eight opponents with one chosen, and a button at the bottom that names it ("Play Marco as White", "Move feedback off" under it). Records and Settings are at the top right.
2. **Choose and play.** Tap a different opponent, then Random, then switch Move feedback on: the nameplate and the button should change as you tap. Tap the button: the game should be exactly what it said.
3. **Back and forth.** Mid-game, **Options → Home**, then the game's card at the top (with its little board): one tap back, nothing changed. Do it again during the computer's thought.
4. **Settings before a game.** Delete the app's data (or install fresh), open it, and go to **Settings** before playing anything: sound, legal moves, 3D/2D and the board should all work and stick.
5. **Two players.** **Two players**, type two names: the head-to-head, the "Alice plays" label and the button ("Play Alice v Bob", with who plays White and whether the board turns) should follow your typing. When the keyboard closes, nothing should be left shifted (§11.1).
6. **A puzzle and a game at once.** Start a puzzle while a game is in progress, then **Options → Home**: both should be at the top, the puzzle first. Each is one tap.
7. **Large text.** Settings → Accessibility → Display & Text Size → Larger Text, at the largest size before the accessibility sizes, then at the first accessibility size. Home, Records, Settings and Options should grow and wrap without anything cut off. **This is the main unknown:** it relies on `font: -apple-system-body`, which I couldn't run on iOS (below).
8. **VoiceOver.** Swipe through Home: the game card ("Continue your game against Marco. Move 4 · Your move."), the tabs ("Computer, tab, 1 of 3, selected"), the opponents (name, level, rating, style and record), the colour, the button. Then Records: the table should read by row and column.
9. **Reduced motion.** Home, Records and Settings should appear in place, with no slide.
10. **The look, on the real screen.** New York (the serif) for names and titles, and the brass plates for what's chosen. Does it feel like the same game as the 3D board, and does anything look like a keyboard focus ring when it isn't?

### Checked here

- **Screenshots** in `review/home/` (`tools/home-shots.mjs`), from Playwright's WebKit at device scale 2, at iPhone SE (375×667), 393×852 and Pro Max (430×932), each with normal text and with large text (a 28 px root: iOS's first accessibility size). `before/` is the previous release, `after/` this one. Moments that show the 3D board are also taken in Chromium (`*-chromium.jpg`), because Playwright's WebKit screenshots flatten CSS 3D (§15); Home itself is flat, so its WebKit stills are exact. Before: first launch, the Computer tab (and scrolled), Two players, Puzzles, a game in progress, Home over it, a puzzle in progress, Home over it, Options. After: the same, plus Records, Settings, Options scrolled, Records over the game, and the 2D view's Home and Settings.
- **Measured on the old Home** (WebKit): the fixed footer was 212 px of an SE's 667 and 246 px of a 393×852; 3 of 8 opponents showed in full on an SE, 4 on 393×852, 6 on a Pro Max. With the large-text root, the old Home's screenshots were pixel-identical to normal text: it ignored text size entirely.
- **Unit tests (Node): 75 pass,** unchanged (no rules, engine, store or puzzle code changed).
- **End to end: Chromium 106 of 106; Playwright WebKit 103 passed, 3 skipped** (the three offline-reload tests Playwright's WebKit can't run, as before). 92 tests from before and 14 new. In the full WebKit run one new test failed: it reloaded the page while the post-game review's worker was still loading, and WebKit logs that cancelled load as a console error. The test now waits for the review to finish first, and `home.spec.js` then passed 26 of 26 in both browsers. No retries were needed otherwise. Existing tests that targeted the old Home were moved to the new one, keeping every assertion's intent: records are now checked on the opponent's VoiceOver label, the nameplate **and** the Records table; "Back to game/puzzle" became the In progress cards, with their order and labels checked; the tab is checked by `aria-selected`; the start button by what it says. One addition to the update test: mid-game, **Update ready** is reachable from Home → Settings, with the dot on Settings, and opening Home doesn't install it.

  The new `test/e2e/home.spec.js`:

  | Test | What it covers |
  |---|---|
  | First launch | Every way in labelled; the tabs are a tablist and the opponents a radio group, all 8 in view; the chosen opponent's plate; the start button names opponent, colour and feedback, and starts exactly that; **Settings before any game** (sound, legal moves, board, view; About over it; back to Home with focus restored); Records before any game; Escape is back |
  | Saved choices carry over | Settings written exactly as the previous release wrote them (tab, names, colour, opponent, feedback, board turning, difficulty, theme) all show, in the right tab; the file is written back with the same fields and shape; the tab is remembered across a reload |
  | Resuming | A game from Home in one tap (focus lands on it; its little board has all 32 pieces), a finished game ("Last game"), Records over the game (back says "Game" and returns there, focus on Options) |
  | Two-player records | Every named pair, in any case or colour, most recent first; unnamed games not tallied |
  | Keyboard and VoiceOver paths | Arrow keys through the tabs and the opponents (wrapping, selection follows focus, roving tab stop); activation by Enter; the focus ring is a 3 px ivory outline and an unchosen option has no fill, while the chosen one is a brass fill with no outline; dialog labels, headings, and the Records table's row and column headers |
  | Large text, SE and 393×852 | Every tab (top and bottom), Records, Settings and Options: nothing clips or scrolls sideways, and every control on screen is at least 44×44 and receives taps at its centre |
  | Normal text, SE | With nothing in progress, the start button, the colour, Move feedback, all eight opponents, Records, Settings and the tabs are all on the first screen |
  | Reduced motion | Home, Records and Settings are in place at once (0 s transitions) |
  | **Complete flows** ×4 (touch, the VoiceOver path, each with and without reduced motion) | A game against **each of the eight opponents** from Home (replacing the last after the confirmation), a move each, Home and back with the game intact; the puzzle in progress resumed, a move, Home, the game behind it, the puzzle again; a two-player game started and resumed; **every setting** from Home's Settings and from Options; Records from Options and back, and the board answers at once |

- **Dead buttons** (`responsive.spec.js`, new test; budgets 100 ms response, 250 ms main-thread gap): Options → Home, each tab, an opponent, Records, back, Settings, About over it, a setting under it, back, Continue, Hint, then Options → Records → back → Undo, each tapped the moment the last change happened, with a check after each that every control on screen receives a tap at its centre:

  | | Worst input delay | Worst response | Longest main-thread gap | Slowest change |
  |---|---|---|---|---|
  | Chromium, 4× CPU throttle | 12.2 ms | 38.2 ms | 70.9 ms | opening Home, 37 ms (43–77 ms across 6 runs) |
  | Playwright WebKit | 8.0 ms | 34.0 ms | 39.0 ms | opening Home, 34 ms |

  The existing screen-change test (which now opens the new Home) measured 42.9 ms worst response in throttled Chromium, against about 38 ms before. Records' tables are built in the frame after the screen opens: that took Records from 30–87 ms to 13–29 ms. First tap after launch: 31.7 ms (Chromium, throttled), 8 ms (WebKit).
- **Found by CI after merging, and fixed: the layout depended on this container's fonts.** The deploy after PR #15 never ran, because the Chromium end-to-end step failed one test: at large text on an SE, the Player 2 field was narrower than the name in it (210 px of text in a 201 px field). This container has Inter and Charter; GitHub's runner falls back to DejaVu Sans and DejaVu Serif, which are wider, so the test passed here and failed there. Rerun here with the runner's fonts (`FONTCONFIG_FILE=$PWD/tools/runner-fonts.conf`, which hides the extras), it also showed what CI never reached, because the WebKit step runs after Chromium's:
  - at normal text on an SE, the header wrapped onto two lines and "Random" wrapped under its icon, pushing Move feedback under the start button (WebKit);
  - at large text, "Computer" ran out of its tab into the next one. The clipping check missed this, because it compared text with the screen's edges, not with its own control.

  **Fixes:** the name fields put their label above the field when both don't fit on a line; the tabs reflow (two, then one) instead of spilling; the header and the segmented buttons are a little tighter, with the wordmark a size smaller on SE-height screens. **The check** now also fails when text runs outside its own button, label or tab; restoring the old three-column tabs makes it fail with "Computer spills out of its control". The Home tests pass in both browsers with both font sets, and both full suites pass with the runner's fonts, with `CI=1` as on GitHub: unit 75 of 75; Chromium 106 of 106, one only on its retry (the existing two-player orbit frame check, p95 33 ms once and 16.8 ms on the retry; it doesn't touch Home and is already known to fail now and then under load); WebKit 103 passed, 3 skipped (the offline-reload tests, as before). iPhone's SF and New York are narrower than DejaVu, so these probably wouldn't have shown on a phone, but the layout no longer depends on that.
- **Found by the flow tests and fixed:** opening Home while a two-player board was about to turn left it turning behind Home, so the first tap on coming back aimed at a moving square. Leaving the board now finishes the turn (DECISIONS §23).
- **Older code, for real.** I served the previous release (`3911065`) on the same origin, with the localStorage this build left after I used the new Home (an opponent, Black, feedback on, two names, board turning off, Harder, Fork, sound off, Slate, then a game against Aiko). The old release opened the game against Aiko with its move, and its own Home showed every one of those choices; after it wrote its settings back, every field was kept and the game was byte-for-byte unchanged. No console errors.

### Not verified

- **Dynamic Type on iOS.** The root follows `font: -apple-system-body` only where `-webkit-touch-callout` is supported (iOS Safari and Home Screen apps). Linux WebKit supports neither, so large text was emulated with a 28 px root. That the iPhone's setting reaches the page, and at what sizes, is unverified.
- **The serif.** On iPhone `ui-serif` is New York; the screenshots show Charter (Linux's fallback), which is close but not the same.
- **VoiceOver's actual speech** of the tabs, the radio groups and the Records table; and whether the In progress cards' labels are the right length to hear every time Home opens.
- **The keyboard on the name fields** in the installed app (unchanged from §21, but the fields moved down the screen).
- **WebKitGTK (`tools/webkit-check.mjs`)** wasn't re-run; Playwright's WebKit was.

### Visual fixes after the first release (DECISIONS.md §23, last part)

From two iPhone screenshots (Home with a game and a puzzle in progress, and Options, both in 2D). Checked here in Playwright's WebKit and Chromium as above; **not yet seen on the iPhone.**

**Try first:** open Home with a game and a puzzle both in progress, on Computer, in 2D, then Options. Check: "Records" and "Settings" are clearly two labels; the small boards have one thin edge and readable pieces; no brass button has a dark crescent under it; the brass bar sits inside the lit tab; the black king (Two players) and the knight (Puzzles) are visible; the nameplate has no portrait; what's cut off above the start button fades out rather than stopping at a line; Home and Records line up in Options; the chosen board has a ring and a brass name; no line under Game report or About.

**Checked here:** the new moment `17-2d-home-both-in-progress` (the screenshots' state) and `18-2d-options-sheet` at all three sizes with normal and large text, and every other Home moment again: `review/home/after/` is regenerated. New test checks: the game card's title, the Home and Records pair on one line each, and the gap between the header labels. **Results, with GitHub's fallback fonts (`tools/runner-fonts.conf`, CI=1):** unit 75 of 75; the full end-to-end run, Chromium and WebKit, 208 passed, 3 skipped (the WebKit offline reloads, as before) and 1 failed. That one was real, and CI found it too: with large text on an SE, the board names' new pill made the Board row 4 px wider than the screen. The View and Board rows now wrap (the choices go under their label). After the fix, the Home, offline and responsiveness specs pass in both browsers (56 passed, 2 skipped).

## Puzzles (DECISIONS.md §22)

**Nothing here was run on an iPhone or in the Simulator.** Everything below is Playwright's WebKit 26.6 and Chromium (iPhone 13 emulation) in a Linux container, and Node. What I most want you to judge is the *pace*: whether puzzle after puzzle feels quick, whether the "Checking…" pause on a wrong move is noticeable on your phone, and whether the hints and verdicts read clearly at a glance.

### What to try first on your iPhone (about 10 minutes)

1. **Start:** Home → **Puzzles** → **Start**. The board should show the position, then the opponent's move a moment later, with the goal at the top right ("Mate in 2", "Find the win") and your side at the bottom. Solve five or so, with **Next** between them. Is the pace right? (`LOOK.puzzle` in `src/look.js`: `firstMove` 500 ms, `reply` 320 ms, `takeback` 850 ms.)
2. **A wrong move, on purpose:** the status says "Checking…" while the engine judges it. Then the line above the board names it (for example `??` Blunder), the square turns red with a low knock, and the move slides back. **Note how long "Checking…" shows on your phone:** here it was about 0.3 s (0.9 s at worst, the first time). The engine's limit is 2 × 0.5 s, and after 6 s the watchdog calls the move wrong.
3. **Hints:** tap **Hint** three times on one puzzle. You should get the nudge in the opponent's bubble, then the piece's square, then the arrow. Then tap **Solution** on another puzzle, then **Retry** and **Next**.
4. **Mates:** on a mate in 1 with more than one mate, play the one that isn't obvious. It should count ("Best move", "Solved").
5. **Interruptions:** mid-puzzle, lock and unlock; then swipe the app away and relaunch. You should be back on the same puzzle, at the same move. Try it straight after a right move too, before the reply: the reply should play after the relaunch.
6. **Your game stays put:** with a game against the computer in progress, open Puzzles and solve one, then Options → New game → **Computer** → **Back to game**.
7. **Offline:** turn on Airplane Mode, relaunch, then Puzzles → Start, and play a wrong move. The engine should judge it offline too.
8. **VoiceOver:** the goal should be spoken when a puzzle opens ("Puzzle, rated 1,450. Black played queen takes d4. White to play: mate in 2."), then each move and verdict, then the result with the rating change. Do the double-tap moves feel right, and is anything missing?
9. **The theme picker** is the native iOS picker. Check that it opens, and that the screen isn't left shifted after it closes (§11.1).
10. **Reduced motion:** pieces should land at once; the tints and sounds stay.

### Checked here

- **Unit tests (Node): 75 pass** (57 before, and 18 new in `test/puzzles.test.mjs`):
  - **The subset script,** on a fixture of real database rows plus deliberately broken copies. It checks:
    - the filters: equality, too long, unpopular, unsure rating, rarely played;
    - the rules-core checks: an illegal move, a mate theme without a mate, the fifty-move rule mid-line;
    - the daily flag, theme codes and opening names;
    - reading Lichess's pzstd framing (with frames split mid-line) and plain zstd.
  - **The shipped set:**
    - all 3,000 puzzles are checked with the rules core;
    - independently, the first move is the opponent's (the side to move in the FEN) and the solver is the other side;
    - every move is legal, and mate puzzles end in mate;
    - every puzzle is 1–3 moves;
    - the 365 dailies are in order;
    - every practice theme has at least 150 puzzles.
  - **The solving rule:**
    - the line's move, and any other mate (rules core);
    - the engine's judgement on crafted positions: another mate in 2 is accepted, a slower mate is a missed chance, another capture is as good, and a quiet move is a blunder;
    - the thresholds and the "sees the point" condition.
  - **Rating and progress:**
    - Glicko's direction and sizes, and the deviation floor;
    - progress computed from first attempts only, and independent of the order they were recorded;
    - the score table, streaks, the puzzle of the day and days in a row.
  - **Choosing:** near the target for each difficulty, in the theme, unseen first, widening the window, repeats when exhausted, and never the same puzzle twice in a row.
  - **Saves:**
    - the puzzle key's own revision guard (a stale tab gets the newer puzzle back);
    - the game key untouched;
    - progress merged across two tabs;
    - newer schemas refused;
    - **`store.js` as it shipped before pass-and-play** reads the game and writes settings over puzzle data without losing anything.
- **Mutation checks** (each run, then reverted):
  - if the rules core stops accepting other mates, a unit test and the two-mates e2e test fail;
  - if the engine may vouch for a move while it can't see the point, the thresholds test fails;
  - if every alternative is accepted, two unit tests and the wrong-move e2e test fail.
- **End to end:**
  - **Chromium: 92 of 92.** 76 tests from before, unchanged, and 16 new.
  - **Playwright WebKit: 89 passed, 3 skipped.** The skipped ones are the two offline-reload tests (as before) and the new offline puzzle test, for the same reason.
  - No retries, and no console errors.
  - **One flaky existing test, not caused by puzzles.** A second full Chromium run, on the final code, passed 91 of 92. The failure was "switching 3D → 2D → 3D mid-game", which plays against Pip (level 1, close to random). Pip answered 2.d4 with 2…Bb4+, so the test's next move, Nf3, was illegal. That test is already listed as flaky below (in WebKit, Pip sometimes captures). It then passed 5 of 5 on its own, and CI retries once. Making it choose a legal move would fix it; I left it alone, because existing tests were to stay as they are.
  
  The new `test/e2e/puzzles.spec.js`:

  | Puzzle | View, board | Input | Motion |
  |---|---|---|---|
  | From Home: Start (a puzzle near 1,100), solve, the rating saved, Next; the game in progress untouched | 3D, Sage | touch | normal |
  | Mate in 1 with two mates: the other one accepted, no engine asked | 2D, Walnut | VoiceOver path | reduced |
  | Mate in 3 (Lichess Pkr3J): replies from the line, each spoken; the mated king falls | 3D, Slate | touch | normal |
  | Promotion as Black (us82F), as White (9OVqg); a castling mate (YYFFU) | 2D Slate / 3D Walnut / 2D Sage | VoiceOver path / touch / taps | normal |
  | A wrong move: judged, "Blunder", red, spoken, counted at once, taken back; then solved, "Solved −N" | 3D, Sage | taps | normal |
  | An alternative the engine accepts: on the last move (solved), and earlier (taken back, no penalty) | 2D Slate / 3D Sage | taps | normal |
  | Hints (nudge, piece, move; the next move starts from the piece), Retry unrated, the nudge alone is half, Solution | 3D Walnut / 2D | taps | normal / reduced |
  | Quitting: reloads mid-puzzle, with a reply due, and with a wrong move pending; Home → Back to game → Continue | 3D | taps | normal |
  | Puzzle of the day, theme practice and difficulty (remembered) | 3D | taps | normal |
  | Engine watchdog: no verdict is a miss, and the board is never stuck | 2D | taps | normal |
  | Two tabs: both tabs' results kept | 2D | taps | normal |

  `offline.spec.js` adds two puzzle tests:
  - **offline:** the set and the engine's judging come from the offline cache (Chromium);
  - **the update flow:** an update waits through a puzzle in progress and installs on **Next**, straight onto the next puzzle. The puzzle left is counted.

  The `responsive.spec.js` tests are below.
- **Responsiveness** (`responsive.spec.js`; budgets 100 ms input delay and response, 250 ms main-thread gap). The test plays four wrong moves, each judged by the engine while Options opens and closes. Then it taps Next, Solution, Retry and Next, each followed at once by Options and a check that nothing invisible covers the keys:

  | Where | Worst input delay | Worst response | Longest main-thread gap |
  |---|---|---|---|
  | Chromium, 4× throttle, 3D | 18.7 ms | 31.2 ms | 49.2 ms |
  | Chromium, 4× throttle, 2D | 13.7 ms | 15.8 ms | 35.5 ms |
  | Playwright WebKit, 3D | 12.0 ms | 11.0 ms | 26.0 ms |
  | Playwright WebKit, 2D | 8.0 ms | 19.0 ms | 155.0 ms |

  The 155 ms gap in WebKit 2D came back on a second run (150 ms). It isn't in Chromium or 3D, and I didn't find its cause. It's within the budget.
- **Time to the first puzzle** (Home → Puzzles → Start, with nothing saved):

  | | Home closes after the tap | Ready to solve |
  |---|---|---|
  | Chromium, 4× throttle | 67 ms | 669 ms |
  | Playwright WebKit | 14 ms | 730 ms |

  Of the time to "ready", 500 ms is the deliberate pause before the opponent's move, and most of the rest is its flight. Resuming a puzzle in progress needs no file at all.
- **Engine work while solving.** Measured with a one-off script (not kept), from the move to the verdict on screen, for 5 wrong moves in each of two puzzles:

  | Where | Simple position | Middlegame (Lichess 00sJb) |
  |---|---|---|
  | Chromium, 4× throttle (the worker isn't throttled) | 424, 310, 69, 327, 342 ms | 414, 360, 338, 178, 293 ms |
  | Playwright WebKit | 866, 298, 57, 293, 343 ms | 463, 297, 281, 149, 259 ms |

  The slowest is the first judgement after launch, while the engine warms up. In Node, the same searches take 90 ms each at the median and 127 ms at the 95th percentile (DECISIONS §22).
- **The set on the main thread:**

  | | Parse all 3,000 puzzles | Choose one |
  |---|---|---|
  | Chromium, 4× throttle | 15.2 ms | 2.7 ms |
  | Playwright WebKit | 4.0 ms | 1.0 ms |

  It's parsed once, 300 ms after the Puzzles tab is shown.
- **Download:** +143 KB over the wire (the set 133 KB, code 14 KB). The first install goes from 448 KB to 591 KB; DECISIONS §22 has why.
- **Older code, for real.** I built the previous release (`b733b07`) and opened it, in one browser profile, on saves written by this release:
  - a game against Pip in progress;
  - a puzzle in progress, and puzzle progress;
  - settings with `mode: 'puzzle'`, `pdiff` and `ptheme`.

  **What the old release did:**
  - it opened the game (not Home, and with two tabs), with no console errors;
  - I played a move and changed a setting;
  - the puzzle and progress keys were byte-for-byte unchanged, and the settings kept `mode`, `pdiff` and `ptheme`.

  **Then this release, on what the old one left:** it resumed the puzzle at the same move (the nudge still shown), and **Back to game** restored the game, with the old release's move in it.
- **Screenshots:** `review/puzzles/` (`tools/puzzle-shots.mjs`), Chromium at device scale 2. Home's Puzzles tab, a puzzle as it opens, a right move, a wrong move, the hints, solved (a mate) and a move the engine accepted, in 3D and 2D, at iPhone SE (375×667) and Pro Max (430×932).

### Not verified

- **Anything on an iPhone:**
  - the pace;
  - how long a verdict takes on an SE- or 8-class phone (bounded by the engine's two 0.5 s caps; the watchdog calls the move wrong after 6 s);
  - the new sounds through iOS audio;
  - the native theme picker;
  - VoiceOver's actual speech.
- **WebKitGTK (`tools/webkit-check.mjs`)** wasn't re-run; Playwright's WebKit was.
- **The rule on every puzzle.** The engine study covers 300 of the 3,000 puzzles, and the three most plausible other moves at each step (DECISIONS §22). A move outside that set that the engine wrongly vouches for is possible; it would be accepted as "Excellent".

## Pass-and-play (DECISIONS.md §21)

**Nothing here was run on an iPhone or in the Simulator.** In particular I couldn't check how the handover *feels* when two people actually pass a phone: whether the turn arrives at the right moment, whether 0.7 s of orbit after every move gets tiresome over a 40-move game, and whether "Your move" in the bottom panel is enough of a cue at arm's length. Those are the first things to judge.

### What to try first on your iPhone (about 10 minutes, with a second person if you can)

1. **Start a game:** Home → **Two players**, type two names, tap **Play**. When the keyboard closes, the screen should be exactly where it was: no band, nothing shifted up (the iOS standalone keyboard is the riskiest part of this release).
2. **Pass the phone for ten moves.** After each move the board should turn to the next player once the piece lands. Does it feel right, too slow, or too much? (`LOOK.motion.turn`, `turn2d` and `turnPause` in `src/look.js`.) Tap straight away as you receive the phone: the turn should finish at once and your tap should count.
3. **Whose move:** at a glance, is it obvious who is to move? Then switch **Turn the board** off (Options) and play a few moves: the player at the top should be marked in amber and named in the status.
4. **2D:** Options → View → 2D, and pass a few moves: the board should turn half a turn, pieces staying upright.
5. **Undo, hint, resign and draw:** Undo after a move (the board turns back), a Hint each, then Resign → **Agree a draw**. Check the result card's counts and both accuracies.
6. **Rematch:** colours should swap, with the names staying with the people.
7. **Interruptions:** mid-game, lock and unlock, then swipe the app away and relaunch: same position, facing the player to move, and the computer must never move.
8. **VoiceOver:** each move should be read with the name and whose move is next ("Alice played knight to f3. Bob to move.").
9. **Reduced motion** (Settings → Accessibility → Motion): the board should change sides with a short fade, no orbit.
10. **Smoothness on an SE-class phone:** the orbit after every move, especially in a busy middlegame.

### Checked here

- **Unit tests (Node):** 57 pass. New: two-player saves are envelope schema 2 with `mode: 'duo'` and solo saves keep schema 1 and their exact shape; **`store.js` as it shipped before pass-and-play** (kept as `test/fixtures/store-v1.js`) refuses a two-player save (won't load it, won't overwrite it) while still reading and writing the settings, records and preferences the new code writes; a schema-2 game save that isn't a two-player game is refused as newer; two-player records stay in their own key.
- **End to end:** Chromium (iPhone 13 emulation) 76 of 76; Playwright WebKit 26.6 74 passed, 2 skipped (the two offline-reload tests, which Playwright's WebKit can't run, as before). The new `test/e2e/duo.spec.js` plays complete games through the UI:

  | Game | View, board | Input | Motion |
  |---|---|---|---|
  | Scholar's mate (White mates), started from Home with names | 2D, Walnut | VoiceOver path | normal |
  | Fool's mate (Black mates) | 3D, Sage | touch | normal |
  | Loyd's stalemate | 3D, Slate | VoiceOver path | reduced |
  | Threefold repetition | 2D, Sage | touch | reduced |
  | Draw by agreement | 2D, Slate | touch | normal |
  | Castling, en passant and promotion (to queen and knight), both sides | 3D, Walnut / 2D, Slate | touch / VoiceOver path | normal / reduced |
  | Mate, rematch with colours swapped, resignation, the review | 3D, Walnut | taps | normal |
  | Undo (one move each way, after mate), hints per player | 3D | taps | normal |

  Before every move it checks that the board faces the player to move (or stays put on a fixed board), that the bottom panel is theirs, and the status. It also covers plan mode and review orientation, the PGN, the update flow in a two-player game, and the engine never being asked to move: either side to move, after a reload and backgrounding, after the watchdog's retry for a solo game a two-player game replaced, and from a stale tab that was searching. Removing the two engine guards makes all three engine tests fail (checked).
- **Handovers (`responsive.spec.js`), 8 per view, keys tapped straight after each move and a tap on the board mid-turn:**

  | | worst input delay | worst response | longest main-thread gap | long tasks during turns | turn frames p95 |
  |---|---|---|---|---|---|
  | Chromium, 4× throttle, 3D | 25–46 ms | 22–34 ms | 57–128 ms | none | 16.8 ms |
  | Chromium, 4× throttle, 2D | 17–39 ms | 15–21 ms | 49–73 ms | none | 16.8 ms |
  | Playwright WebKit, 3D | 19 ms | 17 ms | 34 ms | (no API) | 149 ms |
  | Playwright WebKit, 2D | 13 ms | 13 ms | 158 ms | (no API) | 162 ms |

  One Chromium run of the 3D check failed out of 11; it was while I had another browser running alongside the suite, and the next 10 passed. **The WebKit frame figures miss the budget.** That's Playwright's WebKit painting perspective layers in software at the emulated iPhone's 3× scale. Measured alone at 1× (SE size), the 3D turn is p95 33 ms, and the **existing** Flip orbit measures 45 ms the same way; the 2D turn is 17 ms and a move 17 ms. So the turn is no worse than the orbit that already shipped, but how smooth it is on an iPhone (which composites on the GPU) is unverified, and it's on the list above.
- **Older code, for real:** I built the previous release (`ef71300`) and opened it on a two-player save written by this code. It showed "A newer version is open elsewhere. Reload to continue.", opened Home, and after tapping **Play** the save was byte-for-byte unchanged. No computer move was made.
- **Screenshots:** `review/duo/` (`tools/duo-shots.mjs`), Chromium at device scale 2: Home's Two players tab, the start, White and Black to move, a handover mid-turn, check, checkmate, the result card, the game report, a key moment in review and **End the game?**, in 3D and 2D, at iPhone SE (375×667) and Pro Max (430×932).

### Not verified

- **How a handover feels with two people and a real phone:** timing, whether the orbit after every move tires, whether a tap while receiving the phone ever lands wrongly.
- **The iOS keyboard on Home's name fields** in the installed app: that the page isn't left shifted after it closes (§11.1). Leaving a field scrolls the window back, but I couldn't reproduce iOS's behaviour.
- **Turn smoothness on an SE-class iPhone** (above), and VoiceOver's actual speech of the new announcements.
- **WebKitGTK (`tools/webkit-check.mjs`)** wasn't re-run for this release; Playwright's WebKit was.

## The 3D redesign: what to look at first on your iPhone (about 10 minutes)

1. **Does it look 3D, and sharp?** Open a game in progress. The board should tilt away from you with a lit front edge, the far rank slightly narrower. Pieces should look solid, with soft shadows falling back and to the right. Then check the **Slate** board up close: the far squares should be crisp, not blurry.
2. **Tap the far rank.** Play a few moves onto your opponent's back two ranks, by tap and by drag, on the board you'll actually use. Taps that land on the wrong square are the main risk of a 3D board. If it's worse than the old board, try **Options → View → 2D** (the first release's design) and tell me which you'd keep as the default.
3. **Tap a piece's head.** In the start position, tap your d2 pawn's head, the queen's coronet and the king's cross. Each should select the piece you meant.
4. **Watch a full move, a capture, check and a mate** (Scholar's mate against Pip is fastest). The piece should lift, arc and land with the sound on landing, and a captured piece should tip over. Check pulses red under the king. At mate the king topples and the camera eases in. Is any of it too slow or too much? Every timing is in `src/look.js`.
5. **Flip the board** (Options → Flip): the camera should orbit smoothly round the board. Tap during the orbit: it should finish at once.
6. **Smoothness on your oldest phone**, if you have an SE-class one: the moves, the flip orbit and the game-start drop.
7. **Background it mid-move and come back.** Lock the phone during an animation and unlock: the board should be correct and still. (There's no WebGL, so there's no GPU context to lose; this checks iOS restoring the layers.)
8. **Promotion by tap.** Walk a pawn to the last rank and tap the promotion square: the tray of four pieces must stay open. (A bug where the tap's trailing click closed it was found and fixed in this release.)
9. **VoiceOver:** swipe across the board. Focus outlines now follow the tilted squares; check that they're where you'd expect.
10. **The new icon:** add to the Home Screen again to see it.
11. **2D** (Options → View → 2D): it should look and feel exactly like the first release. Then three things the first release got wrong on a phone: tap a pawn onto the last rank (the picker must stay open and show four pieces), and Flip (every piece must move to its new square). Switch back to 3D mid-game: the game shouldn't move off screen.
12. **Plan** (the new key): tap Plan, then drag e2 → e4 and g1 → f3 (the knight's arrow should bend), and tap a square to mark it. No piece should move, and the page shouldn't scroll or zoom while you drag. The arrow's tip should follow your finger. Then tap **Erase** (in Undo's place): tap one arrow, and swipe quickly across the others. Each should disappear as your finger crosses it, and when nothing is left the key should let go. Tap Plan again and play your move: the plan clears.

## Move feedback (DECISIONS.md §20)

**Revised: the rating moved from the opponent's bubble to a line of its own** above the opponent, because players couldn't see it in the bubble. **Then category icons were added** (a round icon per category, in the line and the game report). They sit inside the line's fixed 32 px height, so the board sizes below didn't change.

**Board size with the line** (WebKit, a game with feedback on against the same game with it off; a1 / h8 square in px, width × height):

| Viewport | View | Feedback off | Feedback on |
|---|---|---|---|
| SE, 375×667 | 3D | 46.7×41.7 / 44.0×37.1 | the same |
| SE, 375×667 | 2D | 46.9 | the same |
| 375×812 | 3D | 46.7×41.7 / 44.0×37.1 | the same |
| 375×812 | 2D | 46.9 | the same |
| Pro Max, 430×932 | 3D | 53.5×47.8 / 50.5×42.5 | the same |
| Pro Max, 430×932 | 2D | 53.8 | the same |
| SE in Safari with toolbars, 375×548 | 3D | 45.1×40.3 / 42.5×35.8 | 40.9×36.5 / 38.6×32.5 |
| SE in Safari with toolbars, 375×548 | 2D | 43.6 | 39.1 |
| SE landscape, 667×375 | 3D | 48.8×43.5 / 46.0×38.7 | the same |
| SE landscape, 667×375 | 2D | 44.9 | the same |

2D squares are square, so one number. In 2D on the toolbar SE, the line first overflowed the screen by 2 px, because the 2D board's size didn't count the gap above the line; fixed. The line adds no overflow anywhere. (In 3D landscape the game screen's content measures taller than the viewport with or without the line. The app clips it, and it was like that before.)

**Long lines** (WebKit, the line's content width against its box, with the icons):
- **Nothing is cut at 375, 390, 393, 402 or 430 px:** "Qxf7+ (??) Blunder / Nxe5 (★) Best", "Rxe8+ (×) Missed chance / Qxh7+ (★) Best", "exd8=Q+ (?!) Inaccuracy / exd8=N+ (★) Best", "Nbd2 (👍) Excellent / Rxe5 (★) Best" and "Rf7+ (!) Great move".
- **How:**
  - The icons add about 55 px.
  - Without changes, the two longest lines overflowed by 17–18 px at 375 px and by 20–30 px at 390–402 px.
  - So at 410 px and narrower the line drops the move number; the move list below shows it.
  - At 380 px and narrower the text is also 16 px, as before.
- **Pro Max** keeps the move number.
- **In landscape** the lines wrap onto two lines in the side column.

**Responsiveness with the line** (WebKit, "engine search never blocks taps, move feedback on", run alone without retries):
- **A fade-in on the line was tried and removed.** It made the first tap after your move about 100 ms slower to open and close Options: 470–590 ms against 390–440 ms on main. That's because it coincides with the sheet's slide in WebKit's software compositor. Without it, timings match main.
- **A pre-existing flaky check.** The test asks for at least 4 taps to land during the opponent's search. In unthrottled WebKit, with feedback on, the search lasts about 1.3–1.5 s, which is just 4 taps. So the check fails now and then on main too (2 of 14 runs), the same as on this branch after the fix (2 of 14). The timing budgets themselves always passed. CI retries once.

**Behaviour, end-to-end** (`test/e2e/feedback.spec.js`, Chromium and WebKit, 3D and 2D). A saved game, 1.e4 e5 2.Nf3, you play Black against Rosa, with feedback on:
- **Your earlier move is rated on load.** 1...e5's label is "Move 1, black: pawn to e5, book move." and the line reads "1… e5 Book move", with no best move. The bubble shows no rating. White's 1.e4 isn't rated.
- **A blunder is rated as you play.** 2...Qh4 gets `??`, the label "Move 2, black: queen to h4, blunder. Better was …", and the line "2… Qh4 Blunder" with the `??` icon, and "… Best" with the star. The announcer region receives the label, so VoiceOver hears it.
- **The opponent's move isn't rated.** After Rosa replies, the line still shows your rating, and her move has no glyph or category.
- **Tapping the move shows the best move.** The green arrow is drawn and the bubble reads "Blunder. … was better.", naming the same move as the line. Back to the game removes the arrow.
- **Undo takes it back.** The move and its rating go, and the line returns to "1… e5 Book move".
- **Off, nothing changes during play.** No glyphs, no categories in the labels or the bubble, and no line: the layout is as before.
- **The Home switch** starts a new game with feedback on (stored in the game) and is remembered in settings.

**The named best move, in the screenshots:** Nc6, so the examples in DECISIONS §20 and the README match what the engine says.

**Responsiveness** (measured with the first version; the line adds no engine work. `responsive.spec.js`, "engine search never blocks taps", now run with feedback off and on; budgets 100 ms input delay and response, 250 ms main-thread gap). Chromium is two clean runs on their own, 4× CPU throttle; WebKit is from the full run:

| Where | Feedback | Worst input delay | Worst response | Longest main-thread gap |
|---|---|---|---|---|
| Chromium, 4× throttle | off | 12.5 / 9.8 ms | 29.7 / 24.3 ms | 53.2 / 75.9 ms |
| Chromium, 4× throttle | on | 13.9 / 13.8 ms | 33.2 / 39.3 ms | 60.9 / 99.3 ms |
| WebKit | off | 4.0 ms | 15.0 ms | 16.0 ms |
| WebKit | on | 4.0 ms | 10.0 ms | 19.0 ms |

With feedback on, both workers search at once. The longest gap grows a little in Chromium (up to 99 ms against 76 ms), still well within budget. Post-game analysis, which now runs on the same second worker, measured 11.0–12.3 ms worst input delay and 73–94 ms longest gap in Chromium, and 8.0 ms and 40.0 ms in WebKit.

**Post-game timing** (Game 3, 79 positions, feedback off, so the review analyses the whole game): WebKit 3.8 s (3D) and 5.0 s (2D); Chromium 4.3 s and 5.3 s. Moving the analysis to its own worker didn't slow it.

**Full suites:**
- `npm test`: 53 of 53 pass.
- `CI=1 npx playwright test`: Chromium 56 of 56 pass. WebKit 54 pass, with 2 skipped (the offline-reload tests Playwright WebKit can't run).
- **With the line** (full run before the fade-in was removed, then the feedback, review and responsiveness specs again after): everything passes. The only failure was the flaky WebKit check above, which passed on retry.
- **With the icons** (full run, on its own): 109 passed, 2 skipped, 1 flaky. The flaky test is WebKit's "switching 3D → 2D → 3D mid-game", which expects 32 pieces after Pip's second reply. Pip sometimes captures there (e.g. 2.d4 exd4). That game has no feedback, so this change isn't involved.

**Screenshots:** `review/key-moments/`, iPhone SE and Pro Max, 3D and 2D:
- `*-01-home*`: the Move feedback switch on Home;
- `*-23-feedback*`: 2...Qh4?? rated after Rosa's reply: Qh4 (??) Blunder and Nc6 (★) Best on the line above Rosa;
- `*-22-report*`: the game report with each category's icon.

**Not checked:** VoiceOver's actual speech, and whether two workers searching at once cause any hitch or heat on an older iPhone (item 8 of the on-device list).

## Move categories and accuracy (DECISIONS.md §19)

**Categories: the REVIEW.md games plus Légal's mate** (`npm test`, `test/review.test.mjs`). Every position is scored at the shipping budget, the way the app does.

| Game | Asserted | Result |
|---|---|---|
| G1a | 1.e4 and 1...c5 are book; 3...Bb7?? is a blunder, "allows mate in 1"; 4.Qxf7# is the best move; White's accuracy beats Black's | pass |
| Légal's mate | 5.Nxe5!! is brilliant (the queen is left hanging); 5...Bxd1?? is a blunder, "allows mate in 2" | pass |
| G2 | 19.Nxe4?? and 20.c4?? are blunders; 19...dxe4× is a missed chance (it took the knight and gave back the queen fork); 24...Nf3+× missed mate in 1 | pass |
| G3 | 37.fxe4?? is a blunder; 38.Kf2? is a mistake, "allows mate in 2", Re1 better; 25.Rxe6 is not an error; 39...Nc4# is the best move | pass |

- **The rest of Game 3,** from the WebKit report screenshot, for a feel of the spread. White: 2 book, 11 best, 13 excellent, 7 good, 3 inaccuracies, 2 mistakes, 1 blunder; accuracy 85.9. Black: 2 book, 1 great (38...Rf7+), 17 best, 13 excellent, 5 good, 1 inaccuracy; accuracy 94.6.
- **Rule tests:**
  - every cut-off (0.04, 0.10, 0.20, 0.30);
  - Great's exclusions (only inaccuracies elsewhere, captures and evasions, mate in one);
  - Brilliant's conditions (near best, not already winning, not worse afterwards);
  - Missed chance against Blunder;
  - the mate details;
  - book moves that lose ground.
- **Accuracy tests:**
  - a perfect game is 100;
  - a 30-point drop scores 25.77;
  - a move that loses nothing scores 100;
  - a 100-point drop scores 0;
  - Black-to-start games;
  - a mate counts as ±1000.
- **Opening book:** the Ruy Lopez is in book to move 3; 3...h5 is out; a transposition (1.Nf3 Nc6 2.e4 e5) is found.
- **Margin check** (Node, Game 3):

  | Margin (cp) | Time |
  |---|---|
  | 0 | 7.4 s |
  | 60 | 7.3 s |
  | 120 | 7.2 s |

  37.fxe4?? and 38.Kf2? came out the same at all three. Only borderline inaccuracies moved.
- **Book set build time:** 53 ms in Node, once per worker, on the first review.

**Behaviour, end-to-end** (`test/e2e/review.spec.js`, Chromium and WebKit, 3D and 2D):
- **Accuracy arrives after the game.** After 39...Nc4# the result card reads "Checking the game for key moments…", then "Accuracy: you N%, Dr. Ofori N%."
- **The move list and labels are right.** 38.Kf2 shows `?` and 37.fxe4 shows `??`. 1.e4's label is "Move 1, white: pawn to e4, book move."
- **The report adds up.**
  - Review opens it with 11 rows.
  - Each side's counts total 39, one per move.
  - White has at least one blunder.
  - After the analysis the status line explains accuracy.
- **Review walks the key moments.** Start review lands on a key moment. ⚡ reaches 38.Kf2, where the bubble reads "Allows mate in 2. Re1 was better.", the green arrow is drawn, and VoiceOver hears "Move 38, white: king to f2, mistake, allows mate in 2. Better was rook to e1."
- **The report reopens.** Options → Game report opens it again, and Close closes it.
- **The §18 checks still pass:** pause, undo, new game and offline (G1a: "Move 3, black: bishop to b7, blunder, allows mate in 1. Better was …").

**Timing.** Game 3 (79 positions), from the result card opening to the last category, in this PR's full run:

| Where | 3D | 2D | Before (§18) |
|---|---|---|---|
| Playwright WebKit | 4.9 s | 5.4 s | 4.4–6.0 s |
| Chromium | 5.8 s | 6.8 s | 4.8–6.3 s |
| Node 22 (container) | | | 6.2–7.2 s |

Node takes 7.2 s now, within the earlier range: the margin and the book cost nothing measurable.

**Responsiveness while it runs** (`responsive.spec.js`, "post-game analysis never blocks taps"; budgets 100 ms and 250 ms):

| Where | Worst input delay | Worst response | Longest main-thread gap |
|---|---|---|---|
| Chromium, 4× throttle | 9.1 ms | 31.8 ms | 64.2 ms |
| WebKit | 8.0 ms | 13.0 ms | 40.0 ms |

**Full suites:**
- `npm test`: 53 of 53 pass.
- `CI=1 npx playwright test`: Chromium 51 of 51 pass. WebKit 49 pass, with 2 skipped (the offline-reload tests Playwright WebKit can't run).

**Screenshots:** `review/key-moments/`, iPhone SE and Pro Max, 3D and 2D:
- `*-20-review-card*`: the result card with accuracy;
- `*-21-key-moment*`: 38.Kf2 with Re1 drawn;
- `*-22-report*`: the game report.

The SE report fits without scrolling.

## Post-game review (DECISIONS.md §18)

*Superseded in part by §19 above:* marks became categories, and the result card's count became accuracy. The engine-budget, cancellation and responsiveness results below still stand.

**Marks: the REVIEW.md games** (`npm test`, `test/review.test.mjs`). Each position was scored at the shipping budget, the same way the app does.

| Game | Expected (REVIEW.md §7.1) | The engine marks | Result |
|---|---|---|---|
| G1a | 3...Bb7 is a blunder | 3...Bb7?? (allows 4.Qxf7#) | pass |
| G2 | 19.Nxe4 and 20.c4 are blunders | 19.Nxe4?? and 20.c4??; also 24...Nf3+? (missed 24...Nd3#) | pass |
| G3 | 38.Kf2 is a blunder, Re1 better; 25.Rxe6 flagged | 38.Kf2? **allows mate in 2**, Re1 better; **37.fxe4??** is the blunder; 25.Rxe6 is not marked | the engine disagrees; tests assert the engine |

- **Why G3 differs.** The REVIEW.md judgements were made by hand, and the engine overrules two of them. I rechecked both at 1,000,000 nodes (20× the budget), with the same answer:
  - 25.Rxe6 is the engine's own first choice (about −0.5 for White, at both budgets).
  - After 37.fxe4 White is about ten pawns down, so 38.Kf2 couldn't lose a won or level game. It did walk into a forced mate, though, and that has its own mark.
  
  A correction note is in REVIEW.md.
- **The rule tests** (`thresholds`) cover:
  - the 0.30 and 0.20 cut-offs;
  - the engine's own move never being marked;
  - lost positions getting worse;
  - being mated sooner;
  - missed mate in 2 versus mate in 5;
  - walking into mate when already hopeless.

**Timing.** These are times for the whole game, from the result card opening (or Home closing) to the last mark. Game 3 has 79 positions.

| Where | Time | Notes |
|---|---|---|
| Node 22 (V8), container | 6.2–7.2 s | max 142 ms per position; 50,000 nodes each |
| Playwright WebKit 26.6, normal speed | 4.4–5.9 s (3D), 5.5–6.0 s (2D) | `review.spec.js`, two runs |
| Chromium, normal speed | 4.8–5.3 s (3D), 5.9–6.3 s (2D) | `review.spec.js`, two runs |
| Chromium, 4× CPU throttle | 5.0 s | the throttle doesn't reach the worker, so this checks the main thread only |
| Playwright WebKit, pinned to **one core shared with a busy loop** | **28.0 s** | `taskset`; the same marks came out, including 38.Kf2 / Re1 |
| Any device: the bound | ≤ 33 s for a 40-move game | 81 positions × the 0.4 s cap |

**Responsiveness while it runs** (Chromium, 4× throttle; `responsive.spec.js`, "post-game analysis never blocks taps"). Options was opened and closed four times, then the test stepped into review, tapped ⚡ and went back to the game, all while marks were still arriving:
- worst input delay 12.9 ms and worst visible response 26.8 ms (budget 100 ms);
- longest main-thread gap 80.9 ms (budget 250 ms).

The same test in Playwright WebKit at normal speed: 15.0 ms, 20.0 ms and 45.0 ms. The existing "engine search never blocks taps" test still passes: 11.1 ms, 22.1 ms and 83.0 ms in throttled Chromium, and 11.0 ms, 12.0 ms and 37.0 ms in WebKit.

**Full suites:**
- `npm test`: 49 of 49 pass.
- `npx playwright test`: Chromium 51 of 51 pass. WebKit 49 pass, with 2 skipped: the two offline-reload tests, which Playwright WebKit can't run.

**Behaviour, end-to-end** (`test/e2e/review.spec.js`, Chromium and WebKit, 3D and 2D):
- **Marks arrive after the game.** After 39...Nc4# the result card reads "Checking the game for key moments…", then "Your moves: …".
- **Marks show in the move list.** 38.Kf2 shows `?`, 37.fxe4 shows `??`.
- **Review and ⚡ jump to the marks.** Review lands on a marked move and the green better-move arrow is drawn. ⚡ steps to 38.Kf2, where the bubble reads "Allows mate in 2. Re1 was better."
- **VoiceOver gets the same text.** The move button's label and the announcement are both "Move 38, white: king to f2, allows mate in 2. Better was rook to e1."
- **Cancellation is clean.** Home pauses the analysis (no marks arrive while it's open) and closing Home resumes it. Undo after the game removes the result and every mark, and the analysis doesn't restart. A new game starts clean. There are no console errors.
- **Offline** (Chromium; Playwright WebKit can't reload offline): after an offline relaunch, G1a still marks 3...Bb7??.

**Screenshots:** `review/key-moments/`, iPhone SE and Pro Max, 3D and 2D:
- `*-20-review-card*`: the result card's count;
- `*-21-key-moment*`: 38.Kf2 with Re1 drawn.

They're Chromium stills at device scale 2, for the WebKit perspective reason given below. Captured with `node tools/review.mjs review/key-moments chromium --only=se,promax --moments=20,21 [--2d]`.

**Not checked on an iPhone:** how long analysis takes on an iPhone 8-class phone (bounded above at ~33 s), and how VoiceOver actually speaks the marks.

## The 3D redesign: what was checked here

**Important: how the screenshots were taken.**

- **Playwright's WebKit screenshot API on Linux paints 3D-transformed layers without perspective.** It's a software snapshot that drops it. Its **video screencast comes from the real compositor and shows the board correctly**, as does Chromium.
- So the review stills are from **Chromium at device scale 2** (`review/after/*.jpg`). Real-WebKit evidence is **compositor frames** (`review/after/webkit-frames/`, 1×, video-compressed) and **recordings** (`review/after/*.webm`, WebKit).
- iOS composites CSS 3D with Core Animation, which isn't affected. But I couldn't check it, and it's item 1 above.
- **Also found and designed around:** WebKit's Linux compositor ignores the x/y perspective terms of a single collapsed projective `matrix3d`. The board uses a CSS `perspective` on the scene and affine matrices per layer, which every engine composites the same way (DECISIONS.md §15).

**Measurements, before and after** (`tools/measure.mjs`; the raw JSON is in `review/before/` and `review/after/`):

- **Launch → first tap:** from navigation to the first tap on e2 that selects it, in a game in progress.
- **Frames:** `requestAnimationFrame` intervals for 2.2 s after a move (including the computer's reply), and 1.2 s after Qxb7 (a capture, then the reply).
- **Piece body:** the smallest piece's visible silhouette.
- **Tap success:** 600 simulated taps per square, aimed at the centre of the region that selects that square, with Gaussian finger error σ = 1.5 mm, clamped to the screen. Both colours.
- **Caveat:** these are emulated phones, not iPhones. Playwright's WebKit composites in software, so its frame times are pessimistic. The square sizes and tap accuracy are geometry, and carry over exactly.

### webkit

| Phone | | Launch → first tap | Move frames p50 / p95 / max (>25 ms) | Capture frames p50 / p95 / max (>25 ms) | Smallest square (w × h) | Smallest piece body (w × h) | Tap success: far rank / worst square / mean |
|---|---|---|---|---|---|---|---|
| iPhone SE (375×667) | before | 213 ms | 16 / 17 / 18 (0) | 16 / 18 / 29 (1) | 46.9 × 46.9 | 26.3 × 23.4 | 97.0% / 95.5% / 97.2% |
| iPhone SE (375×667) | after 3D | 248 ms | 16 / 27 / 79 (7) | 16 / 37 / 59 (11) | 44 × 37.1 | 28.6 × 30.7 | 93.8% / 89.3% / 93.8% |
| iPhone SE (375×667) | after 2D | 191 ms | 16 / 17 / 18 (0) | 16 / 17 / 36 (1) | 46.9 × 46.9 | 26.3 × 23.4 | 97.0% / 95.5% / 97.2% |
| 393×852 | before | 188 ms | 16 / 17 / 28 (1) | 16 / 17 / 24 (0) | 49.1 × 49.1 | 27.5 × 24.6 | 98.7% / 97.8% / 98.8% |
| 393×852 | after 3D | 239 ms | 16 / 17 / 88 (1) | 16 / 26 / 72 (4) | 46.1 × 38.8 | 30.0 × 32.1 | 97.0% / 93.3% / 96.6% |
| 393×852 | after 2D | 175 ms | 16 / 18 / 24 (0) | 16 / 19 / 32 (1) | 49.1 × 49.1 | 27.5 × 24.6 | 98.7% / 97.8% / 98.8% |
| Pro Max (430×932) | before | 180 ms | 16 / 17 / 36 (2) | 16 / 18 / 39 (1) | 53.8 × 53.8 | 30.1 × 26.9 | 99.4% / 98.8% / 99.4% |
| Pro Max (430×932) | after 3D | 225 ms | 16 / 17 / 106 (1) | 16 / 20 / 83 (3) | 50.5 × 42.5 | 32.8 × 35.2 | 98.4% / 95.8% / 98.3% |
| Pro Max (430×932) | after 2D | 201 ms | 16 / 17 / 145 (2) | 16 / 18 / 37 (1) | 53.8 × 53.8 | 30.1 × 26.9 | 99.4% / 98.8% / 99.4% |

### chromium (4x CPU throttle)

| Phone | | Launch → first tap | Move frames p50 / p95 / max (>25 ms) | Capture frames p50 / p95 / max (>25 ms) | Smallest square (w × h) | Smallest piece body (w × h) | Tap success: far rank / worst square / mean |
|---|---|---|---|---|---|---|---|
| iPhone SE (375×667) | before | 586 ms | 16.7 / 16.7 / 16.8 (0) | 16.7 / 16.8 / 16.8 (0) | 46.9 × 46.9 | 26.3 × 23.4 | 97.0% / 95.5% / 97.2% |
| iPhone SE (375×667) | after 3D | 476 ms | 16.7 / 16.7 / 16.8 (0) | 16.7 / 16.7 / 33.3 (1) | 44 × 37.1 | 28.6 × 30.7 | 93.8% / 89.3% / 93.8% |
| iPhone SE (375×667) | after 2D | 516 ms | 16.7 / 16.8 / 33.4 (1) | 16.7 / 16.8 / 33.3 (1) | 46.9 × 46.9 | 26.3 × 23.4 | 97.0% / 95.5% / 97.2% |
| 393×852 | before | 586 ms | 16.7 / 16.8 / 16.8 (0) | 16.7 / 16.7 / 33.2 (1) | 49.1 × 49.1 | 27.5 × 24.6 | 98.7% / 97.8% / 98.8% |
| 393×852 | after 3D | 551 ms | 16.7 / 16.7 / 16.8 (0) | 16.7 / 16.8 / 16.8 (0) | 46.1 × 38.8 | 30.0 × 32.1 | 97.0% / 93.3% / 96.6% |
| 393×852 | after 2D | 527 ms | 16.7 / 16.8 / 16.8 (0) | 16.7 / 16.7 / 16.8 (0) | 49.1 × 49.1 | 27.5 × 24.6 | 98.7% / 97.8% / 98.8% |
| Pro Max (430×932) | before | 471 ms | 16.7 / 16.8 / 33.3 (1) | 16.7 / 16.7 / 16.8 (0) | 53.8 × 53.8 | 30.1 × 26.9 | 99.4% / 98.8% / 99.4% |
| Pro Max (430×932) | after 3D | 538 ms | 16.7 / 16.7 / 16.8 (0) | 16.7 / 16.7 / 33.4 (1) | 50.5 × 42.5 | 32.8 × 35.2 | 98.4% / 95.8% / 98.3% |
| Pro Max (430×932) | after 2D | 468 ms | 16.7 / 16.7 / 16.8 (0) | 16.7 / 16.8 / 16.8 (0) | 53.8 × 53.8 | 30.1 × 26.9 | 99.4% / 98.8% / 99.4% |

**Complete games in real WebKit (Playwright WebKit 26.6), through the UI only** (`tools/playthrough.mjs`, `review/after/playthrough-webkit.json`). The player is a greedy mover; every move goes through the screen: a touch tap on the piece where it's drawn, then on the target, or focus + Enter on the square buttons (VoiceOver's path). Each ran from the opponent list to the game-over card with **no console errors** (final run, after 2D replaced Flat):

| Opponent | Side | View | Board | Input | Motion | Plies | Result |
|---|---|---|---|---|---|---|---|
| Pip | White | 3D | Sage | touch | full | 125 (1 promotion) | won, checkmate |
| Marco | Black | 3D | Walnut | VoiceOver-style | reduced | 99 (1 promotion) | draw, stalemate |
| Aiko | White | 2D | Slate | touch | full | 60 (1 promotion, by touch) | lost, checkmate |
| Rosa | Black | 3D | Slate | touch | reduced | 209 | lost, checkmate |
| Tomasz | White | 2D | Walnut | VoiceOver-style | full | 70 | lost, checkmate |
| Neutro | Black | 3D | Sage | touch | full | 37 | lost, checkmate |
| Priya | Black | 2D | Sage | touch | reduced | 35 | lost, checkmate |

**Bug found by this run and fixed:** a touch tap onto the promotion square opened the picker, and the tap's trailing `click` then landed on the picker's backdrop and closed it. Mouse clicks don't do this, which is why the old test passed. The same handler existed before the redesign, so promotion by tap was probably unreliable on the iPhone too. A new e2e test taps with touch and fails without the fix.

## Checked in Node (V8), locally and on GitHub Actions

| Check | Result |
|---|---|
| Perft on 7 standard positions (start, Kiwipete, CPW 3–6 incl. mirrored 4), to depth 4–5 | All match published counts |
| Castling through/out of/into check, rights lost on king/rook move or rook capture | Pass |
| En passant, incl. the horizontal-pin case and "ep square only when legal" | Pass |
| Promotion to all four pieces (both colours, incl. capture-promotions), SAN | Pass |
| Check/checkmate/stalemate, threefold (incl. castling-rights difference), fifty-move (mate on the 100th half-move still wins), insufficient material | Pass |
| Incremental hash = fresh hash over 1,800 random plies; FEN round trip | Pass |
| Tests fail when rules break | Verified by mutation: removing the castling attack check fails perft and the castling test; disabling the ep-pin check fails its test |
| Engine finds mates in 1, 2 and 3 and takes hanging material | Pass |
| **A complete game from the start position at every level (1–8)**; levels 3+ beat a random mover | Pass (~35 s total) |
| Storage: stale tab refused, newer schema never overwritten, records merge, corrupt or blocked storage doesn't throw | Pass |

## Checked in Chromium (desktop Chromium, iPhone 13 emulation): not WebKit

46 Playwright tests against the production build served under `/neutrochess/`, locally and in CI. The same suite runs in Playwright WebKit (below). All of the original 19 still pass unchanged on the 3D board; 27 are new for the 3D board, the 2D view and plan mode:

- **Hit-testing (12 tests):** iPhone SE, 393×852 and Pro Max; 3D and 2D; white and black; start position and a crowded middlegame. Every square's projected centre, points 30% of the way to its edges, and the centre of every piece's body each land on the right square. No square is narrower than 43 px or shallower than 36 px in 3D (46 px in 2D). Then real pointer taps on each of the player's pieces select it, and a second tap deselects it.
- **View preference:** 2D is stored in its own key (`neutrochess:v1:view`), the settings key is byte-for-byte unchanged, a move works in 2D, and 2D survives a relaunch (set before the first paint).
- **2D is the first release's design (3 tests):** its flat colours and vector pieces, with none of the 3D layers shown and no 3D image requested by the page; Flip puts every piece on its new square; switching 3D → 2D → 3D mid-game keeps the position, a move works in each, the game stays on screen, and 3D gets a shadow per piece back.
- **Captured pieces** are drawn whole beside the name, in 3D and 2D (the last icon was clipped by a few pixels).
- **Plan mode (5 tests):**
  - in 3D and 2D: a drag draws an arrow from centre to centre, a knight's is an L, and a tap marks a square;
  - drawing either again removes it, and nothing moves or is saved;
  - after leaving plan mode, the board moves pieces again, and the move clears the plan;
  - **Erase,** in 3D and 2D: while planning, Undo becomes Erase (disabled until there's something to erase). A tap on one shaft removes only that arrow, a three-event swipe along a rank removes the two arrows it crosses, and a tap on a marked square unmarks it. With nothing left, it goes back to drawing, and leaving plan mode brings Undo back;
  - by keyboard (VoiceOver's path): start square, then target, and the same square twice marks it. Square labels list their arrows, and while erasing, choosing a square erases its mark and its arrows.
  
  Mutation checks: the L test fails if knights draw straight, the clearing test fails if plans outlive their position, and the swipe test fails if a swipe isn't filled in between pointer events.
- **Flip:** the camera orbits, a tap mid-orbit finishes it, and the board lands flipped and playable.
- **Reduced motion:** nothing on the board animates; the mated king is down immediately and the result card opens.
- **Promotion by touch, in 3D and 2D:** the picker stays open after the tap's trailing click (the bug fixed in this release), and every choice shows its piece.
- **Offline:** additionally fetches every kind of sprite and all three board materials from the cache, and waits for the board to be revealed.

The original 19:

- **First launch:** pick an opponent, tap moves, the computer replies, and both moves are announced.
- **Drag and drop:** an illegal drop snaps back.
- **Castling:** king two squares, or onto its rook by tap or drag, for both colours.
- **Promotion picker:** all four pieces.
- **Hint, undo, and undo during a search:** a stale reply never lands.
- **Checkmate and resignation:** the result card and records.
- **Reload:** it resumes exactly, including when the reload happens mid-search; background/foreground doesn't duplicate anything.
- **Second tab:** it follows the first tab's moves; an older version refuses to overwrite a newer schema.
- **Keyboard / assistive-tech activation:** a whole move with no pointer.
- **A complete game to checkmate:** level 8 versus a random-moving player.
- **Offline:** relaunch offline after first launch, start a game, and the computer moves.
- **Update flow:** a "pushed" version is detected mid-game, isn't applied and leaves the game untouched. It's applied between games, and records survive.
- **Responsiveness, with 4× CPU throttling.** Each test fails if a tap's handler runs more than 100 ms late or a visible response takes over 100 ms. A background probe also fails it if the main thread freezes for over 250 ms; that limit is looser only because shared CI machines are noisy. The tests run with sound off (see the audio note below). Results:

  | Scenario | Worst tap delay | Worst response | Longest main-thread gap |
  |---|---|---|---|
  | During a full-strength search (first release) | ~37 ms | ~40 ms | ~65 ms |
  | During a full-strength search (3D board, final run) | 17.9 ms | 33.3 ms | 79.9 ms |
  | Rapid sheet/screen changes with immediate taps, including hit-testing every action button for invisible overlays (first release) | ~9 ms | ~38 ms | ~66 ms |
  | Same, 3D board, final run | 12.3 ms | 26.8 ms | 48.5 ms |
  | First tap after launch (first release) | — | ~40 ms | — |
  | Same, 3D board, final run | — | 32.0 ms | — |

  The same tests in Playwright WebKit (normal speed, final run): during a search, 14 ms worst delay, 19 ms worst response and a 34 ms gap; screen changes 6 / 9 / 30 ms; first tap after launch 9 ms.

  Injecting just 40 ms of extra work into a screen change makes the first two tests fail, so the check has teeth.
- **No console errors** in any of these runs.

**Screenshots** (`tools/review.mjs`; before: `review/before/`, after: `review/after/`) were taken at iPhone SE (375×667), 393×852 and Pro Max (430×932). They're full-screen, as the installed app would be, with **simulated** safe-area insets (`?debugsafe`). Landscape was also checked. These verify layout logic only; they aren't iOS rendering.

## Checked in real WebKit

**The 3D redesign in Playwright WebKit 26.6 (locally):**

- **Full e2e suite:** 41 tests, the offline test skipped as before (see below). The results are in the final table at the end of this file.
- **Seven complete games** through the UI, listed at the top of this file.
- **Compositor frames of every moment at all three sizes** (`review/after/webkit-frames/`), and **recordings** of a full move with the reply, a capture, and checkmate (`review/after/recordings/`). The before recordings are in `review/before/`.
- **Measurements** are in the table at the top of this file. WebKit here composites in software, so its frame times are pessimistic. A finding from them (pieces sharing one paint layer) was real and is fixed. What's left (a few slow frames as a capture lands) is noted for on-device checking.


**WebKitGTK 2.52.6 via WebKitWebDriver (local, Linux).** `tools/webkit-check.mjs` pins the browser to a single CPU core shared with a busy loop, which roughly emulates a much slower device.

| Scenario | Worst tap delay | Worst response | Longest main-thread gap |
|---|---|---|---|
| During a level-8 search (first release) | 26 ms | 70 ms | 57 ms |
| During a level-8 search (3D board) | 10 ms | 59 ms | 57 ms |
| Screen changes: Options → New game → pick opponent → back → Options (first release) | 21 ms | — | 119 ms |
| Same, 3D board | 18 ms | — | 40 ms |

- **Offline:** after the service worker installed, the web server was killed and the app reloaded. It relaunched from cache and the computer played its move. Re-checked with the 3D board: it relaunched offline with all assets, and the computer moved.
- **Found and fixed here:**
  - service-worker install work was landing on the main thread during launch;
  - the engine starting during first paint.

  See DECISIONS.md §11.2.
- **Remaining:** the first tap of a session stalls ~0.5 s while WebKitGTK starts its GStreamer audio backend (568 ms measured), with or without a sound server. This is Linux-specific plumbing. iOS uses CoreAudio, which I couldn't measure.

**Final local run of every suite, with both views and plan mode (with Erase):** `npm test` 44/44. Chromium e2e 46/46. WebKit e2e 45 passed, with the offline test skipped as before and no retries needed. (The run before the 2D view: 35/35 and 34 + 1 skipped.) While developing, the WebKit test "engine search never blocks taps" failed 1 time in 6. The cause was the Options sheet's blurred shadow slowing each open/close in this software-composited WebKit, so only 3 of the required 4 taps landed during the search. Without the shadow it passed 8 of 8 with no retries. The original release passed 6 of 6 on the same machine. The test itself is unchanged.

**Playwright WebKit (GitHub Actions, Ubuntu).** It runs the full suite at normal speed and gates deploys, with two exceptions:

- **The offline test is skipped** there: Playwright's WebKit can't reload while emulating offline. Real-WebKit offline relaunch is covered by the WebKitGTK check above.
- **The responsiveness tests are lenient there.** Playwright's *headless* WebKit on GitHub's runners shows intermittent 0.4–0.6 s main-thread stalls whenever a search starts, even unthrottled and with sound off (for example, worst tap delay 458 ms on one run and 74 ms on its retry). Real WebKit doesn't: WebKitGTK under a much harsher CPU squeeze is clean (table above). So on that runner the tests fail only on a dead button (over 1 s) and log the numbers. The 100 ms budgets are enforced by the throttled Chromium gate.

**WebKit under a CPU squeeze on GitHub's shared runners was tried and dropped as a gate.**

- **What it showed:** with the browser, test runner and server squeezed onto 1–2 cores beside a busy loop, input itself stayed fine (taps handled in 9–13 ms during a level-8 search). But the probe saw intermittent 0.6–1 s main-thread gaps that came and went between retries, even with sound off.
- **Why that's the runner, not the app:** the same checks in real WebKit with only the browser squeezed (the WebKitGTK table above) are clean.
- **The consequence of gating on it:** a gate that flips on retries would block deploys at random.
- **Where squeezed checks live now:** the strict throttled gate is Chromium at 4×, and squeezed real-WebKit numbers come from `tools/webkit-check.mjs`.
- **On iPhone:** whether search start-up causes any hitch is item 2 of the on-device list below.

## What I could not verify (needs a real iPhone)

- **Add to Home Screen:** the icon, the name ("NeutroChess") and a full-screen launch.
- **The standalone viewport:** whether there's a dead band at the top or bottom, and how it handles the notch, Dynamic Island and home indicator. The code measures `screen.height` and uses `env(safe-area-inset-*)`, but only a device shows what iOS actually reports. A first on-device check (iOS 26, 393×852) found the bottom 59 pt cut off; fixed by sizing the document to the measured app height (DECISIONS.md §11.1). That fix still needs confirming on the device.
- **iOS Web Audio:**
  - the unlock on the first tap and how long it takes;
  - whether the silent switch is respected (via `navigator.audioSession.type = 'ambient'`, iOS 16.4+);
  - whether music in other apps keeps playing.
- **VoiceOver's actual speech:** labels and live-region announcements were checked in the DOM, not spoken.
- **Post-game review on an old phone:** how long a 40-move game takes to analyse on an iPhone 8-class device. Measured here: 5–6 s at normal speed, 28 s on one squeezed core, and at most ~33 s by construction.
- **Old-iPhone performance:** frame rate of piece animation, and how long level 8 thinks. The node budget is fixed, so on an older phone it thinks longer; there's a hard cap of 6 s.
- **Interruptions as iOS delivers them:** a phone call, locking the phone, or swiping the app away mid-think. They were simulated with reloads and `visibilitychange`.
- **The update flow** inside an installed iOS app.

## What to try first on the iPhone (about 10 minutes)

1. **Install and launch.** Open the site in Safari, then Share → Add to Home Screen. Launch from the icon. Check there are no gaps above or below the app, in portrait and after rotating.
2. **Taps straight after launch.** Within a second of launching, tap **Play** (or a piece) and check it reacts instantly. Then pick **Neutro** and, while it's thinking, tap **Options** and **Close** repeatedly. If the first tap of a session ever feels sticky, try again with Sound off in Options. That isolates the audio start-up.
3. **Interruptions.** Mid-game, while the computer is thinking:
   - lock the phone and unlock it;
   - swipe the app away and relaunch it;
   - take or decline a call if you can.

   The game should resume at the same move, and the computer should still reply.
4. **Offline.** Turn on Airplane Mode, relaunch, and play a few moves against any level.
5. **Sound.** Check you hear move sounds with the silent switch off, silence with it on, and that a podcast or music keeps playing.
6. **VoiceOver.** Swipe across the board, make a move with two double-taps, and listen for the computer's move.
7. **Post-game review.** Finish a game (Scholar's mate against Pip is quickest, or resign one).
   - The result card should say "Checking the game for key moments…" and then show both accuracies within a few seconds; note how long it takes.
   - Tap **Review**: the game report should fit the screen, with a count per category. Tap **Start review**: you should land on a key moment with its category in the bubble.
   - Tap ⚡ to step through the key moments.
   - With VoiceOver on, each move should be read with its category.
   - Is any category's wording or colour confusing?
8. **Move feedback.** On Home, switch on **Move feedback** and start a game against Marco or stronger.
   - After each of your moves, the line above the opponent should show its rating within about a second, e.g. "2. Nf3 Best move", and the best move on the right when you slip. Can you read it at a glance, mid-game? Does the board stay put when it appears?
   - Tap one of your rated moves: the better move should be drawn in green. Then go back to the game.
   - Play quickly through the opening: taps should stay instant while the opponent thinks and your move is rated at the same time. Note whether the phone gets warm.
   - With VoiceOver on, each of your moves should be read with its rating.
9. **Update.** Push any small change to `main` and wait for the deploy. Open the installed app mid-game: it shouldn't change, and Options shows "Update ready". Finish the game and tap **New opponent**: About should now show the new version.
