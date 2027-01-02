# What NeutroChess still lacks against its competitors · 29 December 2026

[Reviewed build 8626fbd](https://github.com/strikeadeal/neutrochess/tree/8626fbd) · [24 December review](https://github.com/strikeadeal/neutrochess/blob/8626fbd/REVIEW.md) · [Method](review/2026-12-29-competitors/METHOD.md) · [Evidence and scores](review/2026-12-29-competitors/EVIDENCE.md) · [Script output](review/2026-12-29-competitors/RESULTS.txt)

**It wins on what it gives away with no connection, no account and no limits: opponents with measured strength, a coach who proves her reasons, a full report and openings that come back for review.** It loses after the game: the review names the better move but not why, won't let a different move be tried, and nothing in the app teaches an ending. **Fix the praise first: "Great move" is wrong about four times in five during play, which undermines the coach, the app's best feature.**

"The player" is the one person who uses the app. Every flow was played in WebKit at 393×852, not on the phone. The [method](review/2026-12-29-competitors/METHOD.md) was committed before anything was scored.

## Against the field

Labels say how each claim is known. **Played** and **source code** are first hand. Links and dates are in the [evidence](review/2026-12-29-competitors/EVIDENCE.md#competitors).

| Job | NeutroChess (played) | Best of the others | Who is ahead |
|---|---|---|---|
| Play offline, no account | Everything works, and a relaunch returns to the same move | Lichess Mobile: computer games, practice and saved puzzles (source code). Chess.com: computer games (official page). Noctie and Chessiverse need a connection (official pages) | **NeutroChess**, level with Lichess Mobile |
| Human-like opponents | Eleven, on Chess.com rapid's scale, with habits, and some resign | Noctie: 25 levels (official page). Chessiverse: over 1,000 bots (played one). Lichess Mobile: Maia 1500 built in, others to download (source code) | Level on quality as far as this could tell. Behind on choice, which isn't a problem here |
| Be coached while playing | Bea stops at a mistake with a proven reason and a hint, and lets you take it back. False praise, and silent in a won ending | Dr. Wolf and Chess.com's coach: every move, both sides, aloud (official pages). Lichess Mobile: verdict and best move, no reason (source code) | **NeutroChess** on tactics and price. Behind on praise and endings |
| Learn from a finished game | Free full report, graph, key moves and Try again. "e5 was better", and no more | Chessiverse: the reason in words, the mating line, and side lines on the board, as a guest (played). Lichess Mobile: an analysis board (source code) | **Behind** |
| Openings | Learn, drill, spaced review, traps, free offline | Chessable: over 1,000 courses, offline only with PRO (official page) | **NeutroChess** for its seven openings. Chessable on range |
| Middlegame and endings | Middlegame Principles. No endings | Lichess Mobile: 99 mates and 80 pawn and rook endings played against the engine, offline (source code). Chessiverse: endings against a bot (played) | **Behind** on endings |
| Puzzles | 3,067 offline, with themes, a rating and your own mistakes | Lichess Mobile and Chess.com: far more, and an analysis board afterwards (source code, 18 December review) | Level for daily use. Behind once a puzzle is solved |
| See improvement | A puzzle rating and lists | Shredder: an Elo after each game (official page). Chessiverse: accuracy by month (official page) | **Behind** |
| Two on one phone | Turns the board, keeps names, saves and reviews the game. No clock | Chess.com and Lichess offer it with a clock (18 December review) | Level without a clock |

## The ranked list, in fix order

| Rank | Deficiency | Type | Who does it better | Impact | Effort | Risk | Confidence |
|---:|---|---|---|---|---|---|---|
| 1 | [Live praise is wrong: obvious captures are "Great", and Brilliant can't be earned](#1-live-praise-is-wrong) | Bug | Noctie | High (9.0) | Small | Low | High |
| 2 | [The review says what was better, not why, and never shows the line](#2-the-review-doesnt-say-why) | Weaker | Chessiverse, Chess.com | High (12.0) | Medium | Medium | High |
| 3 | [No way to try your own move in a review or after a puzzle](#3-no-way-to-try-a-move-in-a-review) | Missing | Lichess Mobile, Chessiverse | High (9.0) | Medium | Medium | High |
| 4 | [Endings aren't taught, practised or coached](#4-endings-arent-taught) | Missing | Lichess Mobile | High (8.0) | Large | Low | High |
| 5 | [Everything is on one phone, with no backup](#5-no-backup) | Missing | Lichess, Chess.com (accounts) | Low (2.8), but permanent | Medium | High | Medium |
| 6 | [No view of improvement](#6-no-view-of-improvement) | Missing | Chessiverse, Shredder | Low (2.8) | Medium | Low | Medium |
| 7 | [A finished game from elsewhere can't be reviewed](#7-a-finished-game-from-elsewhere-cant-be-reviewed) | Missing | Chessiverse, Lichess Mobile | Low (2.8) | Medium | Low | Medium |
| 8 | [Two rating scales, and a range too wide to use](#8-two-rating-scales) | Weaker | Shredder | Low (3.0) | Medium | Medium | High |
| 9 | [Opponents put pieces in front of pawns](#9-opponents-put-pieces-in-front-of-pawns) | Weaker | Not compared | Low (2.8) | Medium | High | Medium |

Order is severity over effort and risk. Rank 1 goes ahead of rank 2 because it is a few lines, and because rank 2 would repeat the wrong labels in more places. Rank 3 follows rank 2 because both put a line on the review's board. Rank 5 is the one item moved by the permanent-loss rule: its score alone puts it joint last. The first four stay on top when every guess is taken as certain.

### 1. Live praise is wrong

**Evidence.** Bea called 7.bxc3, a plain recapture, ["Great move. You found the one that works."](review/2026-12-29-competitors/captures/393-16-bea-great-recapture.jpg) All four Great moves in that game were captures. With Move feedback on, a recapture counts as [Great in the report](review/2026-12-29-competitors/captures/393-27-report-before-relaunch.jpg) and as [Best after a relaunch](review/2026-12-29-competitors/captures/393-28-report-after-relaunch.jpg). On 570 people's games, 71% to 85% of live Great moves are false: 1.0 to 1.4 per player per game below 1200. Players who move before the check finishes see fewer.

The app means to leave these out. [DECISIONS](DECISIONS.md#review) and the code both say so. In a live game the check never learns that the move was a capture or an escape from check, or that it gave up a piece.

**Why it matters.** It touches every game with Bea, and any game with Move feedback or the Evaluation bar on. Praise is how a player learns what to repeat, and her result card carries it into "Done well". Noctie keeps Great for "a strong and non-obvious move" (official page).

**Direction.** Give the live check the same facts the reopened game has. No new rule or wording. [Brief 1](#1--praise-that-means-it).

### 2. The review doesn't say why

**Evidence.** Hanging a bishop on move 3 gets ["Blunder. e5 was better."](review/2026-12-29-competitors/captures/393-06-review-key.jpg) Missing a mate gets ["Missed mate in 3. Qa3+ was better."](review/2026-12-29-competitors/captures/393-08-missed-mate.jpg) and the mate is never shown. In Try again the right answer gets ["Qxc7 is no longer possible"](review/2026-12-29-competitors/captures/393-09-try-mate-solved.jpg), about a recapture. That is where [#93](https://github.com/strikeadeal/neutrochess/pull/93), the fix for 18 December's rank 1, falls short.

Given the same game and move, Chessiverse named the forced mate, spelled out both replies and played it on the board (played, as a guest).

**Why it matters.** Every finished game ends here. The player learns that they went wrong and has to work out why alone. The reasons already exist: run on this game, Bea's code says ["My pawn can take your bishop on c4 for nothing"](review/2026-12-29-competitors/RESULTS.txt). It is used only in her own games.

**Direction.** Use her proven reasons and the engine's line in every review, in a neutral voice, and stay quiet where nothing is proven. [Brief 2](#2--say-why-and-show-the-line).

### 3. No way to try a move in a review

**Evidence.** [Tapping a piece in a review does nothing](review/2026-12-29-competitors/captures/393-07-review-tap-piece.jpg). Try again takes one move, only at a confirmed mistake. [Play here](review/2026-12-29-competitors/captures/393-10-play-here.jpg) starts a new saved game against the opponent, and getting back to the same spot took 12 taps. A [solved puzzle](review/2026-12-29-competitors/captures/393-38-puzzle-solved.jpg) is the same: no other move can be tried.

Lichess Mobile opens an analysis board after an offline game or a puzzle (source code). Chessiverse steps through side lines in the review (played).

**Why it matters.** "But what if I'd taken with the knight?" is the natural question after "e5 was better", and the app has the engine to answer it.

**Direction.** Move pieces from any reviewed position, ask for a verdict, and one tap back to the game. Nothing saved. [Brief 3](#3--try-a-line-in-a-review).

### 4. Endings aren't taught

**Evidence.** There are no endgame lessons. 83% of the endgame puzzles are tactics or mates with few pieces, and none has a bare king to mate. With queen and rook against [her bare king](review/2026-12-29-competitors/captures/393-22-bea-bare-king.jpg), Bea called 39 aimless moves Excellent and one Best, gave no plan and no warning of the fifty-move rule, and [the win became a draw](review/2026-12-29-competitors/captures/393-25-bea-result.jpg). The moves were aimless on purpose. A player who knows this mate wouldn't meet it.

Lichess Mobile has basic mates, opposition, key squares and rook endings, each played to the end against the engine, offline (source code).

**Why it matters.** In people's games from 400 to 1199, 10% to 19% reach an ending. Those are timed games. Untimed games against opponents who mostly don't resign should reach more, which is an inference. A won game that slips to a draw is the dearest mistake there is, and nothing here teaches the cure.

**Direction.** Two parts. First, let Bea speak when a win isn't getting closer, and warn as fifty moves approach. Then a short Endings course on the Principles frame: king and queen, king and rook, king and pawn, and one rook ending, each played out against the engine rather than one move at a time. Start with five to eight positions.

### 5. No backup

**Evidence.** Games, courses, puzzle rating and Story live in the installed app's storage. The only way out is one game's PGN. The app does already ask Safari to keep its storage, and WebKit exempts Home Screen apps from its seven-day limit (official page), so quiet clearing is unlikely. What's left is a lost, replaced or reset phone, or a deleted icon.

**Why it matters.** It gets worse the longer the app is used, and it can't be undone. No loss was seen. It sits above ranks 6 to 8, which were seen, only because the loss would be permanent. Whether an iPhone backup already carries this data isn't known: phone check 4 could drop this rank.

**Direction.** One file holding every save, through the share sheet, and a restore that merges by id as two tabs already do. Refuse a file from a newer version. No server.

### 6. No view of improvement

**Evidence.** [Records](review/2026-12-29-competitors/captures/393-52-records-after.jpg) has totals and today's puzzle rating. Nothing says whether either is better than last month, and the game list doesn't show accuracy.

**Why it matters.** Daily practice with no sign of progress is easy to drop. How much that weighs for this player is a guess.

**Direction.** The puzzle rating over time can be worked out from saves the app already has, because each first try is dated. Start there, and add accuracy to the game rows. Only the last 50 games are kept, so accuracy over months would need a small new save. DECISIONS rejected a trend for habits because the counts are too small. That reason doesn't cover a rating built from hundreds of tries.

### 7. A finished game from elsewhere can't be reviewed

**Evidence.** Pasting a game that ended in mate gives ["It's already over there: checkmate."](review/2026-12-29-competitors/captures/393-48-import-finished.jpg) One that ended by resignation can only be [played on](review/2026-12-29-competitors/captures/393-49-import-resigned.jpg) from its last move. Chessiverse opened the same kind of file complete (played).

**Why it matters.** Only if the player also plays elsewhere, which isn't known. If they do, this app's free, unlimited report beats Chess.com's daily limit (third party). Phone check 5 settles it.

**Direction.** "Review this game" beside "Play from here", opening the normal report. It shouldn't count in Records.

### 8. Two rating scales

**Evidence.** Tomasz is "About 1050 · Chess.com rapid" on his card and ["950 to 1850"](review/2026-12-29-competitors/captures/393-51-report-tomasz.jpg) under "Lichess rapid estimate" in the report. About explains the two scales. The report doesn't. This takes in 21 December's [rank 11](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#11-the-report-cant-show-the-opponents-rating), still open: the ranges can't fit the weakest or strongest opponents.

**Why it matters.** The one number meant to describe the player's own strength can't be compared with the opponent they just beat. It confuses, but costs no lesson.

**Direction.** Give the opponent's known label in place of an estimate, and put the player's range on Chess.com rapid with the tables the labels use. Say it is converted.

### 9. Opponents put pieces in front of pawns

**Evidence.** Carried forward unchanged from 21 December's [rank 9](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#9-puts-pieces-in-front-of-pawns). Not measured again after #114, #116 and #117, and not compared with a competitor.

**Why it matters.** It makes openings look slightly unlike a person's. Every game runs through this code, so it goes last.

**Direction.** As in that review. Measure it again on today's build first.

## Quick wins

Small, safe and separate. Any of them can go with the next change to its screen.

- **One name for the daily puzzle.** Home says "Daily puzzle", Puzzles says "Puzzle of the day".
- **Drop stale advice.** Bea's "Keep in mind: … anything of mine you can take" shouldn't show when [she has only a king](review/2026-12-29-competitors/captures/393-22-bea-bare-king.jpg).
- **Say the scales differ** in one line of the report, until rank 8 is done.
- **"You" is cut to ["Y."](review/2026-12-29-competitors/captures/393-large-09-try-mate-solved.jpg)** in Try again at 28 px text.
- **Middlegame Principles, last board.** It asks for checks until mate and ends after one move. Change the words.

## Gaps to accept

- **Clocks: [the deferral](DECISIONS.md#clocks) stands.** Lichess Mobile did add one for offline computer games on 11 September 2026 (source code). It pauses when the app is left, saves the time, starts untimed and turns off while coaching. That answers how to build it, not whether this player wants it. **Reopen it** if the player wants a clock in three of the next ten games (check 7).
- **Learning the rules.** The player picks opponents by Chess.com rating, so almost certainly knows them. A guest learning on this phone would change that.
- **A coach who speaks.** Dr. Wolf and Chess.com do it. Nothing here suggests the player wants sound, and Bea's text is short.
- **Maia, or hundreds of bots.** Eleven measured opponents cover 200 to 2200 and beyond. A Maia network means a large download and a second engine.
- **Coaching every move on both sides.** Bea speaks when there is something to prove. One Dr. Wolf user complained of being told only that the moves were great (third party).
- **Chat with the coach, online play, accounts and sync.** They need a server.
- **Thousands of courses, timed puzzle runs, a board editor.** Nice to have. Nobody was stopped by their absence here.

## What to protect

- Offline relaunch into the same game, on the same move.
- The whole report, free, with no account and no daily limit. Chessiverse asked a guest to sign up at exactly that point (played).
- Bea's rule: say only what the board proves, and admit when there's no clear reason.
- Bea's stop: a hint first, the answer only when asked.
- Learn, drill, then spaced review for openings.
- Opponents whose strength was measured, on a named scale.
- Asking before a game in progress is replaced.
- Two players on one phone, which showed no fault.

## Checks for the iPhone 14 Pro

VERIFICATION.md had 206 open boxes and none ticked. These are the ones that could change this ranking, most first.

1. Finish five games as usual and open each review. Count how often you wanted to know why, and how often you wanted to try another move. This settles ranks 2 and 3, and which goes first.
2. Play three games with Bea at your normal speed. Count the "Great move" labels on plain recaptures. None would push rank 1 down.
3. Start from a won king and rook ending and finish it against Dr. Ofori. If mate comes easily, rank 4 drops.
4. Look at whether an iPhone backup carries the app's data. **Don't delete the icon to find out: that may erase everything.** The safe test is the next time you change or restore a phone.
5. Think of the last ten games you played on any app. If any were elsewhere and you wanted them checked, rank 7 moves above rank 6.
6. After a month, ask whether you looked for your rating or accuracy over time. If not, rank 6 drops.
7. Over ten games, note each time you wanted a clock. Three or more reopens the deferral.
8. Play 20 games against Tomasz and 10 against Priya, colours alternating, aids off. Someone about his level should score near half against Tomasz. Far from that, the labels come back above rank 8.
9. Time Bea's verdict from your move. Over about two seconds, speed joins the list.
10. At your largest text size, play ten moves with Bea and review one game. Any cut or covered words join the list.

## Build briefs

One change per PR. Follow [AGENTS.md](AGENTS.md). Read the named DECISIONS sections first.

### 1 · Praise that means it

**Goal.** A move gets the same label during play as when the game is opened again.

**Cause.** `analyse()` in `src/app.js` fills `a.info[i]` only if move `i` has been played when position `i`'s score arrives. In a live game it hasn't, and `classify()` in `src/review.js` falls back to `{}`. `scored()` and `src/habits.js` work it out from the moves and are right.

**Do.** Fill the missing `info` from the game's moves, in one place that every live label goes through. Clear it for a move taken back. Leave `classify()`'s rules, thresholds and wording alone.

**Proof.**

- 1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 dxc4 5.e4 Bb4 6.Bg5 Bxc3+ 7.bxc3, Move feedback on, waiting for the check before each move: no Great. Fails on main.
- The same with Bea: her line on 7.bxc3 isn't "You found the one that works".
- For one full game, live labels equal the labels after a relaunch, move by move.
- A sound sacrifice is Brilliant during play. Légal's mate, 5.Nxe5, is already in `test/review.test.mjs`.
- Take a move back and play another: the new move's label is its own.

**Effects.** No saved data changes. Accuracy doesn't move. What Bea already said in finished games stays as saved. Fewer moves will be called great, which is the point.

**Read.** DECISIONS: Categories and accuracy, The coach.

### 2 · Say why, and show the line

**Goal.** Every flagged move in a review can say why it was wrong and play the line that proves it, in any game against the computer or between two players.

**Use what exists.** `explain()` in `src/explain.js` returns the reason, the better move's point, the line and the arrows. `coachSays()` shows how to call it. A single search at the shown position supplies the line when a game is reopened, so nothing new needs saving.

**Do.**

- On a flagged move, show the short reason after the label. Where there's none, keep today's words.
- **Show line** steps the board through it and returns to the same move.
- Neutral voice. Bea says "my pawn": the review must name the side or the opponent, and read correctly for Black, two players and imported positions.
- In Try again, when the answer is a forced mate, show the mate. Never give a reason about a recapture there.

**Keep.** Bea's own wording in her games. The hint-first order of Try again: no answer before it's asked for. The board's size at 28 px text.

**Proof.** The Priya game in the [evidence](review/2026-12-29-competitors/EVIDENCE.md#1-computer-game). 3.Bc4 says the pawn takes the bishop for nothing. 14.Bxf6 plays Qa3+ Qb4 Qxb4+ Be7 Rd8#. 13.Rad1, which has no clear reason, claims none. Every reason names only pieces and squares on the board: extend `test/explain.test.mjs`. The line still works offline after a relaunch. Stepping away stops the search.

**Effects.** No saved data changes. One short search per opened move, so measure the tap with two CPUs against main.

**Read.** DECISIONS: Review and its Try again entries, The coach. It rejected adding explanations to Move feedback during play. That stands.

### 3 · Try a line in a review

**Goal.** From any position in a review or a finished puzzle, play moves for both sides, see what the engine thinks, and return with one tap.

**Do.**

- Tapping a piece in a review picks it up. The first move starts a side line and the panel says so, with **Back to game** always in view.
- Undo takes back one side-line move. After the last, the review is where it was.
- The engine's score and best move come only on request.
- After a solved or failed puzzle, the same thing.
- **Play here** stays, and works from the side line.

**Keep.** The game, its result, Records, practice and the report never see a side line. It isn't saved: closing the app drops it. Try again and courses behave as now. One line at a time, no branches or notes.

**Proof.** After 3…dxc4 in the Priya game, play three moves, go back, and compare the stored game byte for byte. Resign, checkmate, promotion and a set position each allow a side line. The engine's late answer for a dropped line is ignored. VoiceOver hears "Side line" and "Back to game". Bars and board keep their places at 28 px.

**Effects.** No saved data changes. `computeLegal()` and `shownPly()` are shared by every mode, so run the full suites and play each mode once.

**Depends on** brief 2 for showing a line on the review's board. It can go first if check 1 says so, at more cost.

## Carried forward

| From | Item | Now |
|---|---|---|
| 24 December, ranks 1 to 4 | Even steps and labels | Fixed by [#113](https://github.com/strikeadeal/neutrochess/pull/113) |
| 21 December, rank 9 | Pieces in front of pawns | Open, rank 9 here |
| 21 December, rank 11 | The report can't show the opponent's rating | Open, part of rank 8 here |
| 18 December | "Daily puzzle" and "Puzzle of the day" | Open, a quick win here |
| 18 December, rank 9 | Clocks | Deferred again, see [Gaps to accept](#gaps-to-accept) |
| 18, 21 and 24 December | Phone checks | Still open. 24 December's is check 8 here. The rest are in the [21 December](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#checks-for-the-installed-iphone-14-pro) and [24 December](https://github.com/strikeadeal/neutrochess/blob/8626fbd/REVIEW.md#carried-forward) reviews |

## What couldn't be verified

- **The phone.** Nothing ran on an iPhone, in Safari or with VoiceOver. The browser was WebKitGTK, not the WebKit build the tests use.
- **Any iOS app.** None was run. Lichess Mobile was read as source. Dr. Wolf, Noctie, Chessable, Shredder and HIARCS were read from their own pages.
- **Chess.com and Lichess today.** Both blocked this machine, so what was played there dates from 18 December, signed out. Chess.com's help pages were seen only as search results quote them.
- **Coaching side by side.** Dr. Wolf, Play Coach and Chessiverse's Guided Play need an account or a purchase. Bea is compared with what their makers and users say, not with a game.
- **HIARCS and Shredder now.** Their pages describe old versions.
- **What this player does.** How often they reach endings, play elsewhere, want a clock or look for progress is inferred. The app keeps no usage data.
- **Data loss.** Not seen, and what an iPhone backup keeps isn't known.
- **Opponents' strength.** Not measured again.

## Implementation status

Add a row for each rank as it's fixed. The tables above are the build reviewed, not the current one.

| Rank | Status | PR | Note |
|---|---|---|---|
| 1 · Live praise is wrong | Fixed | [#119](https://github.com/strikeadeal/neutrochess/pull/119) | A live label uses the same facts as a reopened game's. A plain recapture is Best move, and a sacrifice that works is Brilliant as it's played. No saved data changes. |
| 2 · The review doesn't say why | Fixed | [#120](https://github.com/strikeadeal/neutrochess/pull/120) | A flagged move with a proven reason says it, for either side, and Show line plays it. Try again shows the mate you found. 13.Rad1 gets a reason after all: 13.Nxa8 won a rook. No saved data changes. |
| 4 · Endings aren't taught | Fixed | [#121](https://github.com/strikeadeal/neutrochess/pull/121) | Courses has seven endings, each played out against the engine, with a review schedule. Bea says how to finish against a bare king, speaks when a win stands still and counts down to the fifty-move draw. An ending in progress is saved at schema 9; a coached game gains one optional field. |
| 5 · No backup | Fixed | [#125](https://github.com/strikeadeal/neutrochess/pull/125) | Home → Settings saves every save in one text file through the share sheet, and restores it by adding to what's there. Newer and damaged files are refused. Settings gains one optional field; no stored format changes. Phone check 4 is still open. |
