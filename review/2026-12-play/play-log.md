# Play log, 13 December 2026

Raw log of the WebKit play sessions behind [REVIEW.md](../../REVIEW.md), in the order played (times are UTC). Playwright WebKit 2359 on Linux, 393×852, 59/34 pt simulated insets, touch taps. "My" moves were chosen by the app's own Stockfish in Node at the level named in each session and then tapped on the board. A session that starts twice is a rerun after a bug **in my harness** (for example it computed a move for the position before an Undo); those were not app faults. `[shot]` lines name the screenshot taken at that point. Scripts: [`tools/review-play/`](https://github.com/strikeadeal/neutrochess/tree/claude/exciting-maxwell-anr6e5-repro/tools/review-play) on the reproduction branch.

```text
00:37:49 ## Session 1: first launch, tour (WebKit 393x852, insets 59/34, touch)
00:37:50 Home open after 279 ms (wall, local server, unthrottled)
00:37:51   [shot] review/2026-12-play/01-first-launch.jpg
00:37:51 Home text: NeutroChess | Records | Settings | Play Pip | White · Feedback off | UP NEXT | Challenge Pip | Story · Rung 1 | Daily puzzle | Find the win | Learn Italian Game | Giuoco Piano: c3 and d4 | PROGRESS | 1,200? | Puzzle rating | 0/13 | Rungs | 0/11 | Opponents | 0/39 | Lines
00:37:51 Home aria (first 1500):
- dialog "NeutroChess":
  - tabpanel "Home":
    - banner:
      - heading "NeutroChess" [level=1]
      - button "Records"
      - button "Settings"
    - button "Play Pip as White. Move feedback off.": Computer Play Pip White · Feedback off
    - region "Up next":
      - heading "Up next" [level=2]
      - button "Play Pip as White. Story · Rung 1 of 13.": Challenge Pip Story · Rung 1
      - button "Puzzle of the day. Puzzles · Find the win · Black to play.": Daily puzzle Find the win
      - 'button "Learn · Giuoco Piano: c3 and d4. Courses · Italian Game · line 1 of 6."': "Learn Italian Game Giuoco Piano: c3 and d4"
    - region "Progress":
      - heading "Progress" [level=2]
      - list:
        - listitem: 1,200? Puzzle rating
        - listitem: 0/13 Rungs
        - listitem: 0/11 Opponents
        - listitem: 0/39 Lines
  - navigation "Home and the ways to play":
    - heading "Home and the ways to play" [level=2]
    - tablist "Home and the ways to play":
      - tab "Home" [selected]
      - tab "Computer"
      - tab "2 players"
      - tab "Story"
      - tab "Puzzles"
      - tab "Courses"
00:37:53   [shot] review/2026-12-play/02-tab-solo.jpg
00:37:53 tab solo: play button = "Play Pip as White / Move feedback off"
00:37:54   [shot] review/2026-12-play/02-tab-duo.jpg
00:37:54 tab duo: play button = "Play Player 1 v Player 2 / Player 1 moves first as White"
00:37:54   [shot] review/2026-12-play/02-tab-story.jpg
00:37:54 tab story: play button = "Play Pip as White / Rung 1 of 13 · club rules"
00:37:55   [shot] review/2026-12-play/02-tab-puzzle.jpg
00:37:55 tab puzzle: play button = "Start a puzzle / Normal · any theme"
00:37:56   [shot] review/2026-12-play/02-tab-courses.jpg
00:37:56 tab courses: play button = "Learn · Giuoco Piano: c3 and d4 / Italian Game · line 1 of 6"
00:37:57   [shot] review/2026-12-play/03-records-empty.jpg
00:37:57 Records: Home | Records | Against the computer | No games finished yet. | Opponent	W	D	L | Pip | Rated 200 | 0	0	0 | Rosa | Rated 400 | 0	0	0 | Marco | Rated 600 | 0	0	0 | Priya | Rated 800 | 0	0	0 | Tomasz | Rated 1100 | 0	0	0 | Femi | Rated 1200 | 0	0	0 | Margit | Rated 1300 | 0	0	0 | Joon | Rated 1400 | 0
00:39:05 ## Session 2: Pip as White, Move feedback ON, Evaluation bar ON, hints and undo
00:39:07 feedback checked true eval checked true
00:39:07 play button: Play Pip as White / Evaluation on · Move feedback on
00:39:07   [shot] review/2026-12-play/10-pip-setup-fb-eval.jpg
00:39:08   [shot] review/2026-12-play/11-pip-start.jpg
00:39:12 move 3: hint tapped; status "Your move" feedback "Nf3 Book move"
00:39:12   [shot] review/2026-12-play/12-pip-hint.jpg
00:39:14 after a Pip-level move: feedback line "Rg1 Blunder Nc3 Best" eval ""
00:39:15   [shot] review/2026-12-play/13-pip-feedback-after-weak-move.jpg
00:39:15 undo tapped; moves now 8 ; feedback line: dxe5 Best move
00:39:15   [shot] review/2026-12-play/14-pip-after-undo.jpg
00:40:50 ## Session 2: Pip as White, Move feedback ON, Evaluation bar ON, hints and undo
00:40:52 feedback checked true eval checked true
00:40:52 play button: Play Pip as White / Evaluation on · Move feedback on
00:40:52   [shot] review/2026-12-play/10-pip-setup-fb-eval.jpg
00:40:53   [shot] review/2026-12-play/11-pip-start.jpg
00:40:57 move 3: hint tapped; status "Your move" feedback "Nf3 Book move"
00:40:57   [shot] review/2026-12-play/12-pip-hint.jpg
00:41:00 after a Pip-level move: feedback line "Ke2 Blunder a3 Best" eval ""
00:41:00   [shot] review/2026-12-play/13-pip-feedback-after-weak-move.jpg
00:41:01 undo tapped; moves now 8 ; feedback line: d5 Best move
00:41:01   [shot] review/2026-12-play/14-pip-after-undo.jpg
00:42:37 ## Session 2: Pip as White, Move feedback ON, Evaluation bar ON, hints and undo
00:42:39 feedback checked true eval checked true
00:42:39 play button: Play Pip as White / Evaluation on · Move feedback on
00:42:39   [shot] review/2026-12-play/10-pip-setup-fb-eval.jpg
00:42:40   [shot] review/2026-12-play/11-pip-start.jpg
00:42:44 move 3: hint tapped; status "Your move" feedback "c4 Book move"
00:42:44   [shot] review/2026-12-play/12-pip-hint.jpg
00:42:46 after a Pip-level move: feedback line "g3 Inaccuracy Ng5 Best" eval ""
00:42:46   [shot] review/2026-12-play/13-pip-feedback-after-weak-move.jpg
00:42:47 undo tapped; moves now 8 ; feedback line: e4 Best move
00:42:47   [shot] review/2026-12-play/14-pip-after-undo.jpg
00:44:17 STUCK after f3g5 state player saved plies 10 was 10 toast  status Your move
00:44:24 ## Session 2: Pip as White, Move feedback ON, Evaluation bar ON, hints and undo
00:44:26 feedback checked true eval checked true
00:44:26 play button: Play Pip as White / Evaluation on · Move feedback on
00:44:26   [shot] review/2026-12-play/10-pip-setup-fb-eval.jpg
00:44:26   [shot] review/2026-12-play/11-pip-start.jpg
00:44:31 move 3: hint tapped; status "Your move" feedback "Nc3 Book move"
00:44:31   [shot] review/2026-12-play/12-pip-hint.jpg
00:44:33 after a Pip-level move: feedback line "Na3 Inaccuracy Bg2 Best" eval ""
00:44:33   [shot] review/2026-12-play/13-pip-feedback-after-weak-move.jpg
00:44:34 undo tapped; moves now 8 ; feedback line: Nb5 Good Bg2 Best
00:44:34   [shot] review/2026-12-play/14-pip-after-undo.jpg
00:44:40 mid-game eval bar: "", aria "Evaluation: checking"
00:44:48 game over: {"result":"1-0","reason":"checkmate"} plies 43 hints 1 undos 1
00:44:48 reply times (ms, tap to reply saved): 627,880,881,811,926,617,880,720,813,800,880,667,621,943,830,848,769,829,680,668,963,891,108
00:44:49 card: Good game! You’re really good. | See the board | You won | By checkmate against Pip. | 22 moves · Evaluation bar on · 1 hint · 1 takeback | Accuracy: you 96.2%, Pip 82.0%. | Review | Rematch | Share PGN | New opponent
00:44:49   [shot] review/2026-12-play/15-pip-result.jpg
00:44:55 card after analysis: Good game! You’re really good. | See the board | You won | By checkmate against Pip. | 22 moves · Evaluation bar on · 1 hint · 1 takeback | Accuracy: you 96.2%, Pip 82.0%. | Review | Rematch | Share PGN | New opponent
00:44:55   [shot] review/2026-12-play/16-pip-result-analysed.jpg
00:44:57 report: Game report | Accuracy is how close each side's moves came to the engine's, out of 100. | White above · Black below · Tap to review | Move type	You	Pip | Accuracy	96.2	82.0 | Brilliant	0	0 | Great move	0	0 | Best move	6	0 | Excellent	10	11 | Good	3	1 | Book move	3	2 | Inaccuracy	0	5 | Mistake	0	2 | Missed chance	0	0 | Blunder	0	0 | Close | Start review
00:44:57   [shot] review/2026-12-play/17-pip-report.jpg
00:44:57 graph box {"x":16,"y":259.390625,"width":361,"height":76}
00:44:58 after graph tap: report open? 0 status Move 26 of 43
00:44:58   [shot] review/2026-12-play/18-pip-after-graph-tap.jpg
00:44:58 moves list: 1. c4 c5 2. Nc3 Nc6 3. g3 a5 4. Nb5 b6?! 5. Nh3 e5?! 6. d3 Ra6?! 7. Bg2 f6? 8. e3 Nb8?! 9. d4 g6? 10. dxe5 Bh6?! 11. f4 Bf8 12. O-O d6 13. exd6 Kd7 14. a3 Bh6 15. Qf3 Ke8 16. b3 Ne7 17. g4 Nd5 18. Qe4+ Be6 19. Nf2 Bg5 20. cxd5 c4 21. Qxe6+ Qe7 22. Qxe7#
00:44:58 btn-try visible true btn-here visible true
00:44:58 errors so far 0
00:45:38 ## Session 3: Margit as Black, feedback OFF, eval OFF; kill + relaunch; second tab; Try again; Play here
00:45:40 plate: Margit / Rated 1300 /  / Solid as a wall. Waits for you to overreach. /  / You haven’t played yet | play: Play Margit as Black / Move feedback off
00:45:42   [shot] review/2026-12-play/20-margit-start-black.jpg
00:45:47 after 8 moves: 17 plies; 1. d4 d5 2. Nf3 Nf6 3. c4 e6 4. Nc3 Be7 5. Bg5 O-O 6. e3 h6 7. Bh4 Nbd7 8. Be2 Ne4 9. Bg3
00:45:48 relaunch after kill: state player home open? 0 in 250 ms
00:45:49   [shot] review/2026-12-play/21-margit-relaunch.jpg
00:45:49 resumed same game? true plies 17 vs 17
00:45:51 tab B opened: state player home open? 0 status Your move
00:45:51   [shot] review/2026-12-play/22-margit-tab-b.jpg
00:45:54 after 2 moves in A: A plies 21 | B move-list spans 21 | B status Your move | B readonly toast? 
00:45:54   [shot] review/2026-12-play/23-margit-tab-b-after-a-moves.jpg
00:45:56 moved in B: f7f5 B plies saved 23
00:45:59 A after B moved: state player A list spans 23 saved 23
00:45:59   [shot] review/2026-12-play/24-margit-tab-a-after-b-moved.jpg
00:46:52 game over: {"result":"1-0","reason":"checkmate"} plies 183
00:46:53 card: You pushed. I waited. | See the board | You lost | By checkmate against Margit. | 92 moves · 0 hints · 0 takebacks | Checking the game for key moments… | Review | Rematch | Share PGN | New opponent
00:46:53   [shot] review/2026-12-play/25-margit-result.jpg
00:47:01 card analysed: You pushed. I waited. | See the board | You lost | By checkmate against Margit. | 92 moves · 0 hints · 0 takebacks | Checking the game for key moments… | Review | Rematch | Share PGN | New opponent
00:47:02 report: Game report | Checking move 119 of 183… | White above · Black below · Tap to review | Move type	You	Margit | Accuracy	…	… | Brilliant	0	0 | Great move	0	2 | Best move	17	23 | Excellent	7	7 | Good	15	8 | Book move	6	7 | Inaccuracy	9	4 | Mistake	3	4 | Missed chance	0	2 | Blunder	2	2 | Opening: Nimzo-Indian Defence | Open the course | Close | Start review
00:47:04 start review: status Move 28 of 183 | bubble Mistake. Nxe5 was better. | try visible true try enabled false
00:47:04   [shot] review/2026-12-play/26-margit-start-review.jpg
00:47:04 replies (ms): 780,641,637,639,784,742,757,652,750,717,522,715,656,631,783,716,649,634,717,734,698,793,730,763,635,662,717,700,571,732,700,677,489,683,717,680,522,509,764,669,692,570,632,688,579,749,649,665,686,754,778,624,739,581,492,671,605,508,495,508,494,786,725,747,541,729,747,646,533,747,693,675,508,598,458,735,528,547,551,632,781,557,729,731,525,790,753,656,626,509
00:47:40 ## Session 4: Dr. Ofori as White, feedback ON, eval bar ON; bar sampling; full review; Try again; Play here
00:47:42 play: Play Dr. Ofori as White / Evaluation on · Move feedback on
00:47:45   [shot] review/2026-12-play/30-ofori-bar-score.jpg
00:48:03   [shot] review/2026-12-play/31-ofori-midgame.jpg
00:48:41 bar samples at 0 / 1 / 2.5 s into my turn:
  checking -> White ahead by 0.32 pawns -> White ahead by 0.32 pawns
  checking -> White ahead by 0.42 pawns -> White ahead by 0.42 pawns
  checking -> White ahead by 0.44 pawns -> White ahead by 0.44 pawns
  checking -> White ahead by 0.36 pawns -> White ahead by 0.36 pawns
  checking -> White ahead by 0.39 pawns -> White ahead by 0.39 pawns
  checking -> White ahead by 0.26 pawns -> White ahead by 0.26 pawns
  checking -> White ahead by 0.29 pawns -> White ahead by 0.29 pawns
  checking -> White ahead by 0.22 pawns -> White ahead by 0.22 pawns
  checking -> White ahead by 0.09 pawns -> White ahead by 0.09 pawns
  checking -> Black ahead by 1.59 pawns -> Black ahead by 1.59 pawns
  checking -> Black ahead by 1.83 pawns -> Black ahead by 1.83 pawns
  checking -> Black ahead by 1.71 pawns -> Black ahead by 1.71 pawns
  checking -> Black ahead by 1.15 pawns -> Black ahead by 1.15 pawns
  checking -> Black ahead by 1.40 pawns -> Black ahead by 1.40 pawns
00:48:41 game over: {"result":"0-1","reason":"checkmate"} plies 94 | replies ms 531,556,429,493,409,491,413,501,429,433,402,492,511,508,443,554,563,380,517,393,436,516,458,400,420,489,495,443,429,517,362,552,527,521,510,519,497,499,434,540,380,538,507,540,371,555,514
00:48:42 card: The endgame rarely forgives. | See the board | You lost | By checkmate against Dr. Ofori. | 47 moves · Evaluation bar on · 0 hints · 0 takebacks | Accuracy: you 91.6%, Dr. Ofori 95.8%. | Review | Rematch | Share PGN | New opponent
00:48:42   [shot] review/2026-12-play/32-ofori-result.jpg
00:48:42 review complete after 150 ms from tapping Review ( 94 plies). status: Accuracy is how close each side's moves came to the engine's, out of 100.
00:48:42 report: Game report | Accuracy is how close each side's moves came to the engine's, out of 100. | White above · Black below · Tap to review | Move type	You	Dr. Ofori | Accuracy	91.6	95.8 | Brilliant	0	0 | Great move	2	4 | Best move	17	21 | Excellent	10	12 | Good	10	4 | Book move	4	3 | Inaccuracy	2	3 | Mistake	2	0 | Missed chance	0	0 | Blunder	0	0 | Opening: Caro-Kann Defence | Open the course (it teaches Black’s side) | Close | Start review
00:48:42   [shot] review/2026-12-play/33-ofori-report.jpg
00:48:44 start review at: Move 17 of 94 | bubble: Mistake. Nxc3 was better. | try enabled true
00:48:44   [shot] review/2026-12-play/34-ofori-key-moment.jpg
00:48:46 Try again: status Move 16 of 94 | feedback  | bubble Find a better move than Nd4.
00:48:46   [shot] review/2026-12-play/35-ofori-try-again.jpg
00:48:46 Try again buttons: next? false undo? true
00:49:08 ## Session 4b: relaunch after the Ofori game; review re-run time; Try again wrong + right; Play here
00:49:09 relaunch with a finished game: Home open ( 347 ms ). Home: NeutroChess | Records | Settings | Play Dr. Ofori | White · Feedback on | In progress | You v Dr. Ofori | Last gameYou lost · 47 moves | UP NEXT | Challenge Pip | Story · Rung 1 | Daily puzzle | Learn Italian Game | Giuoco Piano: c3 and d4 | PROGRESS
00:49:09   [shot] review/2026-12-play/36-home-after-finished-game.jpg
00:49:10 tapped the featured card: state player home open? 0 sheet-over? 0 confirm sheet? 0
00:49:10   [shot] review/2026-12-play/37-after-featured-tap.jpg
00:49:30 ## Session 4c: finished Ofori game reopened after relaunch; review re-run; Try again wrong then right; Play here
00:49:32 opened last game: state over sheet-over 0 card: 
00:49:32 accuracy on the card after relaunch took 6 ms for 94 plies (unthrottled WebKit, 4 cores)
00:50:08 ## Session 4c: finished Ofori game reopened after relaunch; review re-run; Try again wrong then right; Play here
00:50:10 opened last game: state over sheet-over 0 card: 
00:50:10   [shot] review/2026-12-play/37b-last-game-opened.jpg
00:50:10 show-result visible true label Result
00:50:17 accuracy on the card after relaunch took 6353 ms for 94 plies (unthrottled WebKit, 4 cores)
00:50:19 start review: Mistake. Nxc3 was better. | try enabled true
00:50:19 Try again enabled after 3 ms more
00:50:20 Try again at ply 16: bubble "Find a better move than Nd4.", played f3d4; status "Move 16 of 94"
00:50:23 same move again -> bubble "Find a better move than Nd4." toast "" feedback ""
00:50:23   [shot] review/2026-12-play/38-try-again-same-move.jpg
00:50:23 engine best for me: b1c3
00:50:26 best move -> bubble "Nxc3: that's it." feedback "" status "Move 16 of 94" next visible false
00:50:26   [shot] review/2026-12-play/39-try-again-solved.jpg
00:50:26 Play here enabled false label Play here: a new game from this position
00:50:47 ## Session 5: Neutro as Black (strong), no help; reply times; resign; Play here from an earlier move; Records
00:50:48 Neutro plate: Neutro / Rated 2700 / Deep openings, then full-strength Stockfish. / You haven’t played yet
00:50:49 play: Play Neutro as Black / Move feedback off
00:50:49 confirm sheet? 
00:50:49 Neutro first move (book) landed after 405 ms
00:51:04 Neutro replies (ms) over 16 moves: 340,347,303,345,398,427,461,1304,1352,1278,1310,1469,1368,1373,1438,1517
00:51:04   [shot] review/2026-12-play/42-neutro-midgame.jpg
00:51:05 resign sheet: Resign this game? / It will count as a loss. / Keep playing / Resign
00:51:06 card: Calculation complete. | See the board | You lost | By resignation against Neutro. | 17 moves · 0 hints · 0 takebacks | Checking the game for key moments… | Review | Rematch | Share PGN | New opponent
00:51:06   [shot] review/2026-12-play/43-neutro-resigned.jpg
00:51:06 after New opponent: home open 1 tab Computer
00:51:37 Records: Against the computer | 2 games, 1 win. | Opponent	W	D	L | Pip | Rated 200 · beaten | 1	0	0 | Rosa | Rated 400 | 0	0	0 | Marco | Rated 600 | 0	0	0 | Priya | Rated 800 | 0	0	0 | Tomasz | Rated 1100 | 0	0	0 | Femi | Rated 1200 | 0	0	0 | Margit | Rated 1300 | 0	0	0 | Joon | Rated 1400 | 0	0	0 | Aiko | Rated 1500 | 0	0	0 | Dr. Ofori | Rated 2000 | 0	0	0 | Neutro | Rated 2700 | 0	0	1 | Story | Not started yet. Open Story on Home to begin. | Opponent	W	D	L | Ines | Rung 10 of 13 · 1750 | 0	0	0 | Emil |
00:51:37   [shot] review/2026-12-play/44-records.jpg
00:51:51 ## Session 6: two players, Alice v Bob, passed back and forth; hint, undo, mate, rematch
00:51:53 play: Play Alice v Bob / Alice moves first as White
00:51:53   [shot] review/2026-12-play/50-duo-setup.jpg
00:51:54   [shot] review/2026-12-play/51-duo-start.jpg
00:51:59 hint for Black | status Your move
00:51:59   [shot] review/2026-12-play/52-duo-hint.jpg
00:52:02 undo: plies 5 status Your move facing b
00:52:04   [shot] review/2026-12-play/53-duo-mid-turn.jpg
00:53:31 duo over: {"result":"1-0","reason":"checkmate"} plies 117 hintsBy [0,1] undosBy [0,1]
00:53:32 card: See the board | Alice won | By checkmate. | 59 moves · hints: Alice 0, Bob 1 · takebacks: Alice 0, Bob 1 | Checking the game for key moments… | Review | Rematch | Share PGN | New game
00:53:32   [shot] review/2026-12-play/54-duo-result.jpg
00:53:38 rematch: status Your move | names bottom/top Bob / Alice
00:53:38   [shot] review/2026-12-play/55-duo-rematch.jpg
00:53:39 duo h2h: Alice 1 · Bob 0 · 0 draws
00:53:57 ## Session 7: Story from the start to the second room (Pip, Rosa, Marco, Priya), feedback switched ON in Computer first
00:53:59   [shot] review/2026-12-play/60-story-prologue.jpg
00:54:01   cards: The Ladder: Every chess club has a ladder. This one hangs by the door: thirteen brass plates, one abov // The bottom rung: Beat the player one rung above you, and you take their place. Lose, and you simply try aga // No takebacks. No hints.: No takebacks, no hints and no move feedback. You can still plan on the board, look back th // The front room: Where everyone starts: by the door, near the coffee. // Pip: “Hi! Are you new too? I learned how the horse moves yesterday!” // Pip: Brand new to chess. Leaves pieces hanging.
00:54:01   button: Play as White
00:54:01   [shot] review/2026-12-play/61-story-challenge-pip.jpg
00:54:01 pip: colour w, feedback false, hint hidden true, undo hidden true, eval hidden true
00:54:02   [shot] review/2026-12-play/62-story-game-pip.jpg
00:54:27   pip game: {"result":"1-0","reason":"checkmate"} in 41 plies; won=true; feedback line ""
00:54:29   card: Good game! You’re really good. | See the board | You won | By checkmate against Pip. | 21 moves · Rung 1 of 13 · club rules | Checking the game for key moments… | Review | Continue | Share PGN | The ladder
00:54:29   [shot] review/2026-12-play/63-story-win-pip.jpg
00:54:30   cards: Pip: “Rosa’s next. She loves swapping pieces! Tell her I said hi.” // Rosa: “Pip says you’re good. Let’s swap some pieces and find out!” // Rosa: Plays for fun. Trades whenever possible.
00:54:30   button: Play as Black
00:54:30 rosa: colour b, feedback false, hint hidden true, undo hidden true, eval hidden true
00:54:53   rosa game: {"result":"0-1","reason":"checkmate"} in 38 plies; won=true; feedback line ""
00:54:55   card: You got me. Nice! | See the board | You won | By checkmate against Rosa. | 19 moves · Rung 2 of 13 · club rules | Checking the game for key moments… | Review | Continue | Share PGN | The ladder
00:54:56   cards: Rosa: “Marco’s next. He only goes forwards. Good luck!” // Marco: “A ladder game? Great. I don’t do slow. Charge!” // Marco: Attacks early. Forgets to defend.
00:54:56   button: Play as White
00:54:56 marco: colour w, feedback false, hint hidden true, undo hidden true, eval hidden true
00:55:13   marco game: {"result":"1-0","reason":"checkmate"} in 29 plies; won=true; feedback line ""
00:55:15   card: Too much attacking, not enough defending… | See the board | You won | By checkmate against Marco. | 15 moves · Rung 3 of 13 · club rules | Checking the game for key moments… | Review | Continue | Share PGN | The ladder
00:55:16   cards: Marco: “Fine. Priya’s next. She won’t let you off so easily.” // Priya: “I watched your last game. You left a piece loose. Watch your pieces.” // Priya: Club newcomer. Punishes loose pieces.
00:55:16   button: Play as Black
00:55:16 priya: colour b, feedback false, hint hidden true, undo hidden true, eval hidden true
00:55:39   priya game: {"result":"0-1","reason":"checkmate"} in 40 plies; won=true; feedback line ""
00:55:40   card: Well played. I missed that. | See the board | You won | By checkmate against Priya. | 20 moves · Rung 4 of 13 · club rules | Checking the game for key moments… | Review | Continue | Share PGN | The ladder
00:55:40   [shot] review/2026-12-play/64-story-room-two.jpg
00:55:42   cards: Priya: “The long tables are through there. Tomasz is expecting you.” // The long tables: Where the regulars play. Nobody hurries here. // Tomasz: “Welcome to the long tables. No rush here. Let’s build.” // Tomasz: Patient and positional. Likes long games.
00:55:42   button: Play as White
00:55:42   [shot] review/2026-12-play/65-story-room-two-challenge.jpg
00:55:43 after skip: scene open 0 state over
00:55:44 Story tab: Story | 4 of 13 rungs climbed. | Club rules: no takebacks, no hints, no move feedback. | II. THE LONG TABLES | Rung 7: | 7 | Margit | Rated 1300 | , not reached yet. | Rung 6: | 6 | Femi | Rated 1200 | , not reached yet. | 5 | Tomasz | Rated 1100 | Next | The Ladder | All thirteen rungs. Replay anyo
00:55:44   [shot] review/2026-12-play/66-story-tab-room-two.jpg
00:56:08 ## Session 8: puzzles: daily, a run of 8 with wrong answers, the three hint stages, Solution, Retry, Next
00:56:10   [shot] review/2026-12-play/70-puzzle-daily.jpg
00:56:10 puzzle 0 [solve] id pJXRV rating 1863 themes crushing,endgame,fork; goal "Your move"
00:56:14   done=true delta=325 help=0 failed=false; feedback "fxe4 Best move Solved"; buttons: retry true next true
00:56:15 puzzle 1 [wrong] id 05jmH rating 1421 themes attraction,crushing,endgame,fork; goal "Your move"
00:56:16   wrong try d8d6: verdict "R8d6 Blunder Find the win" toast ""
00:56:16   [shot] review/2026-12-play/71-puzzle-wrong.jpg
00:56:20   done=true delta=-149 help=0 failed=true; feedback "Nxh5 Best move Solved"; buttons: retry true next true
00:56:21 puzzle 2 [hints] id yHVXN rating 1241 themes endgame,exposedKing,mate,mateIn3; goal "Your move"
00:56:22   hint 1: "White to play Mate in 3" status "Your move"
00:56:23   hint 2: "White to play Mate in 3" status "Your move"
00:56:24   hint 3: "White to play Mate in 3" status "Your move"
00:56:24   [shot] review/2026-12-play/72-puzzle-hint-3.jpg
00:56:27   done=true delta=-124 help=3 failed=false; feedback "Rh5# Best move Solved"; buttons: retry true next true
00:56:28 puzzle 3 [solve] id Ps4Pr rating 1149 themes endgame,mate,mateIn1; goal "Your move"
00:56:29   done=true delta=53 help=0 failed=false; feedback "Qf1# Best move Solved"; buttons: retry true next true
00:56:29   [shot] review/2026-12-play/73-puzzle-solved.jpg
00:56:30 puzzle 4 [solution] id y9lJS rating 1200 themes advantage,endgame,fork; goal "Your move"
00:56:33   solution shown: White to play Solution
00:56:33   done=true delta=-80 help=0 failed=true; feedback "White to play Solution"; buttons: retry true next true
00:56:34   retry: status Your move
00:56:35 puzzle 4r [solve] id y9lJS rating 1200 themes advantage,endgame,fork; goal "Your move"
00:56:37   done=true delta=null help=0 failed=false; feedback "Qxc8 Best move Solved"; buttons: retry true next true
00:56:38 puzzle 5 [solve] id evpuS rating 1089 themes attraction,mate,mateIn3,middlegame,sacrifice; goal "Your move"
00:56:41   done=true delta=35 help=0 failed=false; feedback "Rxd1# Best move Solved"; buttons: retry true next true
00:56:42 puzzle 6 [wrong] id xiWhT rating 1170 themes advancedPawn,crushing,endgame; goal "Your move"
00:56:43   wrong try e4e3: verdict "e3+ Best move Find the win" toast ""
00:56:44   done=true delta=35 help=0 failed=false; feedback "e2 Best move Solved"; buttons: retry true next true
00:56:45 puzzle 7 [solve] id 34mpD rating 1252 themes endgame,mate,mateIn2,sacrifice; goal "Your move"
00:56:47   done=true delta=37 help=0 failed=false; feedback "Rxh3# Best move Solved"; buttons: retry true next true
00:56:48 puzzle 8 [solve] id q7vNl rating 1192 themes endgame,exposedKing,mate,mateIn3; goal "Your move"
00:56:50   done=true delta=24 help=0 failed=false; feedback "Qc7# Best move Solved"; buttons: retry true next true
00:56:53 Home with a puzzle in progress: In progress | Resume puzzle | Black to play
00:56:53 Puzzles tab: Puzzles | 1,356? | Your puzzle rating | 4 | Streak | 4 | Best | 6 | Solved | Puzzle of the day | Done today | NEXT PUZZLE | Theme | Difficulty | Easier | Normal | Harder | How your rating changes | play: Continue the puzzle / Rated 1324 · Black to play
00:56:53   [shot] review/2026-12-play/74-puzzles-tab-after-run.jpg
00:56:54 resumed same puzzle? true
00:57:19 ## Session 9: Courses: learn Italian line 1 (one deliberate off-book move), then drill it with two misses
00:57:54 ## Session 9: Courses: learn Italian line 1 (one deliberate off-book move), then drill it with two misses
00:57:56 launch with a puzzle in progress: home open? 0 puzzle on screen? true
00:57:58 Courses tab: Courses | 7 courses. Learn a line, then drill it. | MIDDLEGAME | Middlegame Plans | White · Piece activity and pawn breaks | 3 lines · not started | OPENINGS | Italian Game | White · 1.e4 e5 2.Nf3 Nc6 3.Bc4 | 6 lines · not started | London System | White · 1.d4 d5 2.Bf4 | 6 lines · not started | Sco
00:57:58   [shot] review/2026-12-play/80-courses-tab.jpg
00:57:59 learn started: italian giuoco learn uci 22 plies; note: e4 Take the centre, and open lines for your queen and bishop.
00:57:59   [shot] review/2026-12-play/81-course-learn.jpg
00:58:02   learn: played b1a3 instead of f1c4: note "Not Na3. In this line, play Bc4." feedback "Na3 Not the line Move 3 of 11"
00:58:02   [shot] review/2026-12-play/82-course-learn-off-book.jpg
00:58:11 learn done: {"done":true} note: Remember c3, then d4 for a big centre. Meet …Bb4+ with Bd2 and take back with the knight. After …d5, Qb3 puts pressure on d5 and b7. | buttons next true here true
00:58:11   [shot] review/2026-12-play/83-course-learn-done.jpg
00:58:12 after Next: drill giuoco status Your move
00:58:16   drill miss 1 (b1a3 for c2c3): note "Not Na3. Try again." feedback "Na3 Not the line Move 4 of 11"
00:58:16   [shot] review/2026-12-play/84-course-drill-miss-1.jpg
00:58:18   drill miss 2 (e1f1 for c2c3): note "Not Kf1. Try again." feedback "Kf1 Not the line Move 4 of 11"
00:58:18   [shot] review/2026-12-play/84-course-drill-miss-2.jpg
00:58:27 drill done: note Remember c3, then d4 for a big centre. Meet …Bb4+ with Bd2 and take back with the knight. After …d5, Qb3 puts pressure on d5 and b7.
00:58:27   [shot] review/2026-12-play/85-course-drill-done.jpg
00:58:27 progress: {"lines":{"italian/giuoco":{"learnt":1797123491420,"box":0,"due":1797123496047,"done":0,"drills":1,"misses":1,"at":1797123496047}}}
00:58:29 Courses tab after: Courses | 1 line due across all courses. | MIDDLEGAME | Middlegame Plans | White · Piece activity and pawn breaks | 3 lines · not started | OPENINGS | Italian Game | White · 1.e4 e5 2.Nf3 Nc6 3.Bc4 | 0 of 6 lines learnt | 1 due | London System | White · 1.d4 d5 2.Bf4 | 6 lines · not started | Scotch | play Drill 1 Italian Game line / Due for a drill · most overdue first
00:58:48 CONSOLE Not allowed to use restricted network port 4190: http://localhost:4190/neutrochess/?debugsafe=59,34
01:00:45 ## Session 10a: one client, update arrives mid-game; then accepted from Options
01:00:59 update staged mid-game: A still the same document? true | version b0aabf5482 | update dot shown true | plan pressed true
01:01:00 Options update row: Update ready — restart now
01:01:00   [shot] review/2026-12-play/90-update-ready-in-options.jpg
01:01:01 accepted: reloaded in 1692 ms; version feedc0de01 | state player | plies 2 | plan pressed false | marks 0
01:01:01   [shot] review/2026-12-play/91-after-accepting-update.jpg
01:01:01 ## Session 10b: N2: an idle Home tab lets a waiting update reload a live Story game in another tab
01:01:12   [shot] review/2026-12-play/92-n2-before.jpg
01:01:20 N2 before {"ver":"b0aabf5482","plan":"true"} | after {"alive":false,"ver":"feedc0de02","plan":"false","plies":2}
01:01:20   [shot] review/2026-12-play/93-n2-after.jpg
01:01:38 ## Session 10c: offline: install online, then the server is killed (WebKit cannot reload under setOffline), relaunch and play
01:01:45 caches ["neutrochess-b0aabf5482"]
01:01:45 relaunch with the server down: Home in 256 ms
01:01:47 offline: computer replied? true
01:01:49 offline hint arrow drawn? true
01:01:53 offline puzzle loaded? true 5yQAU
01:01:55 offline puzzle verdict: Qxf7# Best move Solved
01:01:55   [shot] review/2026-12-play/94-offline-puzzle-verdict.jpg
01:01:58 offline course loaded? true
01:02:24 ## Session 11: Settings; large text; VoiceOver names; reduced motion; Play here; background during the reply
01:02:25 Settings aria:
- dialog "Settings":
  - banner:
    - button "Back to home": Home
    - heading "Settings" [level=2]
  - text: Sound
  - switch "Sound" [checked]
  - text: Show legal moves
  - switch "Show legal moves" [checked]
  - text: Board
  - radiogroup "Board":
    - radio "Sage" [checked]
    - radio "Walnut"
    - radio "Slate"
  - button "About & licences"
01:02:25 switches: 2
01:02:25   [shot] review/2026-12-play/95-settings.jpg
01:02:26   [shot] review/2026-12-play/96-game-start.jpg
01:02:26 Game aria (start):
- main "Game":
  - region "Opponent": Pip Rated 200
  - navigation "Moves":
    - list:
      - listitem: No moves yet
    - button "Previous move" [disabled]:
      - img
    - button "Next move" [disabled]:
      - img
  - group "Chess board":
    - button "e4"
    - button "e2, white pawn"
    - button "g1, white knight"
  - paragraph: Tap a piece, then tap a square to move it. Pieces can also be dragged.
  - region "You":
    - text: You
    - status: Your move
  - button "Options"
  - button "Resign"
  - button "Plan"
  - button "Hint"
  - button "Undo" [disabled]
01:02:29 backgrounded during the reply: plies while hidden 2 -> after return 2 state player
01:03:06 stepped back: status Move 8 of 12 | Play here enabled true
01:03:07 Play here: open sheets []
01:03:07 Play here game: plies 8 from {"by":"review","ply":8} state player status Your move
01:03:07   [shot] review/2026-12-play/97-play-here-game.jpg
01:03:08   [shot] review/2026-12-play/98-large-home.jpg
01:03:09   [shot] review/2026-12-play/99-large-game-over-board.jpg
01:03:10   [shot] review/2026-12-play/100-large-result.jpg
01:03:17   [shot] review/2026-12-play/101-large-report.jpg
01:03:17 large report: start button bottom 802 of 852
01:03:18   [shot] review/2026-12-play/102-large-review.jpg
01:03:19   [shot] review/2026-12-play/103-reduced-motion-handover.jpg
01:03:20 reduced motion: board turned to Black
01:03:54 ## Session 12: timings, WebKit pinned to 2 cores (taskset), sound on, no service worker interference
01:03:58 cold launch to Home (navigation start to #home.open): n=3 median 315 p95 338 max 338
01:03:58 first tap after launch (Computer tab, tap to visible): n=3 median 160 p95 1884 max 1884
01:04:38 Margit replies (tap to reply saved, includes the app's pacing): n=51 median 666 p95 783 max 847 | opening-book replies 500,492,718,662
01:04:48 Margit: game over {"result":"1-0","reason":"checkmate"} after 109 plies; result card to accuracy shown: 9747 ms
01:04:48 hint (tap to arrow drawn): n=3 median 618 p95 669 max 669
01:05:02 Neutro replies (tap to reply saved, includes the app's pacing): n=10 median 1217 p95 1376 max 1376 | opening-book replies 426,380,365,382
01:05:02 Neutro: stopped after 28 plies
01:05:44 Pip replies (tap to reply saved, includes the app's pacing): n=48 median 731 p95 957 max 996 | opening-book replies 789,848,830,580
01:05:55 Pip: game over {"result":"1-0","reason":"checkmate"} after 103 plies; result card to accuracy shown: 11266 ms
01:07:34 ## Session 13: Home with a finished game (VoiceOver names); solo Rematch colour with Random; Import a position; Records after Story
01:07:36 Home aria with a finished game:
- tabpanel "Home":
  - banner:
    - heading "NeutroChess" [level=1]
    - button "Records"
    - button "Settings"
  - button "Play Dr. Ofori as White. Evaluation on · Move feedback on.": Computer Play Dr. Ofori White · Feedback on
  - region "In progress":
    - heading "In progress" [level=2]
    - button "Back to your last game, against Dr. Ofori. You lost.": You v Dr. Ofori Last game · You lost · 47 moves
  - region "Up next":
    - heading "Up next" [level=2]
    - button "Play Pip as White. Story · Rung 1 of 13.": Challenge Pip Story · Rung 1
    - button "Puzzle of the day. Puzzles · Find the win · Black to play.": Daily puzzle Find the win
    - 'button "Learn · Giuoco Piano: c3 and d4. Courses · Italian Game · line 1 of 6."': "Learn Italian Game Giuoco Piano: c3 and d4"
01:07:44 Random then Rematch x4: my colours w b b w w
01:07:47 import note: White to move, move 1. | play: Play Pip with a random colour
01:07:47   [shot] review/2026-12-play/104-import-fen.jpg
01:07:47 import: open sheets []
01:07:47 imported game: fen 8/8/8/4k3/8/8/4P3/4K3 w - - 0 1 state player
01:07:50 Records after 4 Story wins: Against the computer | 4 games, 4 wins. | Opponent	W	D	L | Pip | Rated 200 · beaten | 1	0	0 | Rosa | Rated 400 · beaten | 1	0	0 | Marco | Rated 600 · beaten | 1	0	0 | Priya | Rated 800 · beaten | 1	0	0 | Tomasz | Rated 1100 | 0	0	0 | Femi | Rated 1200 | 0	0	0  ... Story | 4 rungs of 13 climbed. Next: Tomasz. | Opponent	W	D	L | Ines | Rung 10 of 13 · 1750 | 0	0	0 | Emil | Rung 12 of 13 · 2250 | 0	0	0 | Puzzles | 1,200? | Puzzle rating | 0 | Streak | 0 | Best | 0 | So
01:07:50   [shot] review/2026-12-play/105-records-after-story.jpg
01:08:09 ## Session 14: kill during the computer's reply (Joon), relaunch
01:08:12 killed with 5 plies saved (my move in, reply pending)
01:08:13 relaunch: Joon replied after 875 ms; state player
01:14:59 ## Session 15: screenshot of the report opening label. SEEDED: the first 14 plies of the Margit game (session 3), resigned
01:15:05 report course link: Opening: Nimzo-Indian Defence / Open the course
01:15:05   [shot] review/2026-12-play/46-report-opening-label.jpg
```
