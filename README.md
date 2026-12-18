# NeutroChess

A chess game for iPhone that you install from Safari. Play eleven computer opponents, from a beginner who still hangs pieces to Stockfish at full strength, climb the club ladder to a boss battle against it, play a friend on the same phone, solve puzzles, or learn seven openings and practise middlegame strategy, on a flat board with vector pieces. Everything runs on the phone and works offline after the first launch.

<p>
<img src="docs/home.jpg" width="180" alt="Home with four saved positions, a daily puzzle, New game, progress and the five ways to play">
<img src="docs/computer.jpg" width="180" alt="Computer set-up with Takebacks switched off for a game against Aiko">
<img src="docs/game.jpg" width="180" alt="Game with a knight selected">
<img src="docs/middlegame.jpg" width="180" alt="Middlegame Principles asks Black to choose a plan against an attack on h7">
<img src="docs/promotion.jpg" width="180" alt="Promotion choices on the h-file">
<img src="docs/review.jpg" width="180" alt="Reviewing an earlier move">
<img src="docs/result.jpg" width="180" alt="Result card after checkmate">
</p>

See the [five mode colours](review/mode-colours/) and [six tabs before and after Open tables](review/table-modes/) or compare the [iPhone layouts before and after polish](review/polish/), including large text.

See [how the app works now](DECISIONS.md), the [original decision log](DECISIONS-HISTORY.md), [open verification checks](VERIFICATION.md), [past verification runs](VERIFICATION-HISTORY.md) and [how changes are made and documented](AGENTS.md).

## How to play

