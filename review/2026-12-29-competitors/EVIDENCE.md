# Evidence for the 29 December review

[REVIEW.md](../../REVIEW.md) · [How it was run and scored](METHOD.md) · [Script output](RESULTS.txt)

Captures are in [captures/](captures/): `393-NN-name.jpg` at default text, `393-large-NN-name.jpg` at 28 px. Every competitor claim carries a label from [METHOD.md](METHOD.md#how-competitors-were-read). No competitor's image is kept.

## Play log

### 1. Computer game

White against Priya, by hand until the attack was won, then finished with Stockfish. Won in 25. [Set-up](captures/393-02-computer.jpg) · [game](captures/393-03-game-priya.jpg) · [result](captures/393-04-result-priya.jpg) · [report](captures/393-05-report-priya.jpg).

> 1.e4 e6 2.Nf3 d5 3.Bc4 dxc4 4.O-O Qd6 5.Nc3 Nc6 6.d3 Ne5 7.dxc4 Nxf3+ 8.Qxf3 Be7 9.Bf4 e5 10.Nb5 Qc6 11.Bxe5 Qxc4 12.Nxc7+ Kf8 13.Rad1 Bf6 14.Bxf6 gxf6 15.Nxa8 Qxa2 16.Rd8+ Kg7 17.Rxc8 Qxb2 18.Qg4+ Kh6 19.Rd1 Ne7 20.Rxh8 Qxc2 21.h3 f5 22.Qf4+ Kg7 23.Qe5+ f6 24.Qxe7+ Kxh8 25.Rd8#

3.Bc4 hangs a bishop to a pawn. 14.Bxf6 misses mate in three: 14.Qa3+ Qb4 15.Qxb4+ Be7 16.Rd8#.

A second game, against Tomasz with White's moves from Stockfish at depth 2, was won in 49 to get a rated [report](captures/393-51-report-tomasz.jpg).

### 2. Review with Try again

- [3.Bc4: "Blunder. e5 was better."](captures/393-06-review-key.jpg) No reason, and no line.
- [14.Bxf6: "Missed mate in 3. Qa3+ was better."](captures/393-08-missed-mate.jpg) The mate isn't shown.
- Try again says "Find mate in 3." After 14.Qa3+ it says ["That's it. Qxc7 is no longer possible."](captures/393-09-try-mate-solved.jpg) That is about a recapture. The two moves that finish the mate are never shown or asked for. At 28 px text "You" is cut to ["Y."](captures/393-large-09-try-mate-solved.jpg)
- [Tapping a piece in the review](captures/393-07-review-tap-piece.jpg) selects nothing.
- [Play here](captures/393-10-play-here.jpg) starts a new saved game against Priya. Getting back to the same move took 12 taps: [Options](captures/393-11-options-playhere.jpg), Records, the game, Review, Start review, then seven on the key-move button.

### 3. Game with Bea

White, Bea playing like Priya. Drawn by the fifty-move rule at move 115. The first twelve moves were chosen by hand. After that White's moves were shallow or random on purpose. [Her plate](captures/393-14-bea-plate.jpg) · [start](captures/393-15-bea-start.jpg).

> 1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 dxc4 5.e4 Bb4 6.Bg5 Bxc3+ 7.bxc3 Nxe4 8.Bxd8 Nxc3 9.Bxc7 Nxd1 10.Rxd1 Ke7 11.Bxc4 Na6 12.Bxa6 bxa6 … 65.h8=Q … 114.Qd4+ Ke2 115.Qc3 ½–½

- **Good.** A verdict in about half a second. 9.Bxc7: ["After my last move, your queen on d1 was open to capture, and it still is: my knight can take it, and all you get back is a knight."](captures/393-17-bea-stop.jpg) [Show me](captures/393-18-bea-show.jpg) plays the line. [More](captures/393-19-bea-more.jpg) gives the better move, its line and a habit. She [stopped at a blunder](captures/393-20-bea-waits.jpg) and [credited the correction](captures/393-21-bea-takeback.jpg).
- **False praise.** 7.bxc3 only takes back a piece, with the king in check. It was ["Great move. You found the one that works."](captures/393-16-bea-great-recapture.jpg) So was 8.Bxd8, taking a queen. All four Great moves in the game were captures. The result card then praised 7.bxc3 under ["Done well"](captures/393-25-bea-result.jpg).
- **Silent in the ending.** With a queen and rook against a bare king from move 66, forty moves in a row went nowhere. 39 were "Excellent" and one ["Best move"](captures/393-22-bea-bare-king.jpg), over "Keep in mind: start each turn by looking for anything of mine you can take", when she had only a king. Nothing warned of the fifty-move rule. The first criticism came at [move 114](captures/393-24-bea-fifty.jpg), one move before the draw. The result card names two earlier slips and not the thrown win.

### 4. The label that changes

Move feedback on, against Priya: 1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 dxc4 5.e4 Bb4 6.Bg5 Bxc3+ 7.bxc3. [Great move](captures/393-26-fb-great-recapture.jpg). Resign. The [report](captures/393-27-report-before-relaunch.jpg) counts one Great move and no Best move. Close the app, open the same game from Records: [no Great move, one Best move](captures/393-28-report-after-relaunch.jpg).

### 5. Everything else

| Flow | What happened | Captures |
|---|---|---|
| Two players | Sam v Jo, 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7#. The board turned, the names held, it asked before replacing a game in progress. No fault found | [set-up](captures/393-30-duo-setup.jpg), [replace](captures/393-31-duo-replace.jpg), [result](captures/393-33-duo-result.jpg) |
| Story | Beat Pip in nine, with club rules explained on cards. No fault found | [ladder](captures/393-34-story.jpg), [win](captures/393-36-story-win.jpg) |
| Puzzles | Endgame theme, five played: one missed then solved, four clean. All five were tactics that happen to have few pieces. A solved puzzle has [no reason and nowhere to try another move](captures/393-38-puzzle-solved.jpg) | [Puzzles](captures/393-37-puzzles.jpg) |
| From your games | Offered 3.Bc4 from the Priya game | [practice](captures/393-39-from-your-games.jpg) |
| Opening course | Italian Game, Giuoco Piano: Learn, then a clean Drill. Notes said why on each move. No fault found | [course](captures/393-41-italian.jpg), [learn](captures/393-42-learn-end.jpg), [drill](captures/393-43-drill-end.jpg) |
| Middlegame Principles | Lesson 1 mastered. Clear teaching. The last board says to keep checking until mate and ends after one move | [start](captures/393-45-principles-start.jpg), [result](captures/393-46-principles-result-5.jpg) |
| Import | An unfinished PGN plays on. A game that ended in mate is refused: ["It's already over there: checkmate."](captures/393-48-import-finished.jpg) One that ended by resignation can only be [played on](captures/393-49-import-resigned.jpg) from its last position. Neither can be reviewed | [sheet](captures/393-47-import.jpg) |
| Offline relaunch | Server stopped. [The game came back](captures/393-50-offline-relaunch.jpg) at the same move, the opponent replied, the full check ran, and after a second relaunch a puzzle opened. No fault found | |
| Records | [Totals, a puzzle rating and a list of games](captures/393-52-records-after.jpg). Nothing over time | [what keeps coming up](captures/393-54-habits.jpg) |

## Measured

All three use files already in the repository. [Output](RESULTS.txt).

- **How often a live Great move is wrong** ([great-move.mjs](great-move.mjs)). On 570 people's games of twenty half-moves or more, 71% to 85% of the Great moves the live code gives are captures or check escapes that the reopened game doesn't call great. From 400 to 1199 that is 1.0 to 1.4 per player per game, and 58% to 70% of players see at least one. Brilliant is never given live. This assumes the check finishes before each move, so a fast mover sees fewer.
- **What the app could already say** ([review-reasons.mjs](review-reasons.mjs)). The Priya game, run through the app's own engine and Bea's `explain()`. For 3.Bc4: "My pawn can take your bishop on c4 for nothing." For 14.Bxf6: "You had a forced mate in 3, starting with Qa3+", with the full line. Of six errors, two get a proven reason, two a true fact and two an honest "can't point to one clear reason".
- **How often endings come up** ([endgame-share.mjs](endgame-share.mjs)). In the same games, 10% to 19% of those between 400 and 1199 are played on with two pieces or fewer. 2% to 4% below 1000 throw a win there, on small counts. Those are timed games between people, who resign or flag. Untimed games against opponents who mostly don't resign should reach more, but that wasn't measured.
- **Endgame puzzles.** Of 3,067 puzzles, 1,492 carry the endgame theme. 1,237 of those (83%) also carry a mate or tactic theme. None has a bare king to mate.

## The ten leads

| Lead | Verdict | Evidence |
|---|---|---|
| 1. No endgame teaching | **Confirmed**, rank 4 | Nothing in `course.js` or `principles.js`. The puzzles are tactics. Bea is silent in a won ending |
| 2. Review can't explore | **Confirmed**, rank 3 | `computeLegal()` gives no legal moves while reviewing ([app.js](https://github.com/strikeadeal/neutrochess/blob/8626fbd/src/app.js#L1130)). 12 taps to get back from Play here |
| 3. Two rating scales | **Confirmed**, low, rank 8 | "Tomasz about 1050, Chess.com rapid" and "950 to 1850, Lichess rapid" for one opponent. About warns, the report doesn't |
| 4. No view of improvement | **Confirmed**, rank 6 | Records. DECISIONS rejects a trend line for habits only |
| 5. Progress lives on one phone | **Confirmed**, rank 5, with a correction | No backup. But the app already asks Safari to keep its storage at launch (`navigator.storage.persist`), and WebKit exempts Home Screen apps from its seven-day limit. What's left is a lost, replaced or reset phone, or deleting the icon |
| 6. The clock decision is out of date | **Confirmed that Lichess added one. Deferral upheld** | See [Clocks](#clocks) |
| 7. Bea against dedicated coaches | **Mixed** | Interrupting and explaining tactics: level or better. Praise and endings: worse (ranks 1 and 4). Speech: accepted gap |
| 8. Nothing for someone new to the rules | **Overruled for this player** | The owner chose Chess.com rapid for the opponents' labels ([DECISIONS](../../DECISIONS.md)), so knows rated chess. That is an inference. Lichess Mobile and Dr. Wolf both teach the rules |
| 9. Daily puzzle, Puzzle of the day | **Confirmed**, quick win | [Home](captures/393-01-home-first.jpg), [Puzzles](captures/393-37-puzzles.jpg) |
| 10. Phone checks piling up | **Confirmed** | 206 unticked and none ticked in VERIFICATION.md. The review lists the few that matter |

### Clocks

**Source code.** Lichess Mobile's offline computer games got a time control in [2cabc3a](https://github.com/lichess-org/mobile/commit/2cabc3aff), 11 September 2026. v0.28.1 doesn't have it and v0.28.3 does. The Maia opponent came in v0.28.0 on 2 September. The clock is off by default, starts on the first move, [pauses when the app loses focus](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/lib/src/view/offline_computer/offline_computer_game_screen.dart#L233-L243), saves the time left, and is [switched off in practice mode](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/lib/src/model/offline_computer/offline_computer_game_controller.dart#L258-L260) because "thinking about the feedback it gives is the point of it".

So the technical half of [#103](https://github.com/strikeadeal/neutrochess/pull/103)'s reason, what a pause or a suspended app does to a clock, has a working answer. The other half hasn't changed: nothing played here needed a flag, and the player hasn't asked for timed practice.

## Competitors

| Product | Version checked | Reached |
|---|---|---|
| Lichess Mobile | [0.33.1, 21 December 2026](https://apps.apple.com/au/app/id1662361230), source at [eb8ff7f](https://github.com/lichess-org/mobile/tree/eb8ff7ffd1907219973f9d62310a8a12789eda9a), 28 December | Source code, official page |
| Chess.com | [4.10.45, 20 December 2026](https://apps.apple.com/au/app/id329218549) | Official page, third party. Played on 18 December, signed out |
| Learn Chess with Dr. Wolf | [3.20.0, 18 December 2026](https://apps.apple.com/au/app/id1353041020) | Official page, user reviews |
| Noctie | [1.18.0, 12 November 2026](https://apps.apple.com/au/app/id6444289077) | Official page |
| Chessiverse | Web, 29 December 2026 | **Played** as a guest at 393×852 |
| Chessable | [3.0.6, 24 November 2026](https://apps.apple.com/au/app/id1523279049) | Official page |
| Shredder, HIARCS | [Shredder](https://www.shredderchess.com/mobile/shredder-chess-iphone.html), [HIARCS](https://www.hiarcs.com/iphone-chess.html), pages read 29 December | Official page. HIARCS's describes a 2011 version and Shredder's asks for iOS 8 or later, so both are weak evidence for today |

None was dropped or added.

### Chessiverse, played

Chromium at 393×852, touch, as a guest, cookies declined. The site needs a connection.

- **A computer game.** Black against [Maitha, 797](https://chessiverse.com/play-guest?bot=mheir), Black's moves from Stockfish at depth 4. Won in 25. The replies came within a second. Afterwards the coach's review of that game asks for a free account. NeutroChess gives its report with no account.
- **The same finished game, imported.** The Priya game above, pasted into [Analysis](https://chessiverse.com/analysis), opened complete with its mate. NeutroChess refuses a game like it.
- **The same move, explained.** Move Review on 14.Bxf6, without an account: "14.Bxf6 keeps the pressure and the lead, but 15.Qa3+ forced checkmate in three" (the 15 is its slip for 14), then "after 14...Qb4 you can play 15.Qxb4+, and after 15...Be7 you finish with 16.Rd8#". The mate was added to the move list as a side line, and the board stepped through it.
- **A side line in the review.** The line opens beside the game, and the game's own moves stay listed in grey.
- **An ending, played out.** King and pawn against king from [Endgame Practice](https://chessiverse.com/chess-endgame-practice), against a bot, to the queening move in seven. The promotion itself didn't register under automation, so the mate wasn't played.

### By claim

| Claim | Label and source |
|---|---|
| Lichess Mobile bundles 316 practice exercises that work offline: 99 mates (25 of them basic mates by piece, the rest patterns), 137 tactics and 80 pawn and rook endings, each played out against the engine to a goal | **Source code**, [practice.json](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/assets/practice.json) and [practice_repository.dart](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/lib/src/model/practice/practice_repository.dart#L20-L25), counted by script |
| Lichess Mobile opens a finished offline game or a solved puzzle on an analysis board | **Source code**, [offline game](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/lib/src/view/offline_computer/offline_computer_game_screen.dart#L393-L407), [puzzle](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/lib/src/view/puzzle/puzzle_screen.dart#L685) |
| Lichess Mobile's practice mode gives a verdict and the best move, with no reason in words | **Source code**, [verdict text](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/lib/src/view/offline_computer/offline_computer_game_screen.dart#L595-L690) |
| Maia 1500 ships in Lichess Mobile. Other ratings from 1100 to 2200 are downloaded | **Source code**, [opponent_level.dart](https://github.com/lichess-org/mobile/blob/eb8ff7ffd1907219973f9d62310a8a12789eda9a/lib/src/model/engine/opponent_level.dart#L54-L87) |
| Chess.com's Game Review offers Best and Retry on a flagged move | **Official page**, [help](https://support.chess.com/en/articles/8584089-how-does-game-review-work), seen only as quoted in a search result |
| Chess.com's coach explains every move in review and guides a game move by move | **Official page**, [App Store](https://apps.apple.com/au/app/id329218549) |
| Chess.com gives free members about one full review a day and one Coach game a month | **Third party**, [review limits](https://trychessgoat.com/improve/free-game-review/), [coach](https://mychessplan.com/chess-com-play-coach-mode-honest-review-adult-improvers-2026/). Sources disagree on Gold |
| Chess.com plays offline against the computer, with a clock | **Official page**, [App Store](https://apps.apple.com/au/app/id329218549) |
| Chess.com has endgame drills with Learn, Practice and Challenge | **Official page**, [help](https://support.chess.com/en/articles/8708978-how-do-i-practice-endgames), seen only as quoted in a search result |
| Dr. Wolf talks aloud, explains good and bad moves on both sides, has over 50 lessons and brings mistakes back. Coaching is free for three games | **Official page**, [App Store](https://apps.apple.com/au/app/id1353041020) |
| Dr. Wolf's review doesn't always say why the better move is better | **Third party**, App Store review, 11 October 2026, v3.16.0: "it would be much more helpful if he could also explain why that move is better" |
| Dr. Wolf's praise can be empty | **Third party**, App Store review, 23 November 2026, v3.19.0: "simply told me my moves were great" |
| Noctie calls a move Great when it is "a strong and non-obvious move" | **Official page**, [move feedback](https://noctie.ai/instant-move-feedback/) |
| Noctie has 25 levels, endings to play out and puzzles from your games, and needs a connection and a subscription | **Official page**, [App Store](https://apps.apple.com/au/app/id6444289077), [site](https://noctie.ai/) |
| Chessiverse's Guided Play has a blunder guard before the move lands, comments on both sides and four steps of hint | **Official page**, [Guided Play](https://chessiverse.com/guided-play). Needs an account, not played |
| Chessiverse charts accuracy by month and by phase once five games are reviewed | **Official page**, [AI coach](https://chessiverse.com/ai-chess-coach) |
| Chessable has over 1,000 courses with spaced repetition. Offline is part of PRO | **Official page**, [App Store](https://apps.apple.com/au/app/id1523279049) |
| Shredder and HIARCS warn about a mistake, rate your play and work offline | **Official page**, links above |
| WebKit exempts Home Screen apps from the seven-day limit, and may grant them persistent storage | **Official page**, [tracking prevention](https://webkit.org/tracking-prevention/), [storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/) |
| Lichess Mobile and Chess.com keep progress in an account | **Not verified** here beyond their sign-in pages |

## Trying to disprove the top five

README, DECISIONS, DECISIONS-HISTORY and `src/` were searched for the feature, or for the reason it's missing.

| Rank | Searched for | Found |
|---:|---|---|
| 1 | A reason to call captures great | The opposite. DECISIONS (Categories and accuracy) says obvious captures and evasions are excluded, and `classify()` says "too obvious to praise". The live path never passes it the information. Survives |
| 2 | Reasons or lines in the review | DECISIONS rejects adding explanations to Move feedback, because existing games stay as they are. That is about play, not the review. [#93](https://github.com/strikeadeal/neutrochess/pull/93) added a reason to Try again, and it falls short on a mate. Survives |
| 3 | Moving pieces in a review | Set positions left out "variations" without a reason of their own. Play here is the nearest thing, and it leaves the review. Survives |
| 4 | An endgame course, basic mates, opposition, Lucena | None. DECISIONS-HISTORY calls a line's FEN "the hook for middlegame and endgame courses later", so it was expected. Dr. Ofori trades into endings but teaches nothing. Survives |
| 5 | Backup, restore, export, storage | One-game PGN only. README says storage is separate. **This search changed the finding:** the app already asks for persistent storage, so Safari clearing it is unlikely. Survives, lower than first thought |

## Bugs

Separate from what is missing. All in build 8626fbd.

1. **Great move for obvious captures** (rank 1). Steps: [the label that changes](#4-the-label-that-changes). Cause: `analyse()` fills `info[i]` only if move `i` has already been played when position `i`'s score arrives ([app.js](https://github.com/strikeadeal/neutrochess/blob/8626fbd/src/app.js#L345)). In a live game it hasn't. `scored()` and `habits.js` work it out properly, so the label changes on reopening. The same gap means Brilliant can't be given live: read in the source and shown by the script, not seen in play.
2. **A reason that has nothing to do with the mate** (rank 2). Steps: play the Priya game, or reach its position after 13...Bf6, play 14.Bxf6, finish, review 14.Bxf6, Try again, play Qa3+. Expected: the mate. Seen: "Qxc7 is no longer possible."
3. **Stale advice** (quick win). Steps: play Bea until she has only a king, then make any quiet move. Seen: "Keep in mind: start each turn by looking for anything of mine you can take."
4. **"You" cut to "Y."** (quick win). Steps: 28 px text, solve a Try again. Seen: [capture](captures/393-large-09-try-mate-solved.jpg).

## Scores

F, C and E as set in [METHOD.md](METHOD.md#scoring), committed before these.

| Rank | Item | F | C | E | Severity | Effort | Risk | Priority | Moved by a rule |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | Live praise is wrong | 3 | 3 | 1 | 9.0 | 1 | 1 | 9.0 | |
| 2 | Review doesn't say why | 4 | 3 | 1 | 12.0 | 2 | 2 | 6.0 | |
| 3 | Can't try a move in a review | 3 | 3 | 1 | 9.0 | 2 | 2 | 4.5 | |
| 4 | Endings: no teaching, no help | 2 | 4 | 1 | 8.0 | 3 | 1 | 4.0 | |
| 5 | No backup | 1 | 4 | 0.7 | 2.8 | 2 | 3 | 1.1 | Up from joint last: permanent loss |
| 6 | No view of improvement | 2 | 2 | 0.7 | 2.8 | 2 | 1 | 1.9 | |
| 7 | Can't review a game from elsewhere | 2 | 2 | 0.7 | 2.8 | 2 | 1 | 1.9 | Tied with 6. Whether the player plays elsewhere is the bigger guess |
| 8 | Two rating scales | 3 | 1 | 1 | 3.0 | 2 | 2 | 1.5 | |
| 9 | Opponents put pieces in front of pawns | 4 | 1 | 0.7 | 2.8 | 2 | 3 | 1.1 | |

Tried with E set to 1 throughout, ranks 1 to 4 don't move. With F for endings raised to 3, rank 4 draws level with rank 2 and passes rank 3.
