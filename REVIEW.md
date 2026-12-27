# Do the computer opponents play at their labelled ratings? · 24 December 2026

[Reviewed build 9558ad1](https://github.com/strikeadeal/neutrochess/tree/9558ad1) · [21 December review](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md) · [Method](review/2026-12-strength/METHOD.md) · [Results](review/2026-12-strength/RESULTS.txt) · [Commands](review/2026-12-strength/reproduce.sh)

**No. Tomasz is labelled 1100 and plays at about 1650 on Lichess rapid, which is roughly 1300 to 1400 on Chess.com rapid. He is too strong on both scales. The recent change ([#108](https://github.com/strikeadeal/neutrochess/pull/108)) isn't the cause.** It moved him by about 17 points (3 to 34), too little to feel and well under the 50 set in advance as the test. The label was wrong from the start: the original Tomasz already played at about 1540. A change on 11 December (§39) added about 80 of the points since.

The biggest jump in the line-up sits right below him. Priya to Tomasz is about 400 points, where the labels say 300. A player who breaks even with Priya scores about 9% against Tomasz.

**What to do:** weaken Tomasz, Femi, Margit and Joon so the steps are even ([brief 1](#1--even-steps-from-priya-to-aiko)), then relabel everyone on a named scale ([brief 2](#2--labels-that-name-their-scale)).

"Plays at 1100" means scoring 50% against people rated 1100. That definition, the scale (Lichess rapid) and the test for "too strong" were [written down before any result was read](review/2026-12-strength/METHOD.md#written-before-any-result-was-read). Ranges are 95% intervals unless marked. No games of the player's own were supplied, and no person played for this review.

## Every opponent

| Opponent | Label | Lichess rapid (range) | Chess.com rapid | Confidence | Change since before #108 |
|---|---:|---|---|---|---|
| Pip | 200 | about 730 (300–830) | 100–340\* | Low | −31 (−101 to 29) |
| Rosa | 400 | about 900 (730–980) | 320–520\* | Low | +21 (−37 to 71) |
| Marco | 600 | about 1030 (870–1110) | 480–660\* | Low | −40 (−81 to 5) |
| Priya | 800 | about 1250 (1130–1320) | 770–890\* | High | +12 (−7 to 34) |
| **Tomasz** | **1100** | **about 1650 (1570–1730)** | **1310–1400** | High | **+17 (3 to 34)** |
| Femi | 1200 | about 1790 (1670–1850) | 1490–1590 | High | +44 (21 to 64) |
| Margit | 1300 | about 1890 (1770–1970) | 1640–1740 | Medium | +11 (−19 to 50) |
| Joon | 1400 | about 1970 (1820–2050) | 1750–1840 | Medium | +17 (−16 to 51) |
| Aiko | 1500 | about 2050 (1900–2130) | 1850–1940 | Medium | +34 (−3 to 73) |
| Ines | 1750 | about 2200 (1960–2290) | 2030–2120\* | Medium | +31 (−37 to 92) |
| Dr. Ofori | 2000 | about 2300 (2030–2410) | 2160–2250\* | Low | +26 (−41 to 113) |
| Emil | 2250 | about 2530 (2180–2700) | 2400–2530\* | Low | −42 (−203 to 121) |
| Neutro | 2700 | not measured | | None | his moves didn't change |

- **The Lichess figure** is a fit of every game against maia1, maia5 and maia9 and against simulated people. **Its range** covers the 95% intervals of that fit and of method B below, plus 50 points either way for the uncertainty in those accounts' own ratings.
- **The Chess.com figure** is converted from two published tables that disagree, so it's an estimate of an estimate. An asterisk means it runs off the end of a table.
- **Below 800 the evidence is thin.** Pip, Rosa and Marco were measured mostly against simulated players, and the simulation treats everyone under 1100 alike.
- **Emil's figure is loosely held.** He lost only 2 of 1,200 games to the three networks. **Neutro wasn't measured:** nothing with a human rating comes near it.

**Two methods for Tomasz, and one cross-check:**

| How | Tomasz now | Before #108 |
|---|---:|---:|
| **A.** 3,000 games against the networks behind the Lichess accounts maia1, maia5 and maia9, whose ratings come from games with people | 1643 (1631–1654) | 1631 (1619–1644) |
| **B.** Where people lose as much per move as he does, in the same positions. Raw reading | 1750 (1709–1795) | 1763 (1714–1818) |
| **B**, set by the three networks' own readings | 1649 (1624–1677) | 1657 (1627–1690) |
| **C.** Games against simulated people | 1736 (1707–1764) | 1693 (1667–1713) |

B's raw reading was tested on the three networks, whose ratings are known. It gave 1513 for maia1 (1510), 1729 for maia5 (1620) and 1841 for maia9 (1715), so it reads up to 125 points high at the top. The raw reading uses no game results. The adjusted one borrows the same three ratings as A. Every version puts Tomasz more than 500 points above his label. The simulated people read highest, and weigh least in the fit.

The test set in advance was two methods more than 150 points above the label, and the whole range above it. **Everyone from Priya to Dr. Ofori is too strong by it** on Lichess rapid. Pip, Rosa and Marco pass on B's adjusted reading but not on its raw one, so for them it isn't settled. Emil's range reaches below his label.

**On the scale his label came from,** Stockfish's `UCI_Elo`, Tomasz scores 72% (±4) against 1320, 54% (±5) against 1500 and 44% (±5) against 1700. So he is about 1500 to 1650 there too.

## The steps

Each step was replayed on this build, 1,000 games each.

| Step | Label step | Measured step | Upper one's score against the lower |
|---|---:|---:|---:|
| Pip to Rosa | 200 | 170 | 89.8% ±1.4 |
| Rosa to Marco | 200 | 130 | 86.9% ±1.9 |
| Marco to Priya | 200 | 220 | 84.0% ±2.2 |
| **Priya to Tomasz** | **300** | **405** | **95.8% ±1.2** |
| Tomasz to Femi | 100 | 135 | 66.4% ±2.9 |
| Femi to Margit | 100 | 105 | 66.3% ±2.8 |
| Margit to Joon | 100 | 80 | 62.2% ±2.9 |
| Joon to Aiko | 100 | 80 | 66.6% ±2.7 |
| Aiko to Ines | 250 | 140 | 68.8% ±2.6 |
| Ines to Dr. Ofori | 250 | 105 | 66.0% ±2.8 |
| Dr. Ofori to Emil | 250 | 225 | 87.3% ±1.8 |

"Measured step" is the difference between the Lichess figures. Games between two opponents overstate what a person feels: 95.8% would be 540 points, against 405 measured against people-like players. The order is right everywhere.

## Findings

Worst first.

| Rank | Finding | Who | Headline figure | Effort | Risk |
|---:|---|---|---|---|---|
| 1 | [Far stronger than the label](#1-far-stronger-than-the-label) | Tomasz to Dr. Ofori | Tomasz about 1650, label 1100 | Medium | High |
| 2 | [A cliff between Priya and Tomasz](#2-a-cliff-between-priya-and-tomasz) | Priya, Tomasz | One player: 65% against Priya, 12% against Tomasz | Medium | High |
| 3 | [The labels name no scale, and the first one rested on ten games](#3-the-labels-name-no-scale) | All | 1–9 then, 45% (38–52) over 200 games now | Low | Low |
| 4 | [Small gains add up unseen](#4-small-gains-add-up-unseen) | Tomasz | +112 points (88 to 141) over three changes | Low | Low |

### 1. Far stronger than the label

**Evidence.** The table above. In the positions of people rated 1000–1199, Tomasz loses 15 points or more of winning chance on 5.6% (4.9–6.4) of moves, and those people on 11.2% (9.6–13.0). Against simulated players of about 1350 he scores 88% (±3).

From Tomasz to Dr. Ofori, every opponent is too strong on both scales. Priya and those below are above their labels on Lichess, but close to them on Chess.com. So part of the gap is a scale nobody named (rank 3), and part is real strength.

**What he doesn't do.** Mistakes per 100 moves in those people's positions:

| | Tomasz | People 1000–1199 |
|---|---:|---:|
| Misses the reply, further ahead than a simple capture | 2.5 (2.0–3.2) | 5.3 (4.5–6.2) |
| Misses a win further ahead | 1.8 (1.4–2.2) | 3.0 (2.4–3.6) |
| Leaves a free piece | 0.3 (0.1–0.4) | 1.3 (0.8–1.8) |
| Puts a piece where it's lost | 0.1 (0.0–0.2) | 0.7 (0.4–1.0) |
| Forgets a piece under attack | 0.9 (0.6–1.2) | 0.9 (0.6–1.3) |

Against people rated 1650–1849 the same list nearly matches. He isn't an odd 1100. He is close to a normal 1650.

**Cause, confirmed by trying it.** He looks three half-moves ahead with Stockfish's judgement and picks from its best four. Cutting his depth to two costs him about 75 points, and raising tunnel vision from 6% to 20% about 200. Raising the temperature from 90 to 170 costs only about 110, probably because #108's head start for the obvious move grows with it.

**Impact:** high. It is the complaint that started this review, and it holds for every opponent above him. **Effort:** medium. **Risk:** high, because Story, Bea's steps and Records lean on strength. **Direction:** [brief 1](#1--even-steps-from-priya-to-aiko).

### 2. A cliff between Priya and Tomasz

**Evidence.** The same simulated player meets both:

| Simulated player, measured strength | Against Priya | Against Tomasz |
|---|---:|---:|
| About 1170 | 39% ±5 | 4% ±2 |
| About 1350 | 65% ±4 | 12% ±3 |
| About 1380 | 67% ±4 | 14% ±3 |

So a person does meet the cliff, though it's smaller than the 95.8% between the two suggests. A player between about 1300 and 1550 has nobody to play.

**Impact:** high. In Story, Tomasz has to be beaten to go on. **Effort:** medium, in the same change as rank 1. **Risk:** high, as rank 1. **Direction:** [brief 1](#1--even-steps-from-priya-to-aiko).

### 3. The labels name no scale

**Evidence.** The app says "Rated 1100" and doesn't say on what. After the game its report gives a Lichess rapid range. Pip to Priya sit close to Chess.com rapid. Tomasz up fit no scale tested here.

The 1100 goes back to [§12](DECISIONS-HISTORY.md): Tomasz lost 9 of 10 games to Stockfish set to 1320, which read as 940, and the label split that and the ladder. The same Tomasz (101ea79) now scores 45.0% (±6.6) over 200 games against that setting. Ten games were too few, and later opponents were labelled from his.

**Impact:** medium. A correct number still misleads a player who thinks in the other scale. **Effort:** low. **Risk:** low. **Direction:** [brief 2](#2--labels-that-name-their-scale).

### 4. Small gains add up unseen

**Evidence.** Tomasz on each build, by the fit used in the main table:

| Build | Lichess rapid | Change |
|---|---:|---:|
| The original engine (101ea79) | 1543 (1519–1566) | |
| Stockfish, [§33](DECISIONS-HISTORY.md) (c0c7023) | 1558 (1540–1576) | +15 |
| He sees a recapture, [§39](DECISIONS-HISTORY.md) (babd7f6) | 1638 (1628–1649) | **+80** |
| Head starts, #108 (now) | 1656 (1646–1665) | +17 |

Each change was checked against the build before and passed: 30–70% was allowed until §39, 45–55% in #108. Nothing compared the result with the start, or with people. §39 gained the most and was made for a good reason, since he gave away his queen too often.

**Impact:** medium. The next retune can drift the same way. **Effort:** low: the tool now exists. **Risk:** low. **Direction:** [DECISIONS](DECISIONS.md#strength) asks for the check against rated networks from now on. No separate brief.

## Leads

| Lead | Outcome |
|---|---|
| 1 · #108 is the only recent change to how opponents choose moves | **Confirmed.** Between 395b21a and 9558ad1, `engine.js` changed only what `analyse` returns, the line kept by the parser, and two helpers moved to `chess.js`. Styles, levels and repertoire are the same. |
| 2 · #108's own check can't answer the complaint | **Confirmed.** 48.5% ±4.8 against his old self allows a shift of up to about 45 points and says nothing about people. Extended here to Tomasz, Femi and Aiko. |
| 3 · Tomasz's mistakes, 5.5% before and 5.9% now | **The rates are reproduced, the rise isn't.** The same 60 games gave 5.4% before and 5.4% now (−0.7 to +0.6). 120 games gave 5.8% and 5.6% (−0.6 to +0.4). People 11.2%. Resampled by game, the interval on 60 games is about twice as wide as the quick check's. See the table below for the others. |
| 4 · The mismatch is older than #108 | **Confirmed.** The original Tomasz already played at about 1543. |
| 5 · The labels were never measured against people, and errors could add up | **Confirmed**, ranks 3 and 4. |
| 6 · Priya to Tomasz is bigger than the label step | **Confirmed**, rank 2. A person meets a smaller cliff than the bots do, but still a cliff. |
| 7 · The scale matters | **Confirmed for Pip to Priya, overruled for Tomasz up.** No scale tested makes 1100 right for Tomasz. The clock is **unresolved**: the app has none, and people probably play better without one. |
| 8 · A stronger setting than the label says | **Overruled.** 77 checks in Computer, Story and Bea, new and reopened, all had the right name, rating and setting ([labels.mjs](review/2026-12-strength/labels.mjs)). Bea does move up after a win: from Tomasz's setting she goes to Femi's, and the badge says so. Playing without his style makes no difference (1654, against 1656). |

**What #108 did to mistakes,** in the same 120 games, two seeds each (Tomasz four):

| Opponent, positions of | Before | Now | Difference | People |
|---|---:|---:|---|---:|
| Priya, 800–999 | 12.3% | 13.3% | **+1.1 (0.0 to 2.1)** | 15.7% |
| Tomasz, 1000–1199 | 5.8% | 5.6% | −0.1 (−0.6 to 0.4) | 11.2% |
| Femi, 1200–1399 | 5.0% | 4.8% | −0.1 (−0.7 to 0.5) | 10.2% |
| Aiko, 1400–1599 | 3.6% | 3.7% | +0.1 (−0.2 to 0.5) | 9.8% |

So #108 made Priya slip slightly more and left the rest where they were. In games all four came out a little stronger, by 12 to 44 points, and only for Tomasz and Femi is that more than chance.

## How far the referee flatters the opponents

The opponents and the referee are both Stockfish. The same moves were judged again by Ethereal, an engine from another family:

| Average loss of winning chance per move, 60 games each | Stockfish says | Ethereal says |
|---|---:|---:|
| Tomasz, positions of 1000–1199 | 3.8, people 6.2 | 4.9, people 7.2 |
| Tomasz, positions of 1400–1599 | 4.8, people 5.1 | 5.9, people 6.1 |
| Tomasz, positions of 1650–1849 | 4.5, people 4.5 | 5.8, people 5.7 |
| **He loses as much as people of** | **1699 (1614–1846)** | **1655 (1574–1774)** |
| The network maia1 loses as much as people of | 1526 (1433–1623) | 1571 (1481–1676) |

So Stockfish flatters Tomasz by about 45 points, and by about 90 next to a player from outside the family. The intervals overlap, so this is an estimate. It is small beside a gap of 550.

Method A has no referee at all and lands in the same place.

## What to protect

- **#108's recaptures.** From Priya up, the opponents now take back about as often as people do. Any weaker setting has to keep that.
- **Priya and below.** Their strength suits Chess.com's labels, the steps between them are even enough, and their mistakes are close to people's. Don't retune them.
- **Tomasz's look at the recapture.** It made him stronger, but it stopped him giving away his queen (§39). Weaken him elsewhere.
- **The same strength on every phone.** Depth and nodes, never time.

## What not to build

- **Undoing #108.** It isn't the cause, and it would bring back opponents who ignore a free recapture.
- **`UCI_Elo` or `Skill Level`.** Still rejected. The floor of 1320 is no use to Priya, and both pick by score alone.
- **Relabelling only.** It would make the numbers honest and leave a 400-point hole that nobody fills.
- **Weakening only Tomasz.** It moves the cliff up to Femi.
- **More temperature alone.** Nearly doubling it costs Tomasz only about 110 points, and the 21 December review found that wide choice is what lets in moves with no reason.
- **Maia in the app.** Still a second engine and download. It is a yardstick, not an opponent.
- **An opponent that adapts to the player.** The label would mean nothing, and Records couldn't be compared.

## Check it on the iPhone 14 Pro

- [ ] Play **20 games against Tomasz**, colours alternating, in Computer with Move feedback, the evaluation bar and Takebacks off. Count a win as 1 and a draw as ½, and compare with the row for your own rapid rating:

| Your rating | If he plays as measured | If he played at 1100 | He is stronger than 1100 if you score |
|---|---:|---:|---:|
| Chess.com 1200 | 6 to 8 | 13 | 10 or less |
| Chess.com 1300 | 8 to 10 | 15 | 12 or less |
| Chess.com 1400 | 10 to 12 | 17 | 14 or less |
| Lichess 1300 | 2 | 15 | 8 or less |
| Lichess 1500 | 6 | 18 | 12 or less |

One result this size can still mislead: luck moves a 20-game score by about 2 points either way. Without a clock you may score a little more than the row says.

A score at or above the 1100 column would contradict this review. Between the last two columns, play ten more.

- [ ] Then play **10 against Priya**. A player who scores 6 or 7 against her should take only 1 or 2 from ten against Tomasz. If the two come out alike, the cliff isn't there for you.

A PGN of those games, with your rating and its site, would be the first evidence here from a real person without a clock.

## Build briefs

Two, in this order. Neither needs a new saved field.

### 1 · Even steps from Priya to Aiko

Weaken Tomasz, Femi, Margit and Joon in `LEVELS` and `MID_LEVELS` ([src/engine.js](src/engine.js)). Leave Pip to Priya, and Aiko up, alone.

| Opponent | Now | Target | Tested here | Settings tested |
|---|---:|---:|---|---|
| Priya | 1250 | same | | |
| Tomasz | 1650 | 1400–1450 | 1428 (1408–1446) | depth 2, top 5, temperature 120, tunnel vision 10%, still sees the recapture |
| Femi | 1790 | 1550–1600 | 1592 (1574–1611) | tunnel vision 9% |
| Margit | 1895 | 1725–1775 | 1742 (1723–1763) | tunnel vision 5%, sees the recapture, margin kept |
| Joon | 1970 | 1875–1925 | 1909 (1883–1935) | top 4 |
| Aiko | 2050 | same | | |

That makes every step 140 to 180 points, where now they run from 80 to 405. It also puts Tomasz at about 1000 to 1090 on Chess.com, close to the label he already has. The settings are a starting point, tried with `TUNE` only.

**The new Tomasz slips like the people he'd be matched with.** In positions from games rated 1200–1399 he loses 15 points or more on 9.4% (7.9–11.0) of moves, people 10.2% (8.6–11.9). He misses the reply further ahead as often as people rated 1400–1599 do (6.0 and 5.1 per 100 moves, intervals overlapping). He takes back 91% (87–94) of the time, people 92% (88–94), so #108's gain survives. One habit goes the wrong way: he forgets a piece under attack more than those people do (1.3 against 0.5), as he already does today (0.9). By method B he reads 1379 (1345–1407).

If they need moving: raising tunnel vision to 11% and temperature to 130 gave Tomasz 1376 (1349–1404), and tunnel vision at 3% gave Margit 1796 (1775–1816).

**Proof.**

- `node tools/strength.mjs match tomasz maia1 1000`, then maia5 and maia9, then `rate`: each opponent inside its target, with the whole interval inside 40 points of it. The same for the other three.
- `match` between neighbours, 1,000 games: 65–82% for every step from Priya to Aiko. In 400 games each the settings above gave 80%, 80%, 70%, 69% and 78%.
- `same`, then `opponent-review.mjs features`: Tomasz to Joon take back at least 88% of the time (people 92–94%).
- `same`, `score`, then `kinds`: more missed replies than now, and no more pieces put where they are lost than people do.
- `calibrate.mjs blunders`: a queen for a minor piece no more often than people of the target rating (§39's rule). Margit gets tunnel vision back, so check her most.
- Read Tomasz's opening moves by hand. His blurb says "patient and positional".

**Tests that pin today's settings.** With these settings in a scratch copy, 67 of 68 tests in the engine, story, coach, opponents and repertoire files pass, §39's queen for a minor piece among them. The one that fails is meant to: "normal play's eight levels are exactly as calibrated" in `test/story.test.mjs` pins Tomasz's numbers. Change it on purpose and say so in VERIFICATION. Femi, Margit and Joon have no such pin, so add one. `test/opponents.test.mjs` doesn't pin strength, but its reply times assume "a game's mix, as measured from Tomasz to Joon": measure that mix again.

**Effects.** Story keeps its order and rungs. Tomasz to Joon get easier, and Joon to Aiko gets harder: 140 points, up from 80. A ladder in progress and a finished one stay as they are. Bea plays the same levels and moves one opponent at a time, so a win at Priya's setting leads to a climb a player can make. Records keep their counts, and an old win over Tomasz was worth more than a new one. Say so in the release note, and don't reset or split Records. An older release opens the same saves at its own strength.

### 2 · Labels that name their scale

After brief 1, measure again and set `rating` in [src/opponents.js](src/opponents.js) from the results, rounded to 50, on **Lichess rapid**. With the settings above that is about: Pip 750, Rosa 900, Marco 1050, Priya 1250, Tomasz 1450, Femi 1600, Margit 1750, Joon 1900, Aiko 2050, Ines 2200, Dr. Ofori 2300, Emil 2500. Neutro has no measured rating, so show "Full strength" and keep a number above Emil's for sorting only.

Name the scale once where it helps: on the nameplate ("About 1450 · Lichess rapid") and in Records. The game report already does. Add a line in Help that Chess.com rapid runs lower, by about 450 points at Priya and 150 at Dr. Ofori.

Why Lichess: the report uses it, and it can be measured again after each change. Chess.com would suit players who think in it, but could only ever be a conversion.

**Proof.** Each label is inside its measured range. Labels climb from Pip to Neutro. The report's range and the badge name the same scale. `labels.mjs` still matches in every mode. Captures at default and 28 px text, because the longer nameplate has to fit.

**Tests that pin today's labels.** `test/story.test.mjs`: "the existing ten characters are unchanged" pins ten ratings, and "every opponent resolves" holds the added three between 1000 and 2000. In `test/e2e`, `home`, `story`, `added`, `coach`, `nav` and `design-review` check "Rated 1100" and similar text. `coach-old` checks a badge too, across a move from an older release. Change only what this build shows, never what the older release did.

**Effects.** No change to play. Saves store the opponent, not the rating, except the copied text of a PGN already exported. Records and Story show the new numbers next to old results. Tell the player once that the numbers moved because the scale changed, not the opponents.

## Carried forward

**From 21 December,** still open. Text and evidence are in [that review](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md).

| Rank there | Flaw | Now |
|---:|---|---|
| 2 | [Plays moves out of nowhere](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#2-plays-moves-out-of-nowhere) | Fixed by [#114](https://github.com/strikeadeal/neutrochess/pull/114) |
| 5 | [Never resigns](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#5-never-resigns) | Fixed by [#117](https://github.com/strikeadeal/neutrochess/pull/117) |
| 6 | [Too few mistakes for the label](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#6-too-few-mistakes-for-the-label) | Taken over by ranks 1 and 2 here. Its reading of 1650–1849 for Tomasz was right |
| 7 | [Can't be told apart by their moves](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#7-cant-be-told-apart-by-their-moves) | Fixed by [#116](https://github.com/strikeadeal/neutrochess/pull/116) |
| 9 | [Puts pieces in front of pawns](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#9-puts-pieces-in-front-of-pawns) | Open |
| 10 | [Hardly ever castles](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#10-hardly-ever-castles) | Fixed by [#114](https://github.com/strikeadeal/neutrochess/pull/114) |
| 11 | [The report can't show the opponent's rating](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#11-the-report-cant-show-the-opponents-rating) | Open. Brief 2 here removes the clash for Priya to Joon, not for Pip, Rosa or the strongest |

**From 18 December:** Home's row still says "Daily puzzle" where Puzzles says "Puzzle of the day" (read in `src/app.js` after [#111](https://github.com/strikeadeal/neutrochess/pull/111)), and clocks (rank 9 there) stay deferred in [#103](https://github.com/strikeadeal/neutrochess/pull/103).

**Phone checks still open.** From 21 December, all five: trade queens with Priya, Dr. Ofori's reply times, a queen up on Aiko, Pip's report, and telling Rosa from Marco. #108 changed how the first two play, so expect Priya to take back nine times in ten and replies that vary. From 18 December, [the five listed there](https://github.com/strikeadeal/neutrochess/blob/9558ad1/REVIEW.md#checks-for-the-installed-iphone-14-pro).

## What couldn't be checked

- **People at the board.** Every rating here comes through a model of people or their recorded games. The networks' ratings are real, but the networks aren't people.
- **Playing without a clock.** Not measured. It should make the opponents feel a little weaker than the table.
- **Chess.com.** Converted, never measured.
- **Pip, Rosa, Marco, Emil and Neutro** as marked under the table.
- **Whether the tested settings are fun.** They were measured in bulk, not played by hand.
- **The phone and Safari.** Nothing here ran on them. The engine and its limits are the same file.

## Implementation status

Add a row for each rank as it's fixed. The tables above are the build reviewed, not the current one.

| Rank | Status | PR | Note |
|---|---|---|---|
| 1 | Fixed | [#113](https://github.com/strikeadeal/neutrochess/pull/113) | Tomasz about 1420 and Femi, Margit and Joon weaker, then every label set from the measurement. No saved data changes |
| 2 | Fixed | [#113](https://github.com/strikeadeal/neutrochess/pull/113) | Tomasz scores 79.5% against Priya, down from 95.8%. Steps from Priya to Aiko score 69–80%. No saved data changes |
| 3 | Fixed | [#113](https://github.com/strikeadeal/neutrochess/pull/113) | Labels are on Chess.com rapid, converted from the measured Lichess rapid, and say so. The brief asked for Lichess; the owner chose Chess.com. Neutro shows Full strength. No saved data changes |
| 4 | Fixed | [#113](https://github.com/strikeadeal/neutrochess/pull/113) | The check in `tools/strength.mjs` was used on ranks 1 and 2. DECISIONS asks for it on every later change. No saved data changes |
| 21 December, rank 2 | Fixed | [#114](https://github.com/strikeadeal/neutrochess/pull/114) | Reasons in the move choice, paid for mostly with tunnel vision. Out of nowhere: Rosa 21% to 12%, Priya 14% to 7%, Aiko 8% to 5%, and lower at every level except Neutro's. Rosa and Marco slip a little more often than on main. No saved data changes |
| 21 December, rank 10 | Fixed | [#114](https://github.com/strikeadeal/neutrochess/pull/114) | Rosa castles in 59% of her games and Marco in 52%, up from 22% and 33%. Pip still seldom does. No saved data changes |
| 21 December, rank 7 | Fixed | [#116](https://github.com/strikeadeal/neutrochess/pull/116) | A habit each for eight opponents, and nameplates that say it. By the board alone, Rosa and Marco take 4 games to tell apart, Femi and Margit 11, Femi and Tomasz 13, Aiko and Joon 19. The review's figure for Femi and Margit was about 300. No saved data changes |
| 21 December, rank 5 | Fixed | [#117](https://github.com/strikeadeal/neutrochess/pull/117) | Priya and up give up some lost games: 25% of them for Femi to 57% for Dr. Ofori. Against an equal, 0 to 1.3% of those would have been saved, but against networks that finish badly, 14%. No saved data changes |