- **Home** is where everything starts. A bar along the bottom has six places: **Home** and the five ways to play, **Computer**, **2 players** (Two players) and **Story** (games), then **Puzzles** and **Courses** (practice). Each icon matches its Home table and set-up. Computer is coral, Two players violet, Story emerald, Puzzles gold and Courses sky blue. Home keeps its brass highlight. An outline marks the selected icon. Each set-up opens with the picture from its Home table. The matching button above the bar says what it starts ("Play Marco as White", with "Evaluation and feedback off" under it). Home's **New game** row says the same aids in the same words ("White · Evaluation on · Feedback off", and "Takebacks off" when they are).
  - **Home itself** has a trophy for Records and a Settings button at the top right. Tap a table to play. The first one continues your computer or two-player game. Before the first move it says **Play** and shows the seat and turn. Without a game in progress, tap the portrait to start with your last computer set-up, including the colour and feedback shown. During a game, **New game** sits below the tables and asks before replacing an unfinished game with moves.
  - Other tables take you straight back to Story, a puzzle or a course. VoiceOver calls the saved activities **In progress**, **Last game** for a lone finished game, or **Recent activity** for other groups with a result. **Up next** offers the next Story rung, daily or next puzzle and course step when available. Tap the puzzle again if it couldn’t load. **Progress** shows reviews due across courses, your puzzle rating, ladder rungs, opponents beaten and how many opening lines, middlegame lessons and challenges you’ve completed. With large text the tables stack in one column.
  - **Computer** has all eleven opponents in a line-up; tap one to see their nameplate (rating, style and your record; a tick on a portrait means you've beaten them, and the key under the line-up says so), then choose your colour, Move feedback, Evaluation bar and **Takebacks**. Takebacks start on. Switch them off to play without Undo. The app remembers the choice for new computer games, including rematches. Changing it leaves a game in progress alone.
  - The app opens on Home unless it's going straight back into something; in a game, **Options → Home** brings it back, and a finished game's **New opponent** opens Computer (a two-player game's **New game** opens Two players). DECISIONS.md §37 has the design and why (§23 and §34 the layouts before it).
- **Rematch against the computer:** If you chose Random, the first game draws a colour and each rematch switches sides. The button tells you which colour you’ll play. Starting a new game with Random draws again. If you chose White or Black, Rematch keeps that colour.
- **At the board** the navy surround continues into Options, results and review. A small label carries the mode colour on taller screens. Puzzles use the name itself. The king beside your name shows your colour. A brass edge marks the player to move and disappears when looking back through the moves.
- **Moving:** Tap a piece and its destination, or drag the piece. Dark dots with a pale rim show legal destinations and rings show captures. Coordinates switch to dark ink on amber squares. Turn these off in Options or Settings. An outline shows where a dragged piece will land.
- **Castling:** move the king two squares, or tap or drag it onto the rook.
- **Promotion:** when a pawn reaches the last rank, choose a queen, knight, rook or bishop. The move list and game actions wait while you choose. Tap **Cancel** or the shaded board, or press Escape, to return to the pawn. Tab and Shift-Tab cycle through the choices and Cancel.
- **Plan:** tap **Plan** (**Draw** during a middlegame exercise) to draw on the board while you think. Drag from one square to another for an arrow (a knight's arrow bends like its move), and tap a square to mark it; do either again to remove it. To remove lines, tap **Erase** (it takes Undo's place while you plan), then tap a line or swipe across several; tapping a marked square unmarks it. When nothing is left, it goes back to drawing. Pieces don't move while Plan is on: tap it again to play. The plan stays until the position changes. With VoiceOver or a keyboard, choose the start square, then the target; choose the same square twice to mark it. While erasing, choosing a square erases its mark and the arrows that start or end there.
- **Hint:** an arrow shows the engine's best move for you. Hints are unlimited and counted on the result card and in the PGN.
- **Undo** (with Takebacks on) takes back your last move and the computer's reply. It works while the computer is thinking, and after the game ends (the result is then removed from your record). Undos are also unlimited and counted.
- **Resign:** asks for confirmation first, and counts as a loss.
- **Move list:** tap any move to see that position. Use ‹ › to step through the game, and **Back to game** to return. You can do this mid-game or after it ends.
- **Play here:** once a game is over, **Play here** takes Resign's place. It starts a new game from the position on the board: the end, or wherever you've stepped back to in the move list (for example the move before your mistake). Same opponent and colour, or the same two players; a Story game's position becomes a casual game against the same opponent, and the ladder isn't touched. The moves that led there stay in the move list, castling and en passant carry over, Undo stops at the start, and **Rematch** starts from there again. Games from a set position aren't recorded; the game you started from keeps its result.
- **Import a position:** in **Computer** or **Two players**, **Import a position** takes a pasted FEN, or one game in PGN from another app or site. It's checked as you type: you see the position, or what's wrong ("Move 12 for Black, Nxe4, isn't a legal move there."). The button starts it with that module's choices; a game in progress is replaced only if you say so. A PGN's moves come with it; in a two-player game it says which of you moves first. DECISIONS.md §26 (named so by §38).
- **Move feedback (optional):** switch on **Move feedback** in **Computer** before starting a game, and each of your moves is rated as you play. The glyph appears in the move list, and a line above the opponent shows your move's category, with its icon and colour, and the best move: for example Qh4 with the `??` icon and "Blunder" in red, and Nc6 with the star and "Best". Tap the move to see the best move drawn on the board. Until the verdict arrives the line names the move being checked ("2. Nf3 · Checking…"), even after the opponent has replied. If you move again first, the line follows your newer move, and the earlier verdict still marks its own move in the move list. The opponent's moves are rated after the game, so the feedback never gives away the reply. If you try a move that would leave your king in check, a short line at the top says so ("Your king would still be in check."), as it does in puzzles and Try again; with move feedback off, a refused move is silent. DECISIONS.md §20 and §29.
- **After the game:** the computer checks every move. The result card shows the percentage of positions scored. You can start reviewing right away. Each move gets a category: Brilliant `!!`, Great move `!`, Best move, Excellent, Good, Book move, Inaccuracy `?!`, Mistake `?`, Missed chance `×` or Blunder `??`. The move list shows the glyphs. The result card gives both players' accuracy (out of 100), and **Review** opens the game report: accuracy and a count of each category, with its icon, for both sides. **Start review** jumps to your first key moment. In review, the opponent's bubble names the category, the engine's move is drawn as a green arrow when it was better, and ⚡ jumps to the next key moment. VoiceOver reads each move with its category, for example "Move 38, white: king to f2, mistake, allows mate in 2. Better was rook to e1." Options → **Game report** reopens the report. **See the board** on the result card puts it aside to show the whole final position; **Result**, under the board, brings it back. While the app checks whether you can retry a move, **Try again** says **Checking…**. Your first confirmed mistake can be ready before accuracy appears. At a confirmed mistake, **Try again** (in Hint's place after the game) takes you back to the position before it to find a better move: the engine's move, or one as good, is accepted. It's practice only: nothing is saved, and the puzzle rating isn't touched. A line above the bubble keeps the practice board apart from the game: "Practice · Black to move", then "Practice · 3…g6". When the rules can show it, a right move says what it stops ("That's it. It blocks the queen's path to f7.", with the blocked path drawn in red). **Show mate** (or **Show reply**) goes back to the position the game reached and plays the engine's recorded answer, and **Back to 3…Nf6** returns to the move you played. The rules are in DECISIONS.md §19 and under [Review, feedback and trying again](DECISIONS.md#review-feedback-and-trying-again).
- **Recent games:** every finished game (against the computer, Story, two players, and Play here games) is kept in **Records → Recent games**, newest first, up to the last 50. Tap one to open it on its result card, with its review, report, Try again and Play here, as when it ended. Once a game has been checked, the check is kept with it, so a game you reopen (or your last game after a relaunch) doesn't wait to be checked again. A reopened game is history: there's no Undo, nothing about it is saved, and Rematch or Play here from it asks first if it would replace a game in progress. Undo after a game takes it out of the list until it ends again. DECISIONS.md has the details under [Recent games](DECISIONS.md#history).
- **Options:**
  - **Home** (to start something new, or go to a puzzle) and **Records**;
  - flip the board and hear which colour is at the bottom with VoiceOver;
  - share the game as PGN (after the first move; Share and Game report say when they become available), with the standard seven tags and a standard Termination. How the game ended, in words, is a comment just before the result (DECISIONS.md §30);
  - sound;
  - legal-move hints;
  - choose the square colours from **Sage**, **Walnut** and **Slate**;
  - about and licences.

  The settings (sound, legal moves, view and board) are also on Home → **Settings**, so you can set them before your first game.
- **Two players (pass and play):** on Home, choose **2 players**. The two name fields sit together and stack with large text. Type your names if you like (they default to White and Black), choose which colour Player 1 plays, and tap **Play** (it names you both, "Play Alice v Bob", and who moves first, "Bob moves first as White"). Pass the phone after each move.
  - **The board turns to whoever is to move** when each move lands with a half turn. A tap while it turns finishes it at once. With reduced motion it simply changes sides with a short fade. Switch **Turn the board** off (on Home, or in Options) to keep White at the bottom; Flip still works.
  - **Whose move it is** is always shown: the player to move is the bottom panel ("Your move"), or, on a fixed board, their panel is marked in amber and the status names them. VoiceOver says each move with the names ("Alice played knight to f3. Bob to move.").
  - **Undo** takes back the last move, whoever made it, and the board turns back to that player. **Hints** work for both players. Both are counted per player on the result card and in the PGN.
  - **Resign** opens **End the game?**: either player can resign, or you can agree a draw.
  - **After the game:** both players' moves are rated and each player's accuracy is shown by name (move feedback during play is off in two-player games, because rating one player's move would hint to the other). **Rematch** swaps colours. Home shows your head-to-head for the names entered, for example "Alice 3 · Bob 2 · 1 draw", and **Records** lists every pair's. Two-player games never count in the records against the computer.
  - The computer never moves in a two-player game. DECISIONS.md §21 has the rules and why.
- **Puzzles:** choose **Puzzles** in the bar and tap **Start a puzzle**, or tap **Puzzle of the day** on Home. Each puzzle opens on the position before your opponent's move; that move plays, and then it's your turn to find the best move (or the whole line), with the goal shown above the board ("Mate in 2", "Find the win"). The board is always from your side.
  - **Your moves:** play them on the board as usual. The opponent's replies play by themselves. Each move gets a verdict above the board, with the category icons from move feedback: ★ **Best move** to go on, or a wrong move named (for example `??` **Blunder**), which is taken back so you can try again. Any checkmate counts, even if it isn't the puzzle's own. Another move that the engine finds just as good is accepted too: on the last move it solves the puzzle; earlier, it's taken back without a penalty ("That works too, but the puzzle has another line").
  - **Hint** goes one step further each time: a nudge (the idea, such as "Look for a fork"), then the piece to move, then the move. **Solution** plays the rest of the line. **Retry** plays the puzzle again for practice. **Next** or starting the daily puzzle asks first if replacing your puzzle would count as a miss. Choose **Keep playing** to keep the attempt or **Skip and count as missed** to move on. Untouched puzzles and retries are free to skip.
  - **Rating:** you have a puzzle rating, and each puzzle is chosen near it: **Easier**, **Normal** or **Harder**. A clean solve raises it; a wrong move, the piece or the move shown, or the solution lowers it; solving after just the nudge counts as half. Skipping after a hint or a move along the line also counts as a miss and resets your solving streak. Only the first try at a puzzle counts. The finish above the board tells you if you solved it with help. Below the board you can see the first try’s rating change, half credit for a nudge or **Practice · unrated** on a repeat. Home and Records show your rating, streak and puzzles solved.
  - **Themes:** practise one theme (mate in 1, 2 or 3, fork, pin, skewer, discovered attack, hanging piece, sacrifice, back-rank mate, promotion, endgame or opening). Under the theme, Puzzles counts your first tries in it ("First tries here: 1 clean · 1 helped · 2 missed"), and **Retry a miss** plays your latest miss in that theme again. A retry, like any puzzle you've seen before, says **Practice · unrated** above the board and doesn't change your rating or streak.
  - **Puzzle of the day:** the same one for everyone each day, with a tick when done and your days in a row. A recorded miss still counts towards those days.
  - **From your games:** once a finished computer or Story game has been fully checked, its biggest confirmed mistake of yours can come back here. The row says how many (up to three, one per game, newest games first) and against whom. Tap it to practise each position with Try again, labelled "Practice 1 of 3 · unrated", without the rest of the game in the move list; **Next** goes to the next one, and **Back to …** shows the game. Nothing is saved: no rating, streak, daily tick, record or game changes. Two-player games aren't included. DECISIONS → [Review, feedback and trying again](DECISIONS.md#review-feedback-and-trying-again).
  - A puzzle in progress is kept when you leave it, and a game in progress is kept while you solve puzzles: both have a card at the top of Home, one tap back. The 3,000 puzzles come from the Lichess puzzle database and work offline. DECISIONS.md §22 has the rules and why.
- **Courses** shows your next lesson and reviews due. Tap a course to pick a particular topic.
  - **Middlegame Principles** covers threats, piece activity, pawn breaks, entry squares, attacks and exchanges. Play both colours across 30 positions. First follow an example, then recognise a plan, try it on the board and adjust it to a different situation. You can use **Play here** after an exercise to see how the game might continue.
  - **Hint** gives a clue, then highlights a piece, then shows an example move. Other sound moves can also earn credit. An unlisted move gets a prompt to try the lesson’s goal. A mistake or hint puts the exercise back into review. Solve it independently to master the lesson. Reviews rotate through the teaching positions.
  - Master all six lessons to unlock **What’s the plan?** Solve five of six shuffled positions without help to pass. Missed topics return for review. Your previous Middlegame Plans progress is kept separately and you can finish an old lesson already in progress.
  - **Openings** — Six courses have eight lines each. The **Italian Game**, **London System** and **Scotch Gambit** start with six for White, the **Caro-Kann**, **Nimzo-Indian** and **King's Indian** with six for Black. Scroll to the second colour for two ways to play against that opening. For example, as White against the King's Indian you can try the Bayonet Attack or the Makogonov System. Between them these six courses answer every reply the computer opponents' opening books play to each course's first moves, except the Catalan (4.g3) against the Nimzo-Indian.
  - **Sicilian Defence** — After 1.e4 c5, play three Open Sicilian attacks as White or three defences as Black. As White, try the **English Attack** against the Najdorf, the **Yugoslav Attack** against the Dragon and the **Keres Attack** against the Scheveningen. Scroll to **Play as Black** to learn the **Najdorf**, **Dragon** and **Sveshnikov**.
  - Home shows the colour up next. The board faces you and your name panel shows your colour, even when a drill changes sides. Every move has been checked by the app's own engine. Lines added later come after the first ones and show as new; a course you'd finished says "Original lines learnt · 2 new" and keeps its tick while nothing is due (DECISIONS.md §36, §38, and [Courses](DECISIONS.md#courses) for the wording).
  - The small **i** at the top right of an opening's screen opens a page about it: an **Overview**, **Three principles**, its **Purpose** and the **Middlegame themes** its lines lead to, pointing to moves you meet in them. The overview also explains what the other colour aims for. Close (or tap above the page) puts you back on the course exactly where you were, with a drill in progress still waiting under Continue. Middlegame Principles has none ([DECISIONS → Courses](DECISIONS.md#course-info)).
  - **Learn** plays a line on the board. The opponent's moves play by themselves; before each of your moves, the move is drawn and a note under the top panel says why. A different move is taken back without a penalty, under a neutral **Different line** (not a mistake). If that move starts another line of the same course, the note names it and says what it's for ("Nf3 leads to Bayonet Attack, also in this course: Guard d4 and clear the way to castle. In this line, play h3."). Drill still says **Not the line**.
  - **Read** beside the opening or variation name opens the current note at your text size and pauses any automatic reply. In Learn you can scroll back through earlier explanations. In Drill you see only what the board has already revealed. Close returns to the same position. The move stays compact on screen, while the announcement spells out the move number and side in notation such as 2…Nf6.
  - **Drill** plays it from memory, with no arrows and no notes before your move. A wrong move is taken back. The first miss lights the piece to move, the second draws the move, and you play it yourself to go on. **Hint** gives the same two steps. A line you miss comes back at the end of the drill.
  - A line is **learnt** once you've played it in Learn and then drilled it once without a mistake. After that it comes back for a drill after 1, 3, 7, 14 and 30 days, and a miss starts it again from 1 day. Courses and each course show what's due.
  - After a line, **Next** drills it or goes on to the next line, and **Play here** starts a game from the end of the line (not recorded). A line in progress has a card at the top of Home, and the game report names the course line that matches your opening position and links to the course that teaches it. It prefers your colour and marks the line **From your game** for that visit. You can reach the same position in a different move order. No score, no rating. DECISIONS.md §32 has the design and why.
- **Story: the club ladder.** On Home, choose **Story**: it shows how far you've climbed, the room you're climbing in, and a button for the next rung (or your Story game). The club's ladder has thirteen rungs in three rooms, from Pip at the bottom to Neutro at the top, with two players you only meet here: Ines, the club captain, and Emil, the club champion. Beat the player one rung above you to take their plate; the last game is a boss battle against Neutro at full strength, exactly as on Home.
  - **Club rules:** no takebacks, hints, evaluation bar or move feedback, whatever your settings say. You can still plan on the board, look back through the moves, flip, and resign (it asks first). The automatic draws apply as usual. After the game you get the full review, as after any game.
  - **Moving up:** only a win on the rung you're climbing to moves you up. A loss or a draw costs nothing: tap **Try again**. Colours alternate from one Story game to the next, starting with White, and the card always says which you'll play.
  - **The ladder** (**Story** → **The Ladder**) shows every plate: beaten ones carry a brass check, the next one says **Next** (or **In progress** while your Story game is on it), and the ones above it are locked. Tap a plate to challenge them (or replay them, once beaten: a replay never changes your progress). The button at the bottom plays the next rung, or continues your Story game.
  - **The story** is a few short cards: the first time you open the ladder (two cards), after your first win against an opponent, before Neutro and after beating Neutro. Each waits for **Continue**; **Skip** goes straight to the challenge. The challenge card says who you're playing and how they play first ("Pip · Brand new to chess. Leaves pieces hanging."), with the room you're entering and their first words the first time you meet them, then your colour and the club rules beside **Play as White**.
  - **Femi, Margit and Joon** joined the long tables later, between Tomasz and Aiko. If you had already climbed past their place (you'd beaten Tomasz), your next opponent stays the same and a finished story stays finished: their plates are open and marked **New**, a win fills one in, and a card says so once. Everyone else climbs through them in order.
  - **Your Story game is kept** when you leave it, beside your normal game: both have a card at the top of Home, one tap back. Progress is saved as each game ends, across updates, a closed app and other tabs. Story games count in your record against each opponent, and Records has a Story section for the ladder. DECISIONS.md §24 has the rules and why.
- **Game rules:** the full rules, including castling, en passant and every promotion. Draws are applied automatically: stalemate, threefold repetition, the fifty-move rule and insufficient material.

### Opponents

In casual and Story games, each opponent has a weighted opening repertoire. Pip knows 1–2 full moves and Neutro knows up to 16, depending on the line. Stockfish takes over as soon as the game leaves the repertoire or the opponent reaches their preparation limit. Hints, puzzle judging and reviews use Stockfish independently.


| Opponent | Rating* | Style |
|---|---|---|
| Pip | ~200 | Just learned the moves; hangs pieces, often misses mate-in-1 |
| Rosa | ~400 | Plays for fun, loves trades |
| Marco | ~600 | Attacks early, forgets to defend |
| Priya | ~800 | Punishes loose pieces |
| Tomasz | ~1100 | Patient, positional |
| Femi | ~1200 | Gambits: gives a pawn to get at your king |
| Margit | ~1300 | Solid; waits for you to overreach |
| Joon | ~1400 | Booked up in the main lines, careful from move one |
| Aiko | ~1500 | Sharp tactician |
| Dr. Ofori | ~2000 | Converts small edges |
| Neutro | ~2700 | Deep preparation, then full-strength Stockfish |

Story mode adds two players between them, only on the ladder: **Ines** (~1750, the club captain: solid in defence, quick on the counter) between Aiko and Dr. Ofori, and **Emil** (~2250, the club champion: plays the whole board) between Dr. Ofori and Neutro. [DECISIONS.md §24](DECISIONS.md#24-story-mode-the-club-ladder) has their calibration. Femi, Margit and Joon were added later, measured against Tomasz, Aiko and each other: [DECISIONS.md](DECISIONS.md#added) has the matches and confidence intervals.

\*These are approximate. See [DECISIONS.md §12](DECISIONS.md#12-calibration-measured) for how they were measured and how reliable they are. Your win/draw/loss record against each opponent is on their nameplate in Computer, and all of them are in Records (a tick on a portrait means you've beaten them).

## Install it on an iPhone

1. Open **https://strikeadeal.github.io/neutrochess/** in **Safari**.
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Launch **NeutroChess** from the home screen icon. It opens full-screen, and works offline from then on.

It also runs in a normal Safari tab.

**Storage is separate:** iOS keeps a Safari tab's storage and the installed app's storage apart, so games and records don't move between them. Use **Share game (PGN)** to take a game elsewhere.

If you play in two Safari tabs, the returning tab picks up the saved moves, hints, takebacks and result. A move that conflicts with a newer save is discarded and you’ll see “Updated from another window”.

**Updates:** after a new version is deployed, the installed app downloads it in the background the next time it's opened or brought to the front. It switches over between games and never interrupts a game in progress. If you want it straight away, tap **Options → Update ready** (also in Home → **Settings**, which shows a dot when one is waiting). If you have more than one NeutroChess tab open in Safari, close the others before restarting. This keeps a game or plan in another tab from being interrupted.

## Run it locally

You need Node 20 or later.

```sh
npm ci                      # installs the test tooling only; the game itself has no dependencies
npm run build               # src/ -> dist/, stamps a content-hash version into the service worker
npm run serve               # http://localhost:4173/neutrochess/ (same subpath as GitHub Pages)
```

To try it on your phone over Wi-Fi, run `npm run serve` and open `http://<your-computer's-LAN-IP>:4173/neutrochess/`. Note that service workers (offline mode) need HTTPS or localhost, so the offline features only work on the real site.

### Tests

```sh
npm test                    # rules + perft, engine (mates, a full game at every level), storage guards, move categories, accuracy and the opening book
npx playwright test         # end-to-end in Chromium (builds and serves dist/ itself)
CI=1 npx playwright test    # also Playwright WebKit (needs: npx playwright install --with-deps webkit)
FONTCONFIG_FILE=$PWD/tools/runner-fonts.conf CI=1 npx playwright test   # with only the fonts GitHub's runner has (DejaVu, not Inter or Charter)
```

Layout tests depend on font widths. If a layout test passes locally and fails in CI, rerun it with `tools/runner-fonts.conf`; it hides the extra fonts a development machine may have, so text is as wide as on the runner (Linux only).

**What the end-to-end tests cover:**
- tap and drag moves, castling (incl. king onto rook), promotion (including by touch), hint and undo (including undo mid-search);
- hit-testing for both colours at SE, 393×852 and Pro Max sizes, plus Flip, promotion and resuming with a legacy view preference. The promotion checks in `design-review.spec.js` cover blocked review and actions, focus, cancellation, underpromotion and a changed position on return to the app.
- plan mode: arrows (a knight's as an L) and marked squares by drag, tap and keyboard/VoiceOver-style activation, and erasing them by tap, swipe and square; nothing moves or is saved, and the plan clears when the position changes;
- checkmate and resignation, and records;
- **recent games** (`history.spec.js`, `test/store.test.mjs`): a game resigned through the UI is kept with its finished check; a relaunch shows its accuracy at once; with a new game under way, Records reopens it with its accuracy and Try again ready at once, no Undo, a background return that leaves it on screen, and Play here asking before replacing the game in progress, which comes back untouched; Undo after a game takes it out of the list; a reopened Story game saves nothing and leaves the ladder and records as they were; two tabs' games merge and the oldest go past the cap;
- **puzzles:** puzzles solved end to end in all three themes, by touch and the VoiceOver path, with and without reduced motion: one-move and three-move puzzles, mates, promotion for both colours, a castling mate, another mate accepted, a move the engine accepts (on the last move, and taken back earlier without a penalty), a wrong move, every kind of help, Retry, Next, the puzzle of the day, theme practice and difficulty, quitting and resuming (including mid-reply and with a verdict pending), the engine watchdog, two tabs, offline (the set and the engine's judging from the offline cache) and the update flow (never mid-puzzle). Every change of puzzle passes the dead-button checks, and judging adds no main-thread stalls (throttled Chromium);
- **pass-and-play:** complete two-player games in all three themes, by touch and the VoiceOver path, with and without reduced motion: checkmate for each colour, stalemate, threefold repetition, resignation, a draw by agreement, castling, en passant and promotion for both sides, undo, a rematch with colours swapped and the review. The board turns to the player to move and the panels follow (B5 too). The computer never asks for or makes a move in a two-player game, including after a reload, the watchdog and a stale tab. Two-player saves are told apart from solo saves, and the store as it shipped before pass-and-play refuses them (unit test). Every handover passes the dead-button checks, and the turn adds no long tasks (throttled Chromium);
- **Getting around** (`nav.spec.js`, DECISIONS §37): every path in the tap-count table walked by tap with the taps counted: resuming each of four things in progress, your last computer set-up from Home whatever you did last, a rematch, a different opponent at launch, from a game and from the result card, two players, a puzzle, colour and feedback, today's puzzle from Home, from Puzzles and from a game, a puzzle once today's is solved, a setting, Records, Story's next rung from Home and from a game and a replay in and outside your room, a course's next step from Home and from a game and a chosen line, and Import a position in each module that has it. `design-review.spec.js` (DECISIONS §38) checks each action says what it does: Home's button continuing a game in progress and the New game row starting one; a puzzle in progress named the same whatever the next puzzle's settings; every course with work due showing its count at one edge and the last row clearing the footer at normal and large text; the beaten key, Story's progress heading, who moves first in a two-player game, and five distinct mode icons with just one outlined tab. `home.spec.js` checks the bar: six in one row at SE, 393×852 and with large text, clear of the home indicator, with the start button above it and nothing scrolling hidden behind either;
- **Takebacks** (`takebacks.spec.js`, `takebacks-old.spec.js`, `test/store.test.mjs`) covers the saved switch, resuming with the original rule, blocking Undo through the result, a rematch with Undo, earlier games and protection against an older app overwriting a game.
- **Mode colours** (`mode-colours.spec.js`) checks each table, tab, header and pinned action, text contrast on solid colours, and a live or finished two-player game beside a computer start.
- **The six tabs** (`table-modes.spec.js`) cover the selected icon, tab and panel, shared artwork, safe areas, access to the last control and unchanged saves at both text sizes. `design-review.spec.js` also checks the two seats, handover instructions and first mover after editing a name. Its board checks cover coordinate and legal target contrast on Sage, Walnut and Slate, the shared surround and active seats through a flip, review and a two-player move. Its puzzle checks cover skip confirmation, cancellation, daily replacement, relaunch, assisted finishes and unrated retries.
- **Open tables** (`open-tables.spec.js`) checks the first four tables, retrying a failed daily, four saves plus a daily, the review total, reading order, 28 px text, unchanged saves and resuming two players. The offline launch in `offline.spec.js` checks all four scenes.
- **Home** (`home.spec.js`): the first launch (the bar and every way in labelled, Up next and your progress, all eleven opponents in view in Computer, settings and records before any game, Play naming what it starts and starting exactly that); settings saved by the previous release showing every choice and written back with the same fields; resuming a game, a puzzle and a finished game in one tap; Records and Settings over Home and over the game, with back going to where you came from; the keyboard and VoiceOver paths (tabs and choices by arrow keys, activation, focus that never looks like a choice, headings and tables); large text (AX1) at SE and 393×852 with nothing clipped and every control at least 44 px; reduced motion; and complete flows by touch and the VoiceOver path, with and without reduced motion: a game against each of the eleven opponents, a two-player game and a puzzle, each resumed from Home, every setting from Settings and from Options. The dead-button check taps straight after every Home screen change, and the first tap after opening Home and after each module switch is timed, with Home checked to run no animation or frame loop while idle (`responsive.spec.js`);
- **Reading and speech** (`test/speech.test.mjs`, `design-review.spec.js`) cover move numbers, captures, castling and unnumbered moves, the Petrov drill announcement, lesson scrolling and focus, pausing the next reply, and large text in Import and See the board.
- **Courses** (`test/courses.test.mjs`, `courses.spec.js`, `course-old.spec.js`): every move of every line is legal and checked by the app's own review (no Mistake, Missed chance or Blunder by either side, and no Inaccuracy by yours), and the test fails on a bad move added on purpose. Also: the original repertoire never asks two moves of you in one position and alternatives branch only at their named choices, the schedule, the report's opening match, progress merged across two tabs, and the old store ignoring the course keys (unit tests). End to end: learn, drill, a mistake and its help, finishing, and the progress, with every other key byte for byte the same; leaving partway and coming back exactly there; Home's Continue card; every note fitting its box at 393 and 375 pt with the board never moving; the Courses screen with large text at SE and 393×852; Play here; the report link; reduced motion. `both-colours.spec.js` learns and drills all twelve added replies and all six Sicilian lines, checks orientation, a mixed queue, progress from six lines and a White report link. `sicilian.spec.js` opens the same Dragon position from a game report as each colour and checks the suggested lesson and board. The previous release, built from its commit, runs over course saves and leaves them alone, including progress on lines it doesn't have (`course-lines-old.spec.js`). The lines a course first had keep their ids, order and moves, and a course finished before lines were added keeps its tick while its new lines show as new, with a drill in progress resuming as it was. Each opening's "i" page (unit test): the four parts, exactly three principles, two or three themes, at most 350 words, and every move it names played by that course's lines, with a control that fails on moves they don't play. `course-info.spec.js` opens it from all seven openings by its VoiceOver name ("About the Italian Game"), checks its headings and numbered list, and comes back to the same scroll position and focus, including over a drill in progress whose saves stay byte for byte the same; at 393×852 with large text, reduced motion and the insets nothing is clipped and Close clears the home indicator. The dead-button check taps straight after every Courses screen change, the "i" page included (`responsive.spec.js`);
- **Story** (`story.spec.js`, `story-old.spec.js`): the prologue, a challenge, club rules (no Hint, no Undo, no feedback, even with move feedback switched on at Home, on a save edited to ask for it, and with the hidden buttons clicked by script), a resignation and a retry with colours alternated, moving up only on a win, a draw, a replay that changes nothing, the Story game resumed beside a normal game (and a normal game still keeping its help), a game that ended before the ladder moved (settled at the next launch, once), a second tab (club rules, and a challenge card and ladder that follow the other tab's games), the boss game asking the engine for level 8 and nothing else (the worker's messages are watched), the captain's and champion's settings, the boss's arrival shown once, the finale, relaunching after it, large text (AX1) at SE and 393×852, reduced motion and no idle animation. The previous release's app, built from its commit, runs over Story saves: it plays its own game, leaves the Story keys untouched and refuses a Story game. An update waits for the Story game and the story cards (`offline.spec.js`), and the dead-button check taps straight after every Story screen change (`responsive.spec.js`);
- **Femi, Margit and Joon** (`added.spec.js`, `added-old.spec.js`): each picked in Computer, played at their own level, resumed after a reload and recorded; a new climber taken through Tomasz, Femi and Margit (a draw moves nothing); a player from before keeping their next opponent with the three plates open and new, the news shown once, and a passed plate filled without moving up; a finished player still finished. The previous release's app, built from its commit, meets their saves: it never loads a game against one of them (as Pip or anyone), goes read-only rather than overwrite one, keeps its own pick, and a Story win there merges into progress without losing their plates or records;
- move feedback: your moves are rated as you play (glyph, feedback line, VoiceOver), the opponent's aren't, the rating stays after the reply, tapping the move draws the better move, undo takes the rating back, the Home switch starts games with it and is remembered, and with it off nothing is rated during play;
- `review-budget.spec.js` follows one queen blunder from live feedback into the report and Try again.
- the post-game review: categories arrive after the game, the result card shows accuracy, the game report counts every move of both sides, Start review and ⚡ jump to key moments, the better move is drawn and the caption and VoiceOver text are right (Game 3's 38.Kf2); Home pauses the analysis, undo and a new game cancel it, and it works offline;
- resuming after a reload, including one in the middle of the computer's search;
- two-tab safety, and refusing to overwrite a newer save;
- moving by keyboard and VoiceOver-style activation;
- a complete game in which the top level checkmates;
- an offline relaunch and a move against the computer;
- the update flow;
- responsiveness checks that **fail if engine search, post-game analysis, launch or a screen change blocks input** (Chromium with 4× CPU throttling).

**Dev-only tools**

- **`tools/design-fix-shots.mjs --rank=teaching --out=review/2026-12-design/fixes/5/teaching/after`** captures [the result, import field and Petrov lesson](review/2026-12-design/fixes/5/teaching/). Set `BASE_URL` to the served build including the trailing slash. Use `before` for the previous build.
- **`tools/design-fix-shots.mjs --rank=promotion --out=review/2026-12-design/fixes/4/promotion/after`** captures [the picker, taps on Previous and notation, and the board after mate](review/2026-12-design/fixes/4/promotion/). Set `BASE_URL` to the served build including the trailing slash. Use `before` for the previous build. The default 01-picker shot supplies `docs/promotion.jpg`.
- **`tools/design-fix-shots.mjs --rank=scoring --out=review/2026-12-design/fixes/3/scoring/after`** captures [puzzle skips, finishes and rules](review/2026-12-design/fixes/3/scoring/). Set `BASE_URL` to the served build including the trailing slash. Repeat against the previous build with `before` in place of `after`.
- **`tools/design-fix-shots.mjs --rank=info --out=review/course-info/after`** captures [each opening's "i" page](review/course-info/): its course screen, the page and the page's end, and Middlegame Principles' screen. For the earlier build, which has no "i", add `--only=course` and use `before`.
- **`tools/design-fix-shots.mjs --rank=home --out=review/open-tables/after`** captures [Open tables](review/open-tables/). Set `BASE_URL` to the served build including the trailing slash. For the comparison use the earlier build and change `after` to `before`. **`tools/direction-perf.mjs`** uses the same URL to time Home and its first Records tap on launch and on return from a game.
- **`tools/module-shots.mjs --polish --tables --out=review/table-modes/after`** captures all six tabs and the rest of each scrolling screen. **`tools/design-fix-shots.mjs --rank=15 --out=review/2026-12-design/fixes/15/after`** captures empty seats. For the earlier build point `BASE_URL` at it and use `before` for the output folder.
- For [mode colours](review/mode-colours/) run the Home and six-tab commands above with the same `--out=review/mode-colours/after`. Repeat on the previous build with `--out=review/mode-colours/before`. The Home set includes untouched, busy and finished two-player games.
- **`tools/module-shots.mjs --polish`** and **`tools/polish-perf.mjs`** reproduce the [WebKit screens](review/polish/) and [timing checks](VERIFICATION.md). After its six rounds `polish-perf.mjs` times a separate course series: each opening's row, its "i" and Close where the build has them, and Back. For [Takebacks](review/takebacks/), add `--only=takebacks --out=review/takebacks/after` to the screenshot command. For the earlier build use `--before --only=takebacks --out=review/takebacks/before`.
- **`tools/coach-probe.mjs`** repeats the [review's paired probe](review/2026-12-flagship/EVIDENCE.md#timing-protocol) against two served builds under `taskset -c 0,1`: first highlight, the opponent's reply, the move's caption and its verdict against Femi and Neutro with feedback off and on, one JSON line per trial.

- **`tools/make-puzzles.mjs`:** builds `src/puzzles.txt`, the 3,000 puzzles the game ships, from the Lichess puzzle database (DECISIONS.md §22). To rebuild from a newer download:
  1. Download `https://database.lichess.org/lichess_db_puzzle.csv.zst` (about 300 MB) somewhere outside the repository.
  2. Run `node tools/make-puzzles.mjs path/to/lichess_db_puzzle.csv.zst` (about 20 s; Node 22.15 or later reads the `.zst` directly, otherwise decompress it with `zstd -d` and pass the `.csv`). `--count=3000` and `--daily=365` change the size.
  3. Run `npm test`: it checks every puzzle in the new file with the app's rules core.
- **`tools/puzzle-supply.mjs`:** counts the shipped puzzles by theme within 75, 150 and 300 points of Normal's target for players rated 600 to 2,000 (or the ratings given), as a Markdown table. DECISIONS → [Puzzles](DECISIONS.md#puzzles).
- **`tools/puzzle-shots.mjs`:** puzzle screenshots (Home's Puzzles tab, a puzzle, a right move, a wrong move, a hint, solved, a move the engine accepted) at SE and Pro Max sizes, into `review/puzzles/`.
- **`tools/module-shots.mjs`:** Home as five modules (DECISIONS §37) before and after, at 393×852 with the iPhone 14 Pro's insets, normal and large text: first launch, Home with everything in progress (and scrolled to its end), Home after some play with nothing in progress, each of the five modules, into `review/modules/after/` (`--before` for the build before it, into `review/modules/before/`). The design review's fixes (§38) were shot with `--out=review/design-review`. Femi, Margit and Joon: `--only=-added --out=review/opponents` (each chosen in Computer, the Story tab and The Ladder with thirteen rungs, a new rung's story card, and a player from before them).
- **`tools/nav-shots.mjs`:** Home before and after its reorganisation (DECISIONS §34) at 393×852 with the iPhone 14 Pro's insets, normal and large text: first launch, no game, everything in progress, each tab, Story, Courses, into `review/nav/after/` (`--before` for the build before it, into `review/nav/before/`).
- **`tools/home-shots.mjs`:** Home screenshots (first launch, each tab, Records, Settings, a game and a puzzle in progress, Home over each, Options) at SE, 393×852 and Pro Max, with normal and large text, in Playwright's WebKit, into `review/home/after/`; `--before` for the build before the redesign.
- **`tools/duo-shots.mjs`:** pass-and-play screenshots (start, each player to move, a handover mid-turn, check, mate, result card, review) at SE and Pro Max sizes, into `review/duo/`.
- **`tools/review.mjs`:** every screen and moment from the redesign brief, at iPhone SE, 393×852 and Pro Max sizes, plus short recordings. `--frames` takes WebKit stills from its compositor (see VERIFICATION.md for why); `--moments=20,21,22,23` picks moments (those are the post-game review and move feedback, in `review/key-moments/`).
- **`tools/make-repertoire.mjs`** builds the offline playing book from curated lines, the app’s opening courses and the [January 2013 Lichess rated archive](https://database.lichess.org/standard/lichess_db_standard_rated_2013-01.pgn.zst) (CC0). Run `zstdcat lichess_db_standard_rated_2013-01.pgn.zst | node tools/make-repertoire.mjs`. Forks use counts by the moving player’s rating (under 1400, 1400–1899, 1900+), smoothed with pooled counts. Replies to 1.e4 and Dr. Ofori’s Petrov preference use hand-tuned weights. The ratings predate this change.
- **`tools/make-book.mjs`:** rebuilds `src/book.js`, the review's opening book, from a clone of lichess-org/chess-openings (CC0).
- **`tools/playthrough.mjs`:** plays complete games through the UI only, across opponents, themes, touch or VoiceOver-style input, and reduced motion.
- **`tools/webkit-check.mjs`:** repeats the responsiveness and offline checks in real WebKit (WebKitGTK), pinned to one CPU core shared with a busy loop.
- **`tools/story-shots.mjs`:** Story screenshots (Home's Story button, the ladder, an introduction, a challenge, a game, a loss, a win, the boss's arrival and game, the finale, the completed ladder, Records) at SE, 393×852 and Pro Max, into `review/story/`.
- **`tools/design-fix-shots.mjs --rank=sicilian --out=review/sicilian/after`** captures the [Sicilian course and list](review/sicilian/). Use `--only=list` for the earlier build.
- **`tools/both-colours-shots.mjs`** captures [Home, Courses and both drill colours](review/both-colours/) in WebKit at 393×852 with both text sizes. Set `BASE_URL` to each served build and pass `--before` for main.
- **`tools/course-shots.mjs`:** Courses screenshots at 393×852 with the iPhone 14 Pro's insets (Home's card, the course list, a course, a learn screen, a drill, a mistake and its help, a completed line, the progress, the Scotch Gambit and King's Indian courses with a moment of Learn in each, the longest course screen top and bottom, and a course finished before lines were added), into `review/courses/`. `COURSE_REPORT=1 node --test test/courses.test.mjs` prints the review's category for every move of every line.
- **`tools/course-coverage.mjs`:** how much of what the computer opponents play against each opening course the course prepares you for: their opening book walked exactly, and games played through the engine (30 per opponent by default, `GAMES=200` as in §36; `GAMES=0` for the book alone, `COURSE=caro` for one course). It lists where games leave each course, most common first. DECISIONS.md §36.
- **`tools/story-run.mjs`:** the whole story by touch on the built app, offline, against Stockfish for your side (`STOCKFISH=/usr/games/stockfish`): Pip, Rosa and the boss game played out through the UI, the middle rungs settled with the test hook, plus a loss and retry, a draw, a relaunch mid-game, the finale and a replay.
- **`tools/calibrate.mjs`:** level matches in Node, new engine against new or against the house engine rebuilt from git (`pair new:3 old:3 40`, `ladder 20 1 7`); tactical awareness (`tactics new:1`); the review's categories on fixed games, old against new against a deep referee (`labels`); and the puzzle rule's measurement (`puzzles`). DECISIONS.md §33.
- **`tools/review-budget-shots.mjs`** captures the report and records UCI searches, live ratings, bar and replies. With a build served on port 4173, run `taskset -c 0,1 node tools/review-budget-shots.mjs review/search/after 4173`. Compare fixed games with `node tools/calibrate.mjs budgets 50000 100000 500000`.
- **`tools/perf.mjs`:** the engine's costs in Playwright WebKit pinned to two cores: launch to first tap, the first computer move, a hint, a full-game review and memory with both engines searching. `DIST=` measures another build, so before and after compare like for like.
- **`tools/sf-node.mjs`:** runs the app's Stockfish wasm in Node, for the unit tests and calibration.



You can preview the notch and home-indicator insets on any browser with `?debugsafe=59,34`.

## Deployment

Pushing to `main` is all you need to do. GitHub Actions (`.github/workflows/deploy.yml`) runs every test and builds `dist/`: the `test` job (the docs history check, the unit tests and Chromium) and the `webkit` job run side by side, and the build waits for both. If everything passes, it publishes to GitHub Pages. Pushes to other branches and pull requests run the tests only.

If the **deploy** job ever fails on GitHub's side (for example "No artifacts named github-pages were found"), open the run and choose **Re-run failed jobs**. That retries only the deploy, with the build that already passed.

**One-time GitHub setup** (already done for this repository):

1. **Settings → General → Default branch:** `main`.
2. **Settings → Pages → Build and deployment → Source:** choose **GitHub Actions**.
3. **Settings → Environments → github-pages → Deployment branches and tags:** must allow `main`. GitHub creates this rule when Pages is switched on, for whichever branch was the default at the time, and doesn't update it if the default branch changes later.

The site is served from `https://strikeadeal.github.io/neutrochess/`. Every path, the manifest scope and start URL, and the service-worker scope are relative, so the subpath just works.

## Project layout

```
src/            the app as deployed (plain ES modules, no framework)
  chess.js        rules: move generation, make/unmake, SAN/FEN, draws (shared by UI, engine, tests)
  engine.js       speaks UCI to Stockfish; the levels, hints, review and puzzle budgets; the opening book check
  stockfish/      Stockfish 19 lite, single-threaded WebAssembly (nmrugg/stockfish.js), unchanged: the engine worker
  app.js          UI, board rendering, input, persistence and updates
  speech.js       spoken moves and opening notes
  look.js         plan colours, arrow dimensions, puzzle pacing and handover timing
  pieces.js       the 2D view's vector pieces (the first release's piece set)
  store.js        versioned, tab-safe localStorage (two-player games are envelope schema 2, Story games schema 3)
  puzzle.js       puzzles: the set's format, checking, choosing, rating, hints, the solving rule (no DOM, no engine)
  puzzles.txt     generated: the 3,000 puzzles (tools/make-puzzles.mjs)
  story.js        Story mode: the ladder, moving up, colours, the story's words (no DOM, no engine)
  course.js       opening lines and notes, each opening's "i" page, course catalogue, review schedule and progress
  principles.js   middlegame lessons, position choices, acceptable moves and explanations
  plan-session.js independent exercises, challenge scoring and review rotation
  table-*.webp    four original scenes for Home and the five modes, generated for this project
  opponents.js    characters, avatars (SVG), lines (the eleven, and the Story's Ines and Emil)
  sound.js        move sounds: which plays when, and playback (Web Audio)
  sounds/         the sound files: Lichess's standard set (lichess-org/lila, public/sound/standard)
  sw.js           offline cache; version stamped by the build
tools/          build, local server, screenshots, calibration, WebKit check
test/           unit tests (node --test) and e2e/ (Playwright)
```

## Licences

**The project is released under the MIT licence** (see `LICENSE`). Everything that ships is original to this project and covered by that licence, except the four third-party parts below: the code (including the piece-square tables in `engine.js`), the piece set, the character avatars, the app icon and the UI icons.

- **The 2D view's vector pieces** (`src/pieces.js`) are the first release's original artwork.
- **Nothing third-party is bundled or served, with four exceptions.** There are no fonts (it uses the iPhone's system font) and no CDNs.
- **The first exception is the opening book** (`src/book.js`): the move orders of the named openings in [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), which is public-domain data (CC0 1.0). No names or other content are included. CC0 requires nothing, but the source is credited here and in About.
- **The second is the puzzles** (`src/puzzles.txt`): 3,000 puzzles chosen from the [Lichess puzzle database](https://database.lichess.org/#puzzles), also released under CC0. Each keeps its Lichess id, position, moves, rating, the themes the app uses and its opening family's name. The game never contacts Lichess. Credited here and in About.
- **The third is the sounds** (`src/sounds/`): `Move`, `Capture`, `GenericNotify` and `Error` from Lichess's standard sound set ([lichess-org/lila](https://github.com/lichess-org/lila), `public/sound/standard`), unchanged. Lila's `COPYING.md` lists them under "Exceptions (non-free)" with no licence stated, so they aren't covered by this project's MIT licence. They're bundled for private use; replace them before any public or commercial release.
- **The fourth is the engine** (`src/stockfish/`): [Stockfish](https://github.com/official-stockfish/Stockfish) 19 as built for the web by [nmrugg/stockfish.js](https://github.com/nmrugg/stockfish.js) (the "lite" single-threaded WebAssembly build, with its small network built in), unchanged. It's **GPL-3.0**, not MIT. It's bundled because the app is for private play, which was the owner's decision (DECISIONS.md §33). Any public release must meet the GPL for it: keep its notices (they're at the top of the loader) and offer its source, or replace it.
- **The MIT licence requires** keeping the copyright and licence notice with copies of the code. Nothing else is required for this project's own code; Stockfish's terms are above.

**Development-only tools (not distributed with the app):**

| Tool | Licence | Use |
|---|---|---|
| Playwright (`@playwright/test`, npm) | Apache-2.0 | test runner; installed as a devDependency. Its Chromium also runs the offline asset renderer |
| Stockfish 16 (Ubuntu package) | GPL-3.0 | used locally: the anchor for §12's original calibration, and your side in `tools/story-run.mjs`. Not the copy the app ships (that's above) |
| WebKitGTK + WebKitWebDriver (Ubuntu packages) | LGPL-2.1 / BSD | local real-WebKit testing; not committed |

The design follows the familiar layout of mobile chess apps, but it doesn't use any other app's name, logo, pieces, characters or screens. The sounds are Lichess's (above).

## Evaluation

Turn on Evaluation bar in Computer setup for a Stockfish score from White’s perspective during play and when reviewing that game. While the position is being scored, you’ll see **Checking…** in place of the coloured bar. It can reveal mistakes by either side. The game report graph works even with the bar off. Tap anywhere along it to review a position and use the move controls to step precisely.

## What's next, and what was left out

The 7 December play review revisits the November findings and ranks the next work after Story, puzzles and post-game analysis. It includes cross-tab save and update reproductions, screenshots, build briefs and an installed iPhone 14 Pro checklist. [Read the review](REVIEW.md).

**Done:** pass-and-play on one phone (DECISIONS.md §21); puzzles from the Lichess database (§22); opening courses to learn and drill (§32).

**Next, in order:**

1. PGN/FEN import, and play from any position.
2. Puzzles drawn from your own blunders (the post-game review already finds them), in the same puzzle flow.
3. A bigger puzzle set, downloaded on demand once you've seen most of the 3,000 near your rating, and per-theme progress on Home.
4. Optional time controls against the computer (and a chess clock for two players).
5. A face-to-face layout for two players with the device flat on a table, in 2D on iPad (DECISIONS.md §21 explains why not on a phone).
6. Haptics, if iOS ever exposes them to the web.

**Deliberately left out:**

- **Online play and accounts:** these need a server, which is outside the brief. Pass-and-play is local only, and so are puzzles: no leaderboards, and the puzzle of the day is the same for everyone only because it's chosen by date.
- **Timed puzzles (a rush or a storm):** they reward speed over finding the move, which is the opposite of what the hints and verdicts are for. They'd fit on top of the same flow later.
- **Premoves:** the games are untimed and the computer replies in about a second.
- **Engine settings and a multi-threaded or full-network Stockfish.** The opponents are the settings. Threads need headers GitHub Pages can't send, and the full network is tens of megabytes; the lite build already beats anything the app needs (DECISIONS.md §33).
- **Many board and piece themes:** three boards and one well-made piece set beat a long list.
- **3D board and camera controls.** The app uses the original 2D board throughout (DECISIONS §31).
- **Landscape on iPad:** it works, but wasn't designed for.
