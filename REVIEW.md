# What makes the opponents feel unlike people · 21 December 2026

[Reviewed build aea88a9](https://github.com/strikeadeal/neutrochess/tree/aea88a9) · [18 December review](https://github.com/strikeadeal/neutrochess/blob/aea88a9/REVIEW.md) · [Method](review/2026-12-opponents/METHOD.md) · [Play log](review/2026-12-opponents/PLAYLOG.md) · [Results](review/2026-12-opponents/RESULTS.txt)

**The opponents make about the right number of mistakes up to Priya, but the wrong ones.** They pass up moves anyone would see, such as taking back a queen, then find something no person would think of. Priya takes back a piece 65% of the time. Players rated 800–999 do it 90% of the time in the same positions. Lowering the noise doesn't fix that: it mostly makes her stronger.

Based on 46 games by hand through the app, 4,634 through the shipped engine and 3,315 by people on Lichess. "People" below means Lichess rapid players in the band that holds the opponent's label, answering the same positions. Ranges in brackets are 95% intervals. The reviewer is an AI, not a player of any rating.

## The ranked list

Worst first: how badly it breaks the feeling, times how often it is met. **App** marks a flaw from the app around the opponent, not its moves.

| Rank | Flaw | Who | Headline figure | Effort | Risk |
|---:|---|---|---|---|---|
| 1 | [Passes up the obvious move](#1-passes-up-the-obvious-move) | All but Neutro, worst Pip to Priya | Priya takes back 65% (61–68), people 90% (88–92) | Medium | Medium |
| 2 | [Plays moves out of nowhere](#2-plays-moves-out-of-nowhere) | All but Neutro, worst Pip to Priya | Priya 3.1 a game, people 0.4 (of 3,534 moves) | High | Medium |
| 3 | [Can't finish a won game](#3-cant-finish-a-won-game) | All but Neutro | Priya pushes a pawn nobody can stop 16% (12–21), people 41% (35–48) | Medium | Medium |
| 4 | [Every reply takes the same half second](#4-every-reply-takes-the-same-half-second) · App | All | Spread within a game 0.17–0.22 of the average, people 0.84–1.26 | Low | Low |
| 5 | [Never resigns](#5-never-resigns) · App | Tomasz up | 0 of 33 lost games for Aiko, people 56% (41–71) | Medium | Medium |
| 6 | [Too few mistakes for the label](#6-too-few-mistakes-for-the-label) | Tomasz up | Tomasz 5.0% (4–6), people 11.5% (10–13) | Medium | High |
| 7 | [Can't be told apart by their moves](#7-cant-be-told-apart-by-their-moves) | Most, Rosa and Dr. Ofori above all | About 300 games to tell Femi from Margit | High | Medium |
| 8 | [Promotes to a knight, bishop or rook](#8-promotes-to-a-knight-bishop-or-rook) | All but Neutro | Priya 30% (21–42), people 1% (0–6) | Low | Low |
| 9 | [Puts pieces in front of pawns](#9-puts-pieces-in-front-of-pawns) | Pip to Priya | Priya 0.28 in 40 moves (0.22–0.35), people 0.06 (0.04–0.10) | Low | Medium |
| 10 | [Hardly ever castles](#10-hardly-ever-castles) | Pip, Rosa, Marco | Rosa 25% (22–28), people 52% (45–59) | Low | Low |
| 11 | [The report can't show the opponent's rating](#11-the-report-cant-show-the-opponents-rating) · App | Pip to Priya, Emil | Lowest range starts at 950 | Low | Low |

**If only one thing is built,** build rank 1. Rank 8 is the quick win.

## The flaws

### 1. Passes up the obvious move

**Who and how often.** Everyone but Neutro. How often each one takes back a piece just captured, in positions from people's games:

| Opponent | Takes back | People | Takes a free piece | People | Ignores the obvious | People |
|---|---:|---:|---:|---:|---:|---:|
| Pip* | 24% (18–31) of 148 | 80% (73–85) | 21% | 60% | 52% of 205 | 12% |
| Rosa | 41% (33–49) of 148 | 80% (73–85) | 37% | 60% | 42% of 205 | 12% |
| Marco | 57% (53–61) of 563 | 91% (88–93) | 50% | 73% | 34% of 200 | 9% |
| Priya | 65% (61–68) of 710 | 90% (88–92) | 56% | 72% | 34% of 310 | 8% |
| Tomasz | 78% (75–80) of 878 | 91% (89–93) | 69% | 79% | 25% of 322 | 4% |
| Femi | 78% (75–80) of 1,011 | 93% (92–95) | 68% | 81% | 27% of 355 | 6% |
| Margit | 82% (80–85) of 1,011 | 93% (92–95) | 73% | 81% | 23% of 355 | 6% |
| Joon | 82% (79–84) of 1,171 | 95% (93–96) | 74% | 83% | 24% of 495 | 5% |
| Aiko | 83% (80–85) of 1,171 | 95% (93–96) | 74% | 83% | 23% of 495 | 5% |
| Ines | 86% (84–88) of 1,297 | 94% (92–95) | 78% | 85% | 22% of 526 | 5% |
| Dr. Ofori | 86% (84–88) of 1,359 | 93% (92–95) | 77% | 84% | 22% of 662 | 5% |
| Emil | 88% (86–89) of 1,396 | 93% (92–94) | 75% | 81% | 21% of 644 | 6% |

\*Against 400–599, the lowest band there is. "Ignores the obvious" means another move where Maia-2, a model of human play, gives one move 90% or more. In her own full games Priya ignores it 46% of the time.

**It isn't harmless.** The referee puts the cost at 15 points of winning chance or more in 35% (22–51) of the 37 times Priya didn't take back. People in those same positions lost that much 8% of the time.

**From the games.**

- [Priya, game 17](review/2026-12-opponents/priya-no-recapture.jpg): White's rook has just taken her queen on g6, next to her king. She played 28…Kg8. `8/1b4pk/2nB2Rp/P7/8/8/PP1R1PPP/6K1 b`. Asked 200 times she took it 56 times.
- Rosa, game 4: after 6.dxc6 she played 6…Qd3, and 7.cxd3 won the queen. She took the pawn back 33 times in 200. `r1bqkbnr/1pp2ppp/2P1p3/1p6/8/5N2/PPPP1PPP/RNBQ1RK1 b kq`
- Marco, game 22: after 9…Bxe3 he played 10.Qe1, not 10.fxe3. That turned a level game into one five pawns worse. He took back 130 times in 200. `r1bq1rk1/ppp2p2/2np1n1p/4p1p1/4P3/1BPPbN2/PP3PPP/RN1Q1RK1 w`

**Cause, confirmed.** `softmaxPick` in [src/engine.js](src/engine.js) picks among Stockfish's scores and nothing else. When a position is already good or bad, several quiet moves score close to the capture, so they are picked nearly as often. In game 17 the raw scores ran from −529 to −664 at a temperature of 120. The app never asks which move catches the eye.

Tunnel vision isn't the cause. Priya's moves miss the capture about as often without it. Over 150 of the same games, where people took back 93%:

| Priya with | Takes back | Mistakes, 100 games |
|---|---:|---:|
| Shipped settings | 65% (60–71) | 13.3% (12–15) |
| No tunnel vision | 67% (61–72) | not measured |
| Temperature 40 | 75% (69–80) | not measured |
| Both | 74% (68–78) | 5.6% (5–6) |
| A 300 cp head start for taking back (scratch copy) | **83% (79–87)** | 12.0% (11–13) |

People in those 100 games made 15.9% (15–17). So turning the noise down more than halves her mistakes and still leaves her not taking back. A head start for the obvious move closes about two thirds of the gap and barely changes how often she slips. What it does to her results wasn't measured.

**Impact:** highest. It turns up in most games against the weaker opponents, and it was the first thing noticed by hand. **Effort:** medium. **Risk:** medium, because each level needs its results checked. **Direction:** [brief 1](#1--take-the-obvious-move).

### 2. Plays moves out of nowhere

**Who and how often.** Moves that Maia-2 gives under 0.5% at that rating, over 80 people's games:

| Opponent | Out of nowhere | People | Per side, per game |
|---|---:|---:|---:|
| Pip* | 37% of 3,009 | 7.3% | 7.0 against 1.4 |
| Rosa | 21% of 3,009 | 7.3% | 3.9 against 1.4 |
| Marco | 18% of 2,404 | 3.5% | 2.7 against 0.5 |
| Priya | 14% of 3,534 | 1.9% | 3.1 against 0.4 |
| Tomasz, Femi, Margit | 10–12% of about 3,000 | 2.0–2.2% | 1.9–2.2 against 0.4 |
| Joon, Aiko | 8–9% of 4,411 | 1.5% | 2.3–2.5 against 0.4 |
| Ines, Dr. Ofori, Emil | 7–8% of 4,349–5,589 | 1.2–1.4% | 2.1–2.6 against 0.3–0.5 |

Every interval is within two points, clear of the people's. From Ines up some of these are strong moves people miss, so the share there overstates the flaw. How much isn't measured.

**What a person would do.** Something with a visible reason: develop, attack, defend, take. The opponents' quiet moves often have none.

**From the games.**

- Marco, game 12, a knight up with a pawn running: 48…b5, 50…Kf6, 52…Kf7, 56…Kf8, 61…Ne8, 62…Kg8, 63…Kf8. Of his 104 scored moves, 27 were out of nowhere.
- Priya, game 17: 11…f6 opens her own king, then 12.e5 Bb4 puts the bishop in front of the c-pawn. Winning chance went from 37% to 19%, then from 25% to 6%. `r1bqk2r/p1ppb1p1/2n2p1p/1N2P3/8/2P2N2/PP3PPP/R1BQR1K1 b kq`
- Tomasz, game 27: 9.Ne5 where 9.Bxc4 simply takes the pawn. Maia gives Bxc4 96%. `r1bq1rk1/pp1nbppp/2p1pn2/8/2pP4/P1N1PN2/1PQ2PPP/R1B1KB1R w KQ`

**Cause, confirmed for the choice, suspected for the share.** The same `softmaxPick`. At depth 1 to 3 many quiet moves score within the temperature of the best, and each gets a fair chance whether or not it has a point. No setting separates how much of this comes from the shallow search and how much from the temperature.

**Impact:** high. Harder to put into words than rank 1, but met every game. **Effort:** high. **Risk:** medium. **Direction:** [brief 2](#2--give-quiet-moves-a-reason).

### 3. Can't finish a won game

**Who and how often.** All but Neutro. Three signs:

| Opponent | Pushes a pawn nobody can stop | People | Moves from five pawns up to mate, against itself |
|---|---:|---:|---:|
| Pip | 5% (2–13) of 77 | 42% (31–53) | 50.5, only 7 of 40 games got there |
| Rosa | 12% (6–21) of 77 | 42% (31–53) | 47.5 |
| Marco | 13% (9–18) of 198 | 53% (46–60) | 44.5 |
| Priya | 16% (12–21) of 240 | 41% (35–48) | 45.5 |
| Tomasz | 34% (27–42) of 144 | 60% (52–67) | 36.5 |
| Femi | 25% (20–31) of 211 | 46% (40–53) | 35.5 |
| Margit | 25% (19–31) of 211 | 46% (40–53) | 30.5 |
| Joon | 36% (29–43) of 189 | 57% (49–63) | 27.5 |
| Aiko | 42% (35–49) of 189 | 57% (49–63) | 27.5 |
| Ines | 41% (34–49) of 166 | 54% (46–61) | 30.5 |
| Dr. Ofori | 40% (31–50) of 92 | 67% (57–76) | 26.5 |
| Emil | 38% (30–45) of 157 | 66% (59–73) | 32.5 |

People below 1200 took a median of 10.5 to 15.5 moves when they went on to mate. That leaves out the games that ended in a resignation, so the gap looks wider than it is. Aiko's and Ines's intervals for the pawn just meet the people's.

**They pass up mate for a slower mate.** Against herself Aiko mated in one 60% (56–64) of 585 times. Every miss the referee judged (20 of 20) kept a forced mate. Among people rated 1000–1199, 10 of 16 misses did. On people's positions, which are less one-sided, the opponents mate in one as often as people from Rosa up, so the miss itself isn't the flaw. Playing around is.

**From the games.**

- [Marco, game 12](review/2026-12-opponents/marco-wont-push.jpg): 58…Nb2 and 59…Nc4, with a pawn two squares from queening and White's king too far away. He pushed it 17 times in 200 at move 58, never in the game, and lost it. `5k2/8/8/3p1p1p/2nP1P1P/p4K1P/8/8 b`
- Aiko, against herself: with 51…g1=Q mate on the board she played 51…Bf3+ 64 times in 200. `6k1/6p1/2b2n1P/pp6/PP6/4b3/5rp1/3K4 b`

**Cause, confirmed for the mates, suspected for the rest.** `softmaxPick` limits every score to ±1,500, so mate in one, mate in nine and a queen up all tie. With the limit lifted in a scratch copy, Aiko mated in one 72% (61–81) of 78 times. Marco's knight and king moves scored within 90 of pushing the pawn, too close for a temperature of 160 to tell apart.

**Impact:** high. It turns the end of a lost game into waiting. **Effort:** medium. **Risk:** medium: Pip and Rosa should still let a win slip. **Direction:** [brief 3](#3--finish-the-game).

### 4. Every reply takes the same half second

**App.** All thirteen. Timed over the 46 games in the app:

| | Median once out of the opening | Spread within a game (sd over average) |
|---|---:|---:|
| Pip, Rosa, Marco | 0.64–0.68 s | 0.17–0.22 |
| Priya, Tomasz | 0.57–0.60 s | 0.21 |
| Femi, Margit, Joon, Aiko | 0.42–0.49 s | 0.19–0.21 |
| Ines, Dr. Ofori, Emil | 0.29–0.41 s | 0.19–0.20 |
| Neutro | 1.49 s | 0.36 |
| People, every band | 6–8 s | 0.84–1.26 |

People take 2–3 s to take back, 6–8 s on other moves, and over 20 s on one move in ten. They play against a clock, so compare the shape, not the length. The better the opponent, the faster it answers, which is backwards.

**From the games.** Ines, game 5: 26.Qxd4, a queen offer that forces mate, in 0.3 s. Dr. Ofori: a tenth of the replies came within 0.09 s.

**Cause, confirmed.** `maybeEngineMove` in [src/app.js](src/app.js) waits `thinkMs × (0.7 to 1.3)`, whatever the position. `thinkMs` falls from 700 for Pip to 300 for Neutro.

**Impact:** high. It's there on every move, though a quick opponent is also pleasant. **Effort:** low. **Risk:** low if capped. **Direction:** pick the wait from the position, after the search and never by searching longer. Quick for a forced move, taking back and known openings. Longer, now and then, when the best moves score close or the player has just done something unexpected. Keep today's average. Cap it at about 2.5 s, so the phone never feels slow.

### 5. Never resigns

**App.** No opponent ever resigns. From five pawns down the opponents went on to lose without resigning in all 316 judged games against themselves (0 of 33 for Aiko, 0–10%). People in that spot resigned:

| Rating | Lost games where the loser resigned |
|---|---:|
| 400–599 | 35% (24–47) of 63 |
| 800–999 | 41% (29–53) of 59 |
| 1000–1199 | 41% (28–56) of 46 |
| 1400–1599 | 56% (41–71) of 39 |
| 1900–2099 | 76% (62–86) of 46 |

They held on for a median of 3.5 to 9 moves first. Up to Marco, playing on fits a beginner. From Tomasz up it starts to feel wrong, and for Dr. Ofori and Emil it's plainly out of character. Priya is on the line.

**From the games.** Against themselves, 88% of Aiko's games ended in mate, 92% of Priya's and 95% of Tomasz's. Among people it was 27% at 1400–1599. By hand, all seven of the reviewer's wins had to be played out to mate, Rosa's in game 38 with a queen and knight against a bishop.

**Cause, confirmed.** [src/app.js](src/app.js) only ever calls `resign` for a person at the board.

**Not a flaw: draw offers.** People agree a draw in 0–1% of games in every band.

**Impact:** medium. Met in every game won against these opponents. **Effort:** medium. **Risk:** medium: a resignation has to count as a win in Records and Story, and the player should still get to mate sometimes. **Direction:** from Tomasz up, resign on some games only, after several moves in a row far behind, never with a mate for the player in sight in the next move or two. The result `resign` already exists, so old saves can stay as they are. Test that against the previous release before relying on it.

### 6. Too few mistakes for the label

**Who and how often.** Moves that lose 15 points of winning chance or more, from the same positions:

| Opponent (label) | Mistakes | People in the band |
|---|---:|---:|
| Pip (200) | 26.7% (25–28) of 2,613 | 16.1% (15–18), 400–599 |
| Rosa (400) | 16.5% (15–18) of 2,613 | 16.1% (15–18) |
| Marco (600) | 15.6% (14–18) of 1,252 | 15.1% (13–17) |
| Priya (800) | 13.3% (12–15) of 3,114 | 15.9% (15–17) |
| Tomasz (1100) | **5.0% (4–6)** of 1,836 | 11.5% (10–13) |
| Femi (1200) | 4.4% (4–5) of 1,907 | 9.5% (8–11) |
| Margit (1300) | 3.4% (3–4) of 1,907 | 9.5% (8–11) |
| Joon (1400) | 4.4% (4–5) of 2,759 | 9.6% (9–11) |
| Aiko (1500) | 3.8% (3–5) of 2,759 | 9.6% (9–11) |
| Ines (1750) | 2.5% (2–3) of 2,722 | 7.6% (7–9) |
| Dr. Ofori (2000) | 2.7% (2–3) of 3,328 | 6.9% (6–8) |
| Emil (2250) | 1.4% (1–2) of 3,880 | 5.1% (4–6) |

Pip to Priya fit their labels. Then there is a cliff: Tomasz makes no more mistakes than people rated 1650–1849 (6.0% (5–7) against 7.6% (7–9) in their positions). A player who beats Priya meets someone who almost never slips. The [18 December review](https://github.com/strikeadeal/neutrochess/blob/aea88a9/REVIEW.md#what-to-protect) saw the same step in matches: Tomasz scored 95.3% against Priya.

**From the games.** Tomasz lost none of his five games to the reviewer, whose play was careless. That is feel, not a measurement. In bulk, his searched moves are mistakes 3.7% of the time and his tunnel vision ones 28%, so his few slips are wild and the rest is clean.

**Cause, suspected.** Priya searches two moves deep and Tomasz three, with his temperature cut from 120 to 75 and tunnel vision from 13% to 6%, all at one step.

**What's uncertain.** The referee is Stockfish and so are the opponents, which flatters them. Lichess ratings also run higher than FIDE at club level. Neither can be sized here, and no opponent has a rating from games against people. The step between Priya and Tomasz doesn't depend on either.

**Impact:** medium, high for a player stuck between Priya and Tomasz. **Effort:** medium. **Risk:** high: strength, Story's ladder and records all lean on it. **Direction:** don't retune for this alone. Do ranks 1 to 3 first, since each makes the opponents stronger, and pay for them with mistakes people make: missing a quiet threat or a long diagonal. Then judge the step again. Leave the labels until there are results against people.

### 7. Can't be told apart by their moves

**Who and how often.** Games needed to tell two opponents apart, estimated from 200 games each, using king-side moves, trades, castling, captures and pawn moves:

| Pair | Best clue | Games |
|---|---|---:|
| Femi and Tomasz | Moves near the king | about 155 |
| Femi and Margit | Moves near the king | about 300 |
| Femi with and without a style | Moves near the king | about 450 |
| Aiko and Joon | Castling by move 15 | about 520 |
| Rosa and Marco | Moves near the king | about 37 |
| People 800–999 and 1650–1849 | Castling by move 15 | about 22 |

- **Rosa** "trades whenever possible", but takes 17% (13–21) of 316 even trades. People take 21% (17–25), and Priya takes more than she does.
- **Dr. Ofori**, "endgame specialist", isn't better there than his neighbours. His average loss in endgames is 1.0 point against 2.9 before, Ines 1.2 against 3.1, Emil 0.8 against 2.3.
- **Marco, Femi and Aiko** have a lean towards the king, and still attack it less than people do in the same positions (Marco 17% of moves, people 21%).

What does set them apart is the opening. Femi's King's Gambit felt like her blurb, and so did Joon's main lines.

**From the games.** Tomasz, "patient and positional", opened game 1 with 4.Qh5 and mated on f7. Marco, who "attacks early", traded queens and parked a knight on a8 in game 12. Femi, "gives a pawn to get at your king", went Qe2 and back to d1 in game 32.

**Cause, confirmed.** The lean is at most 40 cp × (aggression − 1), which is 28 for Marco, against a temperature of 160. Rosa, Priya, Joon, Dr. Ofori, Ines and Emil have no style at all in [src/opponents.js](src/opponents.js).

**Impact:** medium. A player who meets one opponent at a time may not notice. **Effort:** high. **Risk:** medium. **Direction:** one habit each, strong enough to see within a few games. Rosa takes every even trade. Dr. Ofori heads for endgames when ahead. Marco throws pawns at a castled king. Prove it with `tell` under 25 games. Changing Rosa's blurb is the cheap alternative.

### 8. Promotes to a knight, bishop or rook

**Who and how often.** All but Neutro. Not found by hand, only in bulk: promotions to something other than a queen, in people's positions, where people do it 1–7% of the time.

| Opponent | Share | Opponent | Share |
|---|---:|---|---:|
| Pip | 53% (32–73) of 19 | Margit | 16% (9–28) of 56 |
| Rosa | 35% (19–55) of 23 | Joon | 20% (12–30) of 71 |
| Marco | 33% (21–47) of 46 | Aiko | 10% (5–19) of 72 |
| Priya | 30% (21–42) of 70 | Ines | 23% (15–34) of 77 |
| Tomasz | 12% (6–24) of 50 | Dr. Ofori | 17% (9–28) of 59 |
| Femi | 18% (10–29) of 61 | Emil | 16% (9–26) of 69 |

The intervals for Aiko and Tomasz overlap the people's here, and Ines's just meets it. Against themselves all three clear it: 17% (13–21) for Aiko, 23% (19–28) for Ines and 26% for Tomasz.

**From the games.** [Femi, checked in the app](review/2026-12-opponents/femi-promotes-to-knight.jpg): 39.exf8=N, with a queen on offer. Six tries in the app gave three knights, two rooks and one queen. In 200 tries: rook 76, queen 54, knight 44, bishop 26. `2k2r2/pp1nP2p/8/2p4p/6p1/6P1/PP4K1/8 w`

**Cause, confirmed.** When the new piece will be taken back at once, all four promotions score the same and `softmaxPick` rolls a die.

**Impact:** medium. Rare, but unmistakable. **Effort:** low. **Risk:** low. **Direction:** drop the other three unless one scores well above the queen, as it does when it mates or avoids stalemate. A rule of a few lines, with a unit test.

### 9. Puts pieces in front of pawns

**Who and how often.** Moves that put a piece where a pawn takes it, per 40 moves, in people's positions (Poisson intervals on the counts):

| Opponent | Per 40 moves | People |
|---|---:|---:|
| Pip | 1.16 (0.92–1.44) | 0.27 (0.16–0.42) |
| Rosa | 0.70 (0.52–0.92) | 0.27 (0.16–0.42) |
| Marco | 0.38 (0.30–0.47) | 0.15 (0.10–0.21) |
| Priya | 0.28 (0.22–0.35) | 0.06 (0.04–0.10) |

From Tomasz up it's 0.05–0.07 against 0.02–0.04, too rare to matter. People lose pieces mostly by forgetting one that is already attacked.

**From the games.** Rosa, game 4: 6…Qd3 in front of the c-pawn and 17…Be4 in front of the d-pawn. Between them 11…Ra3 went in front of a bishop. Pip, game 3: 5…Qg5 and, when it wasn't taken, 6…Qf4. Priya, game 17: 12…Bb4 in front of the c-pawn.

**Cause, confirmed.** `play` judges tunnel vision moves by a look one move deep that doesn't see the piece taken back below Tomasz. Priya's tunnel vision moves are mistakes 43% (38–48) of the time, her searched ones 9%. Searched moves at Pip's and Rosa's depth of one add to it.

**Impact:** medium. Charming from Pip, odd from Priya. **Effort:** low. **Risk:** medium, since it's most of what keeps them weak. **Direction:** keep the slips and change their kind. Let tunnel vision see a pawn that takes, and miss the piece left hanging elsewhere. Leave Pip as he is.

### 10. Hardly ever castles

**Who and how often.** Castled at any point, 400 games each: Pip 7% (5–9), Rosa 25% (22–28), Marco 36% (33–40). People: 52% (45–59) at 400–599 and 52% (49–56) at 600–799. Priya up match people, 57% against 59%. These games are against themselves, not from people's positions.

**From the games.** Rosa walked her king about in the opening of game 36. Pip's went to f6 in game 3 and was mated.

**Cause, suspected.** At depth 1 or 2, castling scores no better than a dozen other quiet moves.

**Impact:** low. It suits Pip and can pass for style in Marco. **Effort:** low. **Risk:** low. **Direction:** include castling among the moves with a reason in [brief 2](#2--give-quiet-moves-a-reason). No separate work.

### 11. The report can't show the opponent's rating

**App.** After a game with Pip, "Rated 200" at the table, the report reads [950 to 1850](review/2026-12-opponents/report-pip.jpg). The lowest range starts at 950 and the highest ends at 2100, so Pip, Rosa, Marco and Priya (200–800) and Emil (2250) can never be inside one. By the referee's scores, over 80 sides each (60 for Emil), Pip would get 950–1850 71% of the time and Emil 1450–2100 70%. Those scores come from another engine, so the split is approximate. The floor and ceiling are exact.

**From the games.** Games 23 and 38, Rosa (400): "950 to 1850" for her too.

**Cause, confirmed.** The three ranges in [src/rating.js](src/rating.js) were fitted on people's games, and the report already warns that "Computer play may differ".

**Impact:** low, and only after the game. It does tell the player that the badge and the report disagree. **Effort:** low. **Risk:** low. **Direction:** leave the opponent's range out of games against the computer and keep the player's.

## Opponent by opponent

| Opponent | Feels human | Gives it away first |
|---|---|---|
| **Pip** | Marches the a-pawn home and gives up a bishop for a check. | Doesn't take back a piece three times in four. |
| **Rosa** | Grabs pawns, walks her king about and plays on to mate a queen down. | Puts the queen where a pawn takes it. Doesn't love trades. |
| **Marco** | Makes mistakes at the rate of a 600. | Shuffles his king while a pawn waits to queen. |
| **Priya** | Takes a loose bishop at once, and her strength fits her label. | Leaves a rook next to her king after it takes her queen. |
| **Tomasz** | Finds a back-rank mate when it's there. | Slips no more than people 600 points above him, then plays Qh5. |
| **Femi** | Plays the King's Gambit and means it. | Promotes to a knight. After the opening the gambler is gone. |
| **Margit** | Wins a piece and keeps everything covered. | Drifts once she's ahead: a check on d1, then straight back. |
| **Joon** | Knows his lines and punished 1.g4 in nine moves. | The same careful half second for every move, booked or not. |
| **Aiko** | Forked a rook with two queen checks. | Plays a slower mate over mate in one, and never resigns. |
| **Ines** | Trades queens when ahead and mates on the back rank. | Offers her queen for a forced mate in 0.3 s. |
| **Dr. Ofori** | Punishes loose pieces calmly. | 3…Bd6 in front of his own d-pawn (37 times in 200), and no special endgame. |
| **Emil** | Wins a piece with a knight check and never looks lost. | Answers in 0.29 s, with too few slips for any person. |
| **Neutro** | Isn't meant to. A robot that plays like one. | Nothing. Two games by hand and four in bulk showed no flaw. It thinks longest and repeats moves against itself, which suits it. |

Small samples by hand: two to five games each.

## What already feels human

Protect these when fixing the list.

- **Openings.** From Marco up, 39 to 49 different first five plies in 400 games each (Emil 44 in 230). Rosa has 146, and Pip hardly repeats one. The handover to the engine is no worse than the moves after it.
- **Mistakes that follow difficulty.** Priya slips 6% of the time when the choice doesn't matter and up to 41% when it does. People run from 8% to 42%.
- **Priya's, Rosa's and Marco's strength** for their labels. Any fix to ranks 1–3 has to keep it.
- **Beginners who play on.** Up to Marco, don't add resignation.
- **What they say.** The lines at the end of a game still sound like each of them.
- **Mate in one, missed by Pip.** He mates 11% (7–18) of the time, where people at 400–599 manage 29%. His blurb says so.
- **The fix for [a queen for a minor piece](DECISIONS-HISTORY.md)** (§39). It wasn't seen from Tomasz up in the games by hand.

## Leads

Each lead from the brief, and where it ended.

| Lead | Outcome |
|---|---|
| 1 · Dither when winning | **Ranked 3.** The probe holds: Aiko mated in one 60% (56–64) of 585 times against herself, close to the probe's 22 of 38. In people's positions she mates as often as they do (83% against 76%), so the flaw is playing around, not blindness. `calibrate.mjs tactics` still shows 100%, because its positions have no slower mate to choose. |
| 2 · Random mistakes | **Ranked 1, 2 and 9.** Which move is wrong isn't human. **Overruled:** unrelated to difficulty (see above), and no tilt. After a mistake the chance of another rises about as much as for people: Priya 22% from 12%, people 34% from 13%; Tomasz 12% from 5%, people 27% from 10%. |
| 3 · Timing | **Ranked 4.** Confirmed, and stronger opponents do answer faster. |
| 4 · Resigning and draws | **Resigning ranked 5.** The probe holds: 92% of Priya's games end in mate. **Draw offers overruled.** |
| 5 · Skin-deep characters | **Ranked 7.** Confirmed. |
| 6 · The join after the opening | **Overruled as its own flaw.** Average loss in the first four moves after it is no worse than later (Aiko 3.2 against 3.8, Dr. Ofori 2.8 against 3.1). Moves out of nowhere are as common (Priya 15.6%, then 15.9%). It stands out because the moves before it are so human. **Unusual openings** drew sensible replies in the few games tried by hand. Not tested in bulk. |
| 7 · Swings and labels | **Label ranked 6 and 11. Steadiness overruled as its own flaw.** Nearly all swing less than people, but only Joon's and Aiko's intervals clear them, and most of it follows from fewer mistakes. Priya's swing is about two thirds of people's (2.6 against 4.1 points), not half, and the intervals overlap. |

Also dropped: moving a piece back and forth, noted several times by hand. In the first 30 moves the opponents do it no more than people.

## What not to build

- **Less noise.** Lower temperature or no tunnel vision makes Priya far stronger (mistakes 13.3% to 5.6%) and still not human.
- **`Skill Level` or `UCI_Elo`.** Already rejected with reasons. Both also choose by score alone.
- **Always mating, always taking back.** People miss both. Aim for their rate, not 100%.
- **Longer searches to look thoughtful.** They change strength with the speed of the phone. Wait after the search.
- **Maia or a second engine in the app.** Another download, more memory and a second style to keep in step. Use it to measure, not to play.
- **Draw offers.** People hardly make them.
- **Bad days on purpose.** Not shown to be missing, and hard to tell from a bug.
- **New labels** without games against people.

## Checks for the installed iPhone 14 Pro

None of this review ran on the phone.

- [ ] Play Priya and trade queens. Count how often she takes back. Expect about two in three.
- [ ] Play Dr. Ofori for ten moves. Say whether the instant replies feel like a machine, and whether taking back should be faster than the rest.
- [ ] Get a queen up on Aiko. Note the move where a person would have resigned.
- [ ] Finish a game with Pip and open the report. Check whether "Rated 200" and "950 to 1850" read as a contradiction.
- [ ] Let someone who doesn't know the app play Rosa and Marco with the names covered. Ask which was which.

**Still open from 18 December:**

- [ ] Update from Pages, wait for installation, play Femi, force-close and reopen in flight mode. Check turn, one reply only, artwork and a complete report. Repeat while the coach is busy.
- [ ] From e4 e5 play Nf3 against Femi and Neutro with feedback off and on. Record first highlight, reply and verdict separately, cold and after ten moves. Check heat, skipped frames and whether a fast next move hides a judgement.
- [ ] Drag to an edge, cancel, castle and promote. Check finger clearance, cue timing, silent switch and mute. Tap during a two-player turn. Repeat with Reduce Motion.
- [ ] Use the largest Dynamic Type and VoiceOver. Check the Home shortcut, course action, fixed feedback strip, Jo's corrected move and return to Nf6. Hear the side, move and verdict once. Keep controls clear of both insets.
- [ ] Open Options → Home mid-game and tap the puzzle as Home enters. Check for doubled motion or a swallowed tap. Resume the game and confirm the position.
- [ ] Miss a puzzle, finish it, use a nudge on another and compare the rating, clean streak and daily run after relaunch. Reopen a finished game without replacing the active one.

## Build briefs

All three change `play` in [src/engine.js](src/engine.js) and need no new saved fields, no longer search and no second thread. Build them one at a time, in this order. Judge each by the people's rate, and hold strength level with `node tools/calibrate.mjs pair new:<level> old:<level> 400`: the new version should score 45–55%. Record the setting and result in DECISIONS.md. Neutro stays as it is.

### 1 · Take the obvious move

Give a move a head start before `softmaxPick`, the way the style lean already works: one for taking back on the square just captured on, a smaller one for taking a free piece. Skip tunnel vision when a piece has just been taken. Set the size per level, starting from the 300 cp tried here for Priya. Pay for it with more misses of quiet threats, so she doesn't get stronger. Do rank 8 in the same function, as its own change.

Keep Pip clumsy: aim him at half to two thirds, not 80%.

**Proof.** `node tools/opponent-review.mjs same priya <800-999 games>`, then `features`: takes back from 65% to at least 85% (people 90%, 88–92). Free pieces from 56% to 68% or more (people 72%, 70–74). `judge` on 100 games: mistakes between 12% and 17%. Repeat for each level against its band. `ask priya 200 "8/1b4pk/2nB2Rp/P7/8/8/PP1R1PPP/6K1 b - - 0 28"`: Kxg6 at least 150 times. The unit test plays that position with a fixed seed and fails on main.

### 2 · Give quiet moves a reason

Among the pool, favour moves a person can explain: develops a new piece, castles, attacks something, defends something attacked, moves a passed pawn. Mark down moves that undo the last one, walk the king with queens on, or go back to the first rank for nothing. Use a small table of points read from the board, with no extra search. Keep it well under the scores of real threats.

Do this after brief 1, which already removes some of these moves. Measure first how many are left.

**Proof.** `maia.py` on the same 80 games: Priya's out of nowhere from 14.0% to under 7% (people 1.9%), Rosa's from 21% to under 12% (7.3%), Aiko's from 8.4% to under 5% (1.5%). Castled ever for Rosa and Marco above 40% (people 52%). Mistakes and `pair` results unchanged. Reply time in the app within 5 ms of main, on two-CPU WebKit and labelled a proxy.

### 3 · Finish the game

Once clearly winning, choose by progress. Rank mates by length instead of flattening them at 1,500, with a limit that grows by level so Pip and Rosa still wander. Favour pushing a pawn nobody can stop, queening it, and trading pieces when ahead. Don't touch positions that aren't won.

**Proof.** `same`: Priya pushes the runner from 16% to 35% or more (people 41%, 35–48), Marco from 13% to 40% or more (53%, 46–60). `bots priya 400`, then `judge`: five pawns up to mate from a median 45.5 moves to under 25. Aiko's mate in one against herself from 60% to about 75% (people 76%, 69–82), not 100%. `pair` stays at 45–55%.

## Carried forward from 18 December

- **Quick win 3, partly open.** Home's row says "Daily puzzle", the Puzzles screen still "Puzzle of the day". At large text the pinned Courses action still needs checking for the opening's name.
- **Clocks (rank 9), deferred** in [#103](https://github.com/strikeadeal/neutrochess/pull/103). Rank 4 here doesn't need them.
- **Home transition.** The overlap seen on 16 December still wants a phone check, above.
- Ranks 1–8 are fixed. See the [old status table](https://github.com/strikeadeal/neutrochess/blob/aea88a9/REVIEW.md#implementation-status).

## What couldn't be checked

- **Below 400.** Lichess starts there, so Pip is measured against stronger people. Rosa's band has 115 games, not 400.
- **Human judgement below 1100.** Maia-2 treats everyone under 1100 alike.
- **Strength against people.** Neither the games by hand nor the referee gives an Elo.
- **The phone, Safari and touch.** Play and captures used Chromium on Linux at 393×852. WebKit wasn't available.
- **Whether a player feels these in this order.** The ranking is a judgement from one reviewer and the figures above. No person was asked.

## Implementation status

Ranks 1, 3, 4 and 8 are fixed. Add a row for each rank as it's fixed.

| Rank | Status | PR | Note |
|---|---|---|---|
| 1 | Fixed | [#108](https://github.com/strikeadeal/neutrochess/pull/108) | Priya takes back 91% of the time (65% before, people 90%). Taking back and free pieces get a head start in the choice. Wider choices elsewhere keep results level. Saves unchanged. |
| 3 | Fixed | [#108](https://github.com/strikeadeal/neutrochess/pull/108) | Priya, Marco and Tomasz finish sooner. Priya's 27.5 moves misses the target of 25, and Aiko's hasn't changed. Quicker mates count for more from Marco up, and a pawn nobody can stop gets pushed. Pip and Rosa still wander. Saves unchanged. |
| 4 | Fixed | [#108](https://github.com/strikeadeal/neutrochess/pull/108) | The wait follows the move, after the search, up to 2.5 s. How it feels needs the phone. Saves unchanged. |
| 8 | Fixed | [#108](https://github.com/strikeadeal/neutrochess/pull/108) | A queen, unless a lesser piece mates or avoids stalemate. Saves unchanged. |
