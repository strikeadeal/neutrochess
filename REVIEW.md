# NeutroChess: play review

Reviewed 29 November 2026 against build `84d34e07c0`. Review only: no game code was changed. Screenshots are in [`review/play/`](review/play/), which doesn't ship (Pages deploys only `dist/`).

## Summary

- **The game is solid.** I played five games through the interface only (about 130 of my own moves) at three phone sizes, in both views and three themes, with touch, the VoiceOver path and reduced motion. Every move I meant to make landed. Resume after a kill mid-search, offline relaunch and the update flow all worked. The app logged no errors or warnings in normal play; the only console errors came from two offline navigations the test harness broke (G5).
- **The biggest gap is learning: the game never says *why*.** Illegal taps are silently ignored. Hints are a bare arrow. Undo gives no reason. En passant looks like a quiet move. A stalemate with 14 different mates-in-one available ended with "A tie! I'll take it." and no explanation. After a loss there's no way to find where it went wrong.
- **Recommended order:**
  1. **Post-game review** that marks blunders and shows the better move. This is README "Next" #3, moved to the top.
  2. **"Say why" feedback** during play.
  3. **A small fix pack** for the seven defects found (§4).

  Ready-to-use briefs for all three are in §7.
- **On the README "Next" list:** I'd re-rank it as review → import / play-from-position → puzzles → pass-and-play → time controls → 3D captures tray → haptics (parked). No exclusion is re-opened; the evidence for each is in §2.3.
- **Testing limit:** this was Playwright WebKit on Linux at iPhone sizes, not an iPhone or the Simulator. §6 lists what still needs a real device.

---

## How I played

| | |
|---|---|
| **Browser** | Playwright WebKit (Playwright 1.63, WebKit build 2359) on Linux. iPhone viewports with `isMobile` and touch: SE 375×667, standard 393×852, Pro Max 430×932, with the safe-area insets the app's `?debugsafe=` supports. |
| **Input** | Taps were real touch events where a person would put a finger: on a piece's drawn body, or a square's centre. Drags used the mouse pointer, because Playwright has no touch-move. The VoiceOver path focused the square buttons and activated them, as a VoiceOver double-tap does. |
| **What I didn't use** | No `window.__nc`, no test hooks and no engine. I didn't use the greedy mover, and Hint only when testing Hint. I chose every move myself. |
| **Scoresheet** | My scoresheet replayed the move list the game shows through a rules library (python-chess, no engine), so I could see the board as text. I used it after the fact to check two claims below about mates and forced lines. |
| **What I read from the page** | Accessible names (what VoiceOver reads) and on-screen positions, to aim taps. After the fact, a few diagnostics: the promotion tray's bounding box, Cache Storage contents, and the update registration. None of these were used to choose or make moves. |
| **Screenshots** | Playwright WebKit's screenshot API flattens CSS 3D on Linux (VERIFICATION.md says the same), so every 3D image is a frame from the compositor's video recording. 2D images come from the screenshot API. |

### Coverage of the required moments

| Moment | Where |
|---|---|
| Castling | G1b 12.O-O by tapping the king onto the rook; G2 23...O-O-O; G3 16.O-O; G5 4.O-O |
| En passant | G4 15.axb6 |
| Promotion | G1b 6.gxf8=Q+ (f-file, 393); G4 19.h8=Q (h-file, SE) |
| Deliberate draw | G4: set up stalemate with 30.Nd4 |
| Resigning | G5 |
| Board flip | G2 (2D) and G3 (3D, mid-game, then played on from the flipped side) |
| Theme change | Sage, Walnut and Slate in both views (G2, G3, G4) |
| Backgrounding and resume | G4: relaunched mid-game. G5: killed while Neutro was searching. True OS backgrounding needs an iPhone (§6). |
| New game | G5: Options → New game, then the abandon sheet. Also Rematch and New opponent. |
| Every Options sheet | Options at SE and 393, About & licences, abandon, Resign, game over, and "Update ready — restart now" |
| Sharing a PGN | G1a and G4 (the clipboard fallback; see §6) |
| VoiceOver path | G4, moves 6–12 |
| Reduced motion | G4, moves 13–30 |
| Offline | G5: server stopped, then reload (see the note in G5) |
| Update | G5: a scratch copy of the build with a bumped version (the repo was untouched) |

---

## 1. Play log

| # | Opponent | Me | View | Size | Theme | Result | Moves | Input |
|---|---|---|---|---|---|---|---|---|
| 1a | Rosa (L2) | White | 3D | 393 | Sage | 1-0 mate | 4 | touch |
| 1b | Rosa (L2), rematch | White | 3D | 393 | Sage | 1-0 mate | 16 | touch; 3 hints, 3 takebacks |
| 2 | Tomasz (L5) | Black | 2D | SE | Sage → Walnut / Slate | 0-1 mate | 28 | touch, drag, plan mode |
| 3 | Dr. Ofori (L7) | White | 3D | Pro Max | Slate → Walnut | 0-1 mate (I lost) | 39 | touch, flip mid-game |
| 4 | Pip (L1) | White | 3D | SE | Sage | ½-½ stalemate (deliberate) | 30 | touch, VoiceOver path, reduced motion |
| 5 | Neutro (L8) | White | 3D | 393 | Sage | 0-1 (I resigned) | 5 | touch; reliability tests |

Reply times, from my move to theirs:

| Opponent | Reply time | Configured `thinkMs` |
|---|---|---|
| Pip | 0.3–0.9 s | |
| Rosa | 0.5–0.8 s | |
| Tomasz | 0.4–0.8 s | |
| Dr. Ofori | 0.3–0.6 s | 400 |
| Neutro | 2.1–3.2 s | 300 (plus search time) |

### Game 1: beginner (Rosa, White, 3D, 393×852)

**How it went.** I played as a beginner would: queen out early, grabbing material, missing threats.
- **Game 1a.** Rosa walked into Scholar's mate.
- **Game 1b, the rematch.** I hung material, then took moves back the way a learner does:
  - 3.Bc4 Nxe4: undone;
  - 14.Qxf7+ Kxf7: undone;
  - the final 16.Bh6#: undone after the game ended, then replayed.

  I also used three hints.

```
[Event "Casual game"] [White "You"] [Black "Rosa (Level 2)"] [Result "1-0"]
1. e4 c5 2. Qh5 b6 3. Bc4 Bb7 4. Qxf7# 1-0

[Event "Casual game"] [White "You"] [Black "Rosa (Level 2)"] [Result "1-0"]
{Hints: 3, takebacks: 3} 1. e4 e6 2. Nf3 Nf6 3. e5 Bc5 4. exf6 O-O 5. fxg7 Na6
6. gxf8=Q+ Kxf8 7. d4 d5 8. dxc5 Qf6 9. Ne5 b6 10. Ng4 Qd8 11. Bd3 b5 12. O-O Rb8
13. Qf3 Ke7 14. Qf6+ Kf8 15. Qxd8+ Kg7 16. Bh6# 1-0
```

<img src="review/play/g1-01-first-launch-393.jpg" width="160"> <img src="review/play/g1-02-game-start-rosa.jpg" width="160"> <img src="review/play/g1-03-selected-e2.jpg" width="160"> <img src="review/play/g1-07-hint-arrow.jpg" width="160"> <img src="review/play/g1-08-promotion-tray-clipped-f8.jpg" width="160">

**Observations**

**First minutes**
- **Launch.** First launch opens straight onto the opponent list, with Pip and White preselected and Play one tap away ([g1-01](review/play/g1-01-first-launch-393.jpg)). That's good.
- **No settings before a game.** There's no way to reach the view, theme or sound before starting one. That's fine, because Options works mid-game.
- **Below the fold.** At 393 and SE, Dr. Ofori and Neutro sit below the fold behind the fixed colour picker and Play bar. Nothing hints that the list scrolls, and part of the Neutro card is under the bar.

**Move loop**
- **Touch.** Selecting, tapping and dragging in 3D all landed first time ([g1-03](review/play/g1-03-selected-e2.jpg), [g1-04](review/play/g1-04-drag-queen-h5.jpg)).
- **Castling.** Tapping the king onto its rook castled, as the README says. Only the g1 dot is drawn, though: the rook square has no marker, so a learner can't discover this ([g1-09](review/play/g1-09-castling-targets-flat.jpg): king selected, dots on d2, e2, f1 and g1, nothing on h1; this one is a flat screenshot-API render, because the video frame was taken after the move).

**Rosa (L2)**
- **Missed chances.** She missed a lot:
  - a free knight on f6 (3...Bc5);
  - the g7 pawn and the h8 rook (5...Na6);
  - the c5 bishop (7...d5);
  - a free knight with check (9...b6).
- **What she did take.** She took the queen instantly when I hung it (14.Qxf7+, before I took it back). That fits "plays for fun, loves trades" at ~400.

**Hint**
- **Speed and look.** It takes about 0.5 s and draws a short blue arrow with the target square tinted ([g1-07](review/play/g1-07-hint-arrow.jpg)).
- **Knight hints.** These are a straight diagonal arrow, while plan mode draws a knight's arrow as an L.
- **No reason given.** With mate in one available, the announcer said "Hint: bishop to h6, checkmate", but the screen showed only the arrow. Sighted players aren't told it's mate.

**Undo**
- **What happens.** It's instant, takes back both plies and says "Move taken back. Your move." It never says what was wrong with the move ([g1-06](review/play/g1-06-after-undo.jpg)).
- **After the game.** Undo also works after mate: the result is removed, and the replayed win then counted "3 takebacks".

**Promotion (3D, f8 at 393)**
- **Tray clipped.** The tray's bishop tile is cut off by the right screen edge ([g1-08](review/play/g1-08-promotion-tray-clipped-f8.jpg)). This is bug B2.

**End of game**
- **The result card.** The card is clear ([g1-05](review/play/g1-05-scholars-mate-card.jpg), [g1-10](review/play/g1-10-result-hints-takebacks.jpg)).
- **Repeated line.** Rosa says the same "You got me. Nice!" every time.
- **Review keeps the zoom.** Review leaves the camera at the mate zoom, so the a-file is cropped until you step back. That's bug B4 ([g1-11](review/play/g1-11-review-camera-cropped.jpg) → [g1-12](review/play/g1-12-review-stepped-back.jpg)).
- **Review announcements.** Stepping through the moves announces ply numbers ("Move 28: king to f8" for 14...Kf8). That's bug B3.

**Record**
- **Assisted wins count fully.** Home shows "Rosa: Beaten ✓ 2W 0D 0L" ([g1-13](review/play/g1-13-home-with-record.jpg)). The win with 3 hints and 3 takebacks counts the same as a clean one.

**Rematch**
- **Colour.** Rematch keeps the same colour.

### Game 2: club level (Tomasz, Black, 2D, iPhone SE)

**How it went.** Tomasz opened slowly (1.Nc3, 3.Be2–5.Bb5). I got a strong centre, then went for his king with ...Qh4–h3–g2.

He was playing for something too: his queen ran around (Qd4–c5–a5–xc7–e5). Then two outright blunders decided it:
- **19.Nxe4??** dropped a piece.
- **20.c4??** allowed ...Nf3+, forking king and queen.

I finished with a knight-and-bishop mating net.
- **Plan mode.** I used it at move 10 to work out ...Qh4 ([g2-03](review/play/g2-03-plan-arrows.jpg)).
- **Afterwards.** I reviewed the game from the move list ([g2-06](review/play/g2-06-review-move-19.jpg)).

```
[Event "Casual game"] [White "Tomasz (Level 5)"] [Black "You"] [Result "0-1"]
1. Nc3 d5 2. e3 Nf6 3. Be2 e5 4. Nf3 Nc6 5. Bb5 Bd6 6. d4 e4 7. Bxc6+ bxc6
8. Ne5 Bxe5 9. dxe5 Ng4 10. Qd4 Qh4 11. g3 Qh3 12. Qc5 Bd7 13. Qa5 Qg2 14. Rf1 Nxe5
15. Qxc7 Nf3+ 16. Ke2 Ng1+ 17. Ke1 Qxh2 18. Qe5+ Be6 19. Nxe4 dxe4 20. c4 Nf3+
21. Ke2 Nxe5 22. Rb1 Bg4+ 23. Ke1 O-O-O 24. Bd2 Nf3+ 25. Kd1 Nxd2+ 26. Ke1 Nf3+
27. Ke2 Nd4+ 28. Ke1 Nc2# 0-1
```

<img src="review/play/g2-01-options-se.jpg" width="160"> <img src="review/play/g2-03-plan-arrows.jpg" width="160"> <img src="review/play/g2-04-plan-mark-dark-square-missing.jpg" width="160"> <img src="review/play/g2-06-review-move-19.jpg" width="160"> <img src="review/play/g2-07-flipped-2d-panels-not-swapped.jpg" width="160">

**Observations**

**Options at SE**
- **Full screen.** The Options sheet fills the whole SE screen ([g2-01](review/play/g2-01-options-se.jpg)).
- **Unlabelled swatches.** The three board swatches have accessible names but no visible labels. You learn "Sage / Walnut / Slate" only from the README.

**Switching to 2D mid-game**
- **Instant.** It switched straight away, after 1.Nc3, and kept the game ([g2-02](review/play/g2-02-2d-se-black.jpg)).
- **Clarity.** 2D at SE is very readable.

**Plan mode**
- **Arrows.** Arrows are good, and the knight's arrow bends.
- **Dark-square marks don't show in 2D (bug B1).** Marks on dark squares are invisible:
  - I marked a light square (e4) and a dark one (f2);
  - only e4 turned red ([g2-04](review/play/g2-04-plan-mark-dark-square-missing.jpg));
  - VoiceOver still says "f2, marked".

  The pixels confirmed it: f2 stayed green (90,138,87), while e4 turned red (235,124,106).

**Tomasz (L5, ~1100)**
- **Style.** He fits the rating: plausible positional moves, then one-move blunders under pressure.
- **Voice.** He was silent from "No rush. Let's build." until "Impressive. You earned that." ([g2-05](review/play/g2-05-result-card-se.jpg)).

**Reviewing the game**
- **Navigation.** Tapping a move or using ‹ › shows that position, and the captured-piece rows follow the reviewed move.
- **What's missing.** There's no evaluation, no blunder marks, and no "better was". I could see 19.Nxe4 was a blunder only because I knew it ([g2-06](review/play/g2-06-review-move-19.jpg)).
- **Announcements.** These again used ply numbers ("Move 37" for 19.Nxe4).

**Flip (2D)**
- **Panels don't follow (bug B5).** The board flips, but "You" stays at the bottom, beside the opponent's pieces ([g2-07](review/play/g2-07-flipped-2d-panels-not-swapped.jpg)). The same happens in 3D (G3).
- **Not announced (bug B6).** Nothing is said to VoiceOver.

**Themes in 2D**
- **All three.** Sage, Walnut and Slate are all clean ([g2-08](review/play/g2-08-walnut-2d.jpg), [g2-09](review/play/g2-09-slate-2d.jpg)).

### Game 3: serious (Dr. Ofori, White, 3D, Pro Max)

**Why Dr. Ofori.** He's L7, about 2000. Neutro (L8) would have been a lesson, not a game. Ofori gave me a real one.

**How it went.** I was a pawn up after 12.Qxe4 and held an active knight on f6. My mistakes then decided it:
- **25.Rxe6?** left the b4 bishop to ...cxb4, where 25.Ba3 kept the material.
- **38.Kf2?** walked into a forced mate: 38...Rf7+ leaves 39.Ke3 as the only legal move, then 39...Nc4#. 38.Re1 allowed no mate in one.

I checked both lines with the rules library. The judgements are mine, not an engine's. *(Correction, after the post-game review shipped: the engine disagrees on both. 25.Rxe6 is its own first choice. White was already lost before 38.Kf2: the losing move was 37.fxe4??, where 37.Rxe4 kept White at about −2.5. 38.Kf2 then walked into mate, and Re1 was better. See DECISIONS.md §18.)* Ofori's closing line, "The endgame rarely forgives.", suited both his persona and the game.

Two moves didn't "register" during the game (25.Be7, 26.Rxg6). Both were my own illegal moves: a pawn on c5 and my own knight on f6 were in the way. The game simply cleared my selection, with no sound, shake or announcement ([`app.js:911`](src/app.js)). That's the core of recommendation 2.

```
[Event "Casual game"] [White "You"] [Black "Dr. Ofori (Level 7)"] [Result "0-1"]
1. e4 Nc6 2. Nf3 e6 3. d4 Nf6 4. Nc3 Bb4 5. Bd3 d5 6. e5 Bxc3+ 7. bxc3 Ne4
8. Bxe4 dxe4 9. Ng5 Qd5 10. Qh5 g6 11. Qh4 Qd8 12. Qxe4 Qd5 13. Qf3 Qxf3 14. Nxf3 a5
15. Ba3 b6 16. O-O h5 17. Nd2 a4 18. Ne4 Ba6 19. Nf6+ Kd8 20. Rfd1 Kc8 21. d5 Nxe5
22. dxe6 fxe6 23. Re1 Nc4 24. Bb4 c5 25. Rxe6 cxb4 26. cxb4 Rd8 27. Ne4 Bb7 28. Nc3 g5
29. Rh6 h4 30. Rh5 Rg8 31. Rd1 Kc7 32. Rd4 Na3 33. Rd2 Rad8 34. Re2 Rd7 35. f3 Rgg7
36. Ne4 Bxe4 37. fxe4 Rd1+ 38. Kf2 Rf7+ 39. Ke3 Nc4# 0-1
```

<img src="review/play/g3-01-home-promax.jpg" width="160"> <img src="review/play/g3-02-slate-3d-promax.jpg" width="160"> <img src="review/play/g3-03-walnut-3d-promax.jpg" width="160"> <img src="review/play/g3-04-flipped-3d.jpg" width="160"> <img src="review/play/g3-05-result-lost.jpg" width="160">

**Observations**

**Pro Max**
- **Fit.** The whole opponent list fits once scrolled ([g3-01](review/play/g3-01-home-promax.jpg)).
- **Play area.** The 3D board uses the width well. Slate and Walnut both look like real materials ([g3-02](review/play/g3-02-slate-3d-promax.jpg), [g3-03](review/play/g3-03-walnut-3d-promax.jpg)).

**Flip in 3D, mid-game**
- **Animation.** The camera orbits round the board. I played several moves from the flipped side with no mis-taps ([g3-04](review/play/g3-04-flipped-3d.jpg)).
- **Panels.** As in 2D, the panels don't swap.

**Dr. Ofori**
- **Instant replies.** He replied in 0.3–0.6 s every move, including at move 37 in a sharp rook ending. `thinkMs` falls as levels rise (Pip 700 ms, Ofori 400, Neutro 300), so the strongest characters feel the least thoughtful. This is minor, but it undercuts "Endgame specialist".

**Topple at mate**
- **Animation.** The fallen king and the result card work at Pro Max ([g3-05](review/play/g3-05-result-lost.jpg)).
- **What it doesn't do.** Nothing helps me find 25.Rxe6? or 38.Kf2?. After a loss that's the question a player has, and the app has the engine to answer it.

### Game 4: Pip, en passant, VoiceOver, reduced motion and a deliberate stalemate (White, 3D, iPhone SE)

**How it went**
- **Opening.** I pushed rook pawns to fish for en passant. Pip duly played 14...b5 next to my a5 pawn, and I took 15.axb6 e.p.
- **Moves 6–12.** These went through the VoiceOver path.
- **The relaunch.** I then saved, closed and relaunched with reduced motion on. The game resumed exactly, and I played on.
- **Promotion.** 19.h8=Q tested the tray on the h-file at SE.
- **The stalemate.** I then deliberately built one:
  - pinned the f8 bishop with the h8 queen;
  - left the king with no squares;
  - blocked both remaining pawns with knights (29.N1c3, 30.Nd4).

```
[Event "Casual game"] [White "You"] [Black "Pip (Level 1)"] [Result "1/2-1/2"]
1. e4 d6 2. h4 Nc6 3. h5 a6 4. d4 Nxd4 5. Qxd4 Be6 6. f4 c6 7. f5 Bxf5 8. exf5 f6
9. Nf3 Qa5+ 10. Bd2 Qxf5 11. Bd3 Qg6 12. hxg6 h6 13. a4 f5 14. a5 b5 15. axb6 Rd8
16. Bxf5 h5 17. Rxa6 Rh7 18. gxh7 Nf6 19. h8=Q e6 20. Bxe6 h4 21. Rxh4 Rb8 22. Bg5 Nh5
23. Rxh5 Ra8 24. Qdxg7 Rd8 25. Ra8 Rb8 26. Nd4 Rc8 27. Bxc8 c5 28. Nb5 c4 29. N1c3 d5
30. Nd4 1/2-1/2
```

<img src="review/play/g4-01-relaunch-back-to-finished-game.jpg" width="160"> <img src="review/play/g4-03-en-passant-target.jpg" width="160"> <img src="review/play/g4-04-en-passant-done.jpg" width="160"> <img src="review/play/g4-05-promotion-tray-clipped-h8-se.jpg" width="160"> <img src="review/play/g4-06-stalemate-card.jpg" width="160">

**Observations**

**Look at SE**
- **Sage in 3D.** The board fills the width and the pieces stay distinct at 375 px ([g4-02](review/play/g4-02-sage-3d-se.jpg)).

**Relaunch after a finished game**
- **"Back to game".** Relaunching after a finished game (G3) showed Home with a "Back to game" button that leads to the finished game ([g4-01](review/play/g4-01-relaunch-back-to-finished-game.jpg)). This is harmless but odd.

**The VoiceOver path**
- **Labels.** The square labels are good: "f4, white pawn, selected", "f4, move here", "g6, black queen, capture".
- **Announcements.** Moves are spoken naturally: "You played h pawn takes g6." and then "Pip played pawn to h6."
- **Check.** Check is announced ("Pip played queen to a5, check.").
- **Gaps:**
  - Selecting a piece changes the focused button's label but announces nothing through the live region. Whether VoiceOver speaks the changed label needs an iPhone (§6).
  - An illegal destination (Bc1→e3 while in check) cleared the selection in silence. A VoiceOver user gets no signal at all.

**Reduced motion**
- **Resume.** The relaunch resumed the exact position with my move pending.
- **Moves.** Moves snap into place with no slide.

**En passant**
- **How it looks.** The target is drawn as a plain move dot, labelled "b6, move here", with no capture ring. The b5 pawn that's about to vanish isn't marked ([g4-03](review/play/g4-03-en-passant-target.jpg)).
- **How it's said.** The announcement is "You played a pawn takes b6." Nothing on screen or in speech says "en passant". To a learner a pawn just disappears.

**Promotion on h8 at SE (bug B2)**
- **Measured.** The tray ran from x 125 to 385 on a 375 px screen ([g4-05](review/play/g4-05-promotion-tray-clipped-h8-se.jpg)).
- **Root cause.** The layout code assumes the tray is `b*4+18` wide ([`app.js:929-930`](src/app.js)), but the CSS makes it `4b + 3×6 gap + 2×9 padding = 4b+36` ([`styles.css:199-201`](src/styles.css)). The clamp is therefore 18 px short, and the tray overflows by 10 px whenever it's clamped against the right edge.

**Stalemate**
- **The result card.** "Draw · By stalemate against Pip · A tie! I'll take it." ([g4-06](review/play/g4-06-stalemate-card.jpg)).
- **What it leaves out:**
  - At SE the card covers the final position, so you can't see why it's stalemate without pressing Review.
  - Nothing explains stalemate.
  - Nothing mentions that White had 14 different mates-in-one on that move (python-chess check), and mate was available on every move from 24 onwards.

  For the learners Pip exists for, accidental stalemate is the classic heartbreak, and here it passes without a word.

**Share PGN**
- **Clipboard fallback.** On the draw card this showed "Game copied as PGN".
- **Contents.** I couldn't read the PGN back in this browser (clipboard reads aren't allowed), so §4 B7 is from `pgn()` ([`app.js:1253`](src/app.js)).

### Game 5: Neutro, plus reliability and the remaining sheets (White, 3D, 393×852)

**Setup**
- **Wrong game.** My first tap on Home landed on the Play bar, because the Neutro card was partly behind it at 393. That started a Pip game, which I used to test New game.
- **Options → New game.** This goes straight to Home, with no confirmation.
- **The abandon sheet.** Picking Neutro and pressing Play then showed "Start a new game? The game in progress will be discarded and won't be recorded." ([g5-01](review/play/g5-01-abandon-sheet.jpg)).

**The game.** I played a Ruy Lopez (Classical), exchanging on c6, killed the app mid-search, played on offline, opened About, and resigned at move 5 ("Calculation complete.").

```
[Event "Casual game"] [White "You"] [Black "Neutro (Level 8)"] [Result "0-1"] [Termination "resignation"]
1. e4 e5 2. Nf3 Nc6 3. Bb5 Bc5 4. O-O Nf6 5. Bxc6 dxc6 0-1
```

<img src="review/play/g5-01-abandon-sheet.jpg" width="160"> <img src="review/play/g5-02-relaunch-mid-search.jpg" width="160"> <img src="review/play/g5-03-plan-marks-3d.jpg" width="160"> <img src="review/play/g5-05-resigned-card.jpg" width="160"> <img src="review/play/g5-06-options-update-ready.jpg" width="160">

**Observations**

**Kill mid-search: passes**
- **The test.** I played 1.e4, then closed the page while the status read "Neutro is thinking…".
- **The result.** On relaunch the status was blank for about 0.4 s, then the search restarted and 1...e5 arrived 2.6 s later ([g5-02](review/play/g5-02-relaunch-mid-search.jpg)).

**Offline: passes, with test-harness caveats**
- **Playwright's offline mode.** `setOffline` makes WebKit fail navigation outright, as VERIFICATION.md already notes.
- **A second harness artefact.** Closing a page in Playwright's throwaway browser context also emptied Cache Storage (0 entries, while the service worker stayed registered). This is a harness artefact, not an app fault: a fresh context had all 44 files cached.
- **The real test.** I stopped the web server and reloaded the page. The app loaded from the service worker, and Neutro answered 2...Nc6 in 3.2 s with no network.

**Plan marks in 3D**
- **Fine.** Light (c4) and dark (d4) marks both show ([g5-03](review/play/g5-03-plan-marks-3d.jpg)), so B1 affects 2D only.

**About & licences**
- **Contents.** It's clear, and shows the version ([g5-04](review/play/g5-04-about-sheet.jpg)).
- **One gap.** It says "see DECISIONS.md in the repository" but doesn't link to the repository.

**Resign**
- **Confirmation.** The sheet reads "Resign this game? It will count as a loss."
- **Result card.** "You lost · By resignation against Neutro · 5 moves" ([g5-05](review/play/g5-05-resigned-card.jpg)).
- **Tone.** "Calculation complete." reads a little cold after a resignation at move 5 in a level position.

**Update: passes**
- **Setup.** I served a scratch copy of `dist/` with a new `VERSION`, then rematched and played 1.d4 d5.
- **On relaunch:**
  - the new service worker installed and waited;
  - a dot appeared on Options;
  - Options offered "Update ready — restart now" ([g5-06](review/play/g5-06-options-update-ready.jpg)).
- **No interruption.** Nothing reloaded on its own mid-game.
- **Applying it.** One tap reloaded into the new version, with the game intact and my move pending.

**Console errors**
- **None from the app.** In all seven browser sessions, the only errors logged were from the two harness-broken offline navigations above (`Load failed`).

---

## 2. Ranked improvements

How I ranked them: the impact on the players the game is built for (learners at L1–L4 and casual club players at L5–L7), multiplied by how often it bites, divided by effort. Evidence from play outranks inference.

| Rank | Improvement | Impact | Effort | README "Next" |
|---|---|---|---|---|
| 1 | Post-game review: "where it went wrong" | H | M | was #3 |
| 2 | "Say why": explain rejected moves, hints, special moves and draws | H | S–M | new |
| 3 | Fix pack for the seven defects in §4 | M–H | S | new |
| 4 | Let the result card show the final position | M | S | new |
| 5 | Opponents who react during play | M | S–M | new |
| 6 | Honest progress: clean vs assisted wins; abandon isn't a free exit | M | S | new |
| 7 | Rematch alternates colours | L–M | S | new |
| 8 | Play from any position: "Play from here" in review, then FEN/PGN import | M | M | was #4 |
| 9 | Puzzles from your own blunders | M | M (after 1) | was #5 |
| 10 | Thinking time that reflects the position for L6–L8 | L | S | new |
| 11 | Pass-and-play | M (inferred) | M | was #1 |
| 12 | Optional time controls | L | M | was #2 |
| 13 | 3D captured-pieces tray | L | M | was #7 |
| 14 | Haptics | parked | — | was #6 |

### 1. Post-game review: "where it went wrong"

- **What / problem.**
  - **The problem.** Review steps through positions but says nothing about them. After a loss, the player's question is "where did I go wrong?". The app has a full-strength engine in a worker and never uses it after the game.
  - **The fix.** After a game, analyse it in the background. Then:
    - mark the moves that swung the game (blunder, mistake, missed win) in the move list;
    - in review, show the better move as an arrow;
    - jump straight to the key moments.
- **Evidence.**
  - **G3.** I lost to Dr. Ofori through 25.Rxe6? (which lost the bishop) and 38.Kf2? (which walked into mate in two). Nothing in review points at either.
  - **G2.** Tomasz's 19.Nxe4?? and 20.c4?? are just two more moves in the strip ([g2-06](review/play/g2-06-review-move-19.jpg)).
  - **G1b.** I undid three moves. The takebacks counter recorded them, but nothing taught me why they were wrong.
- **Who benefits.** Everyone who loses a game, which is most players against L4+. Learners most of all: this turns every game into a lesson, and it's the strongest replay reason the app could have.
- **Impact: H.**
  - **Reach.** It applies to every finished game.
  - **No substitute.** Nothing else in the app answers the question.
  - **Foundation.** It also underpins puzzles (9) and better "say why" feedback (2).
- **Effort: M.**
  - **Engine work.** A batch mode in the worker (per-ply eval at a fixed, modest node budget, cancellable).
  - **Move list.** Marks in the move list.
  - **Review.** A "better was" arrow in review (the hint arrow already exists).
  - **Result card.** A "Key moments" entry on the result card.
  - **Touches:** `engine-worker.js`, `engine.js`, the review code in `app.js`, the move-list styles, and perhaps an analysis cache in storage.
- **Risk.**
  - **Perf:** a 40-move game is about 80 searches, so it needs a small budget and must yield to any user action.
  - **Engine:** keep playing strength untouched. Analysis is a separate entry point.
  - **Saves:** if analysis is cached, use a new versioned key or embed it in records. Never rewrite saved games.
  - **Offline:** unaffected.
  - **Dead buttons:** a review opened before analysis finishes must still work, with marks arriving as they're ready.
- **Recommended direction.**
  - **Keep the output small.** Three marks at most (`??`, `?`, and "missed mate/win"). Use thresholds on eval loss, applied from the player's point of view.
  - **Order.** Analyse the player's moves first, and the opponent's blunders second.
  - **No accuracy percentage yet.** It invites argument about the scale and adds little for learners.
  - **Reuse the hint arrow** for "better was".
  - **Announce marks to VoiceOver** inside the move announcement.
  - **Brief:** §7.1.

### 2. "Say why": explain rejected moves, hints, special moves and draws

- **What / problem.** When the game rejects or does something a learner doesn't expect, it stays silent. There are five cases:

| Case | What happens now | Where seen |
|---|---|---|
| Illegal destination | Silent deselect ([`app.js:911`](src/app.js)), in both touch and VoiceOver | G3 moves 25 and 26 (twice in one game, and I've played for years); G4 Bc1→e3 in check |
| Hint | A bare arrow; the reason (checkmate) is only in the spoken text | G1b |
| En passant | Drawn as a quiet move; never named | G4 15.axb6 |
| Stalemate with mates available | "A tie! I'll take it." with no explanation | G4 move 30, with 14 mates-in-one available |
| Undo | "Move taken back." but no reason | G1b |

- **Who benefits.**
  - **Learners against L1–L4.** This is the README's stated audience for Pip ("hangs pieces, often misses mate-in-1").
  - **VoiceOver users.** For them, a silent deselect is indistinguishable from a missed tap.
- **Impact: H.** Each case happens every few games for a beginner. The illegal-tap case happens to everyone.
- **Effort: S–M.**
  - **Rules core only.** No engine is needed for:
    - why a move is illegal (piece can't move like that / path blocked by X / you're in check / pinned to your king);
    - en passant;
    - "mate was available" (generate legal moves and test each for mate: cheap).
  - **Hint reasons.** For hints, phrase the reason from what the move does:
    - checkmate;
    - check;
    - captures what;
    - defends what;
    - or "best move" when none of these applies.
  - **Touches:** `app.js` (`tapSquare`, the hint and announce paths, `fillGameOver`), `chess.js` (a "why illegal" helper), and a little CSS for a shake or toast.
- **Risk.**
  - **Rules:** the reason must be right. "Pinned" vs "leaves king in check" vs "blocked" need tests across the special moves.
  - **Perf:** a sub-millisecond check on tap, so negligible.
  - **Dead buttons:** none added.
  - **Noise:** keep feedback brief and polite. Stronger players shouldn't be lectured. A toast for touch and a live-region line for VoiceOver are enough.
- **Recommended direction.**
  - **Illegal tap.** One-line reason plus a subtle shake of the selected piece.
  - **Hint.** Add a short caption under the arrow ("Checkmate", "Wins the queen", "Stops Bxf7").
  - **En passant.** Draw the target as a capture ring, label it "b6, capture en passant", and say "takes en passant".
  - **Stalemate card.** Explain in one line why it's a draw. If mate was available, say "You had checkmate with Rxa8" and offer "Show me".
  - **Brief:** §7.2.

### 3. Fix pack: the seven defects in §4

- **What / problem.**
  - **B1.** Invisible marks on dark squares in 2D.
  - **B2.** Clipped promotion tray.
  - **B3.** Ply-numbered review announcements.
  - **B4.** Camera zoom persists into Review.
  - **B5.** Player panels don't follow a flip.
  - **B6.** Flip isn't announced.
  - **B7.** PGN tags.
- **Evidence.** See §4, with reproduction steps and causes.
- **Who benefits:**
  - 2D plan-mode users (B1);
  - anyone promoting on the f–h files in 3D on standard and SE phones (B2);
  - VoiceOver users reviewing games (B3, B6);
  - everyone who presses Review after a 3D mate (B4);
  - anyone who flips (B5);
  - anyone importing PGNs into other tools (B7).
- **Impact: M–H.** Each is small, but B1 breaks half of a shipped feature in one view. B3 gives VoiceOver users wrong move numbers every time they review.
- **Effort: S.** Most are one or two lines with known causes. B5 needs a small layout decision.
- **Risk.**
  - **Low overall.**
  - **B2:** test at all three widths and on every file.
  - **B4:** must not remove the mate zoom itself.
  - **B7:** changes the PGN text, so update any test that snapshots it.
- **Recommended direction.** One PR, with a test for each fix. **Brief:** §7.3.

### 4. Let the result card show the final position

- **What / problem.** At SE the result card covers most of the board ([g4-06](review/play/g4-06-stalemate-card.jpg), [g2-05](review/play/g2-05-result-card-se.jpg)). You can't see the mate or stalemate you just played without pressing Review. In 3D, Review then keeps the zoom (B4).
- **Who benefits.** Everyone, at every game end; most of all on small phones.
- **Impact: M.**
- **Effort: S.** Let the card be swiped down to a compact strip (title and buttons), or make it shorter at SE. Touches: the CSS for `#sheet-over`, and the sheet drag code if it exists.
- **Risk.** Sheet gestures and VoiceOver focus order. Keep Rematch reachable.
- **Recommended direction.** Collapse to a strip on a downward swipe or a tap on the board, and expand on tap.

### 5. Opponents who react during play

- **What / problem.**
  - **Lines.** Each character has exactly four lines (hi, win, lose, draw; [`opponents.js`](src/opponents.js)), so they're silent for the whole game.
  - **Repeats.** Losses repeat word for word: Rosa said "You got me. Nice!" after every win of mine.
  - **What's wasted.** The personalities (Marco "Charge!", Priya "Watch your pieces.") are charming and almost unused.
- **Evidence.** G1 to G5: no speech between the first and last move in any game.
- **Who benefits.** Casual players. It's the cheapest way to make opponents feel different and give replay pull.
- **Impact: M.**
- **Effort: S–M.**
  - **More text.** A small line pool per event per character.
  - **Events.** Gives check, loses the queen, is blundered against, wins material, long think, and promotion.
  - **Pacing.** A cooldown so they speak at most every few moves.
  - **Touches:** `opponents.js` (data), the move-application path in `app.js`, and `#opp-say`.
- **Risk.**
  - **VoiceOver noise.** Route lines to the live region sparingly, or not at all during play.
  - **Translation.** If localisation is ever wanted, a text pool multiplies the strings to translate.
- **Recommended direction.** Write 3–5 short lines per event for each character, chosen without repeats.

### 6. Honest progress

- **What / problem.**
  - **Assisted wins.** Records count a win with 3 hints and 3 takebacks the same as a clean win ("Beaten ✓ 2W"; [g1-13](review/play/g1-13-home-with-record.jpg)).
  - **Abandoned games.** Abandoning a game "won't be recorded" ([g5-01](review/play/g5-01-abandon-sheet.jpg)), so a lost position can be dropped with no loss.
  - **What's missing.** Nothing suggests what to play next.
- **Who benefits.** Players who want to see themselves improve. This is the main replay reason after review.
- **Impact: M.**
- **Effort: S.** Records already store each game. Add `hints` and `undos` to them, show "Beaten ✓ (clean)" vs "Beaten with help", and suggest the next level after a clean win. Touches: `store.js` records, the home card render, `fillGameOver`.
- **Risk.**
  - **Saves.** Existing records lack the new fields, so treat missing as unknown and don't migrate destructively.
  - **Tone.** Keep it encouraging. Assisted wins are still wins.
- **Recommended direction.**
  - **Badge.** A "clean win" badge.
  - **Abandoned games.** Record them as "abandoned" (not a loss) so the record stays honest without punishing.
  - **Next opponent.** After a clean win, the card offers "Try Marco next".

### 7. Rematch alternates colours

- **What / problem.** Rematch replays the same colour ([`app.js:1418`](src/app.js) uses `game.chose || game.color`). Changing colour means going back to Home.
- **Who benefits.** Anyone rematching.
- **Impact: L–M.**
- **Effort: S.**
- **Risk.** Some players want the same colour. Offer both "Rematch" and "Switch sides", or alternate when the original choice was Random.
- **Recommended direction.** Add a small "Switch sides" secondary button on the card.

### 8. Play from any position

- **What / problem.**
  - **Setup cost.** Practising a position means playing into it. Setting up en passant, a stalemate and an h-file promotion took me 30 moves of herding Pip.
  - **No way to revisit.** You also can't replay a critical moment from a lost game. Against Dr. Ofori, "Endgame specialist", that's exactly what you'd want.
- **Who benefits.** Improving players, and anyone retrying a lost position.
- **Impact: M.**
- **Effort: M.**
  - **The engine and saves already support it.** Saved games already carry `fen` and `SetUp/FEN` tags (`pgn()`).
  - **The cheapest version** is "Play from here" in review: a new game from the reviewed position, with the same opponent.
  - **Import.** Pasting FEN or PGN in is the second step.
  - **Touches:** the review UI, `newGame`, and a paste field in Options.
- **Risk.**
  - **Rules:** validate the FEN, including castling rights and the en passant square.
  - **Records:** decide whether games from a position count toward records. I'd say no.
- **Recommended direction.** Ship "Play from here" first; import follows.

### 9. Puzzles from your own blunders

- **What / problem.** This is README #5. It's a natural follow-on from 1: each flagged blunder becomes a "find the better move" puzzle.
- **Evidence.** The same as 1.
- **Who benefits.** Improving players.
- **Impact: M.**
- **Effort: M**, once 1 exists.
- **Risk.** Low, once the analysis is trustworthy.
- **Recommended direction.** Do it after 1, from stored analysis. No server is needed.

### 10. Thinking time that reflects the position for L6–L8

- **What / problem.** Pauses get shorter as levels rise (Pip 700 ms → Neutro 300 ms of artificial pause). Dr. Ofori answered every move in 0.3–0.6 s, including in sharp positions, so the strongest characters feel the least thoughtful.
- **Who benefits.** Players against L6–L8.
- **Impact: L.**
- **Effort: S.** Scale the artificial pause by node count or by how forcing the position is, capped at about 1.5 s. Touches: `maybeEngineMove` in `app.js` and `opponents.js`.
- **Risk.** Perceived slowness. Keep a cap, and keep low levels as they are.
- **Recommended direction.** Make it a small, data-only change.

### 11. Pass-and-play

**Done** (DECISIONS.md §21), after B5. The board turns to the player to move, undo takes back one move, hints are for both and counted per player, live feedback is off and both sides are reviewed after the game, and two-player records have their own key. A two-player save is envelope schema 2, which older code refuses.

- **What / problem.** README #1: two players sharing one phone.
- **Evidence.** None from this review: I played solo. I'm ranking it on inference, below the items that play showed are needed.
- **Who benefits.** Pairs at home; parents and children.
- **Impact: M (inferred).**
- **Effort: M.**
  - **The mode itself.** A new mode with its own records rule, a flip-per-move option, and the panel names. B5 shows the panels already don't follow a flip.
  - **Test surface.** It has its own test surface (DECISIONS §7).
- **Risk.** Saves need a new game type, and undo has new semantics.
- **Recommended direction.** Do it after 1–8. Fix B5 first. *(Done in that order; see the note above.)*

### 12. Optional time controls

- **What / problem.** README #2.
- **Evidence.** Against it, so far: games are casual, replies come in 0.3–3 s, and nothing in five games made me want a clock.
- **Who benefits.** A minority of club players.
- **Impact: L.**
- **Effort: M.** Clock UI, flagging, and suspend/resume semantics, which interact with the backgrounding rules.
- **Risk.** Backgrounding. A clock running while iOS suspends the app is a support problem.
- **Recommended direction.** Defer.

### 13. 3D captured-pieces tray

- **What / problem.** README #7.
- **Evidence.** The existing captured rows in the player panels work, including in review. Nothing was missing.
- **Who benefits.** Mainly looks.
- **Impact: L.**
- **Effort: M.**
- **Risk.** Layout space at SE.
- **Recommended direction.** Defer.

### 14. Haptics

- **What / problem.** README #6.
- **Status.** Still parked:
  - iOS Safari still doesn't implement the Vibration API. The W3C implementation report lists Safari on iOS and iPadOS as not implemented ([W3C Vibration implementation report](https://w3c.github.io/vibration/reports/implementation.html); [caniuse](https://caniuse.com/mdn-api_navigator_vibrate)).
  - The checkbox-switch workaround is the hack that DECISIONS §9 rightly excluded.
- **Recommended direction.** Re-check once a year; no work now.

### 2.1 The README "Next" list, re-ranked on evidence

| New order | Item | Was | Why it moved |
|---|---|---|---|
| 1 | Post-game review with the engine | 3 | Directly evidenced by G2 and G3. It also enables items 2 and 3 below. |
| 2 | PGN/FEN import and play from any position (start with "Play from here") | 4 | Evidenced by the setup cost in G4 and the endgame lesson in G3 |
| 3 | Puzzles from your own blunders | 5 | Cheap once review exists |
| 4 | Pass-and-play | 1 | No evidence either way from solo play; also needs B5 fixed |
| 5 | Optional time controls | 2 | Nothing in play called for it; it adds backgrounding risk |
| 6 | 3D captured-pieces tray | 7 | The current rows work |
| 7 | Haptics (parked) | 6 | iOS still has no Vibration API |

I'd add the new items 2, 3, 4, 5, 6 and 7 from the ranking above to the list ahead of pass-and-play.

### 2.2 Ideas that would need a server (flagged, not recommended)

| Idea | What it needs | Cost | Static alternative |
|---|---|---|---|
| Records synced across devices | Accounts and a database | Hosting, auth, privacy obligations; offline-first gets harder | Export/import records as a file through the share sheet |
| Online play or leaderboards | A server | Already excluded (README) for the same reasons, plus moderation | None needed |
| A daily puzzle feed | Nothing | — | Ship a static puzzle set in the build; it rotates by date, offline |

### 2.3 Exclusions re-examined: none re-opened

- **Online play and accounts.** There's no new evidence, and they need a server (§2.2).
- **Premoves.** Replies took 0.3–3.2 s in untimed games, so there's still no need.
- **A Stockfish-class engine.** Dr. Ofori beat me and Neutro is strong, so there's no strength gap to close.
- **Many themes.** Three themes looked good in both views. More would add little.
- **A free camera.** My only camera complaint was B4 (the zoom persisting into Review). That's a bug, not a case for orbit or pinch. Taps were accurate at every size, which is what the seated camera buys.
- **Landscape iPad.** Not tested.

---

## 3. Quick wins

Each is small (S), low-risk and independent. Several are also in the fix pack.

1. **Castling target on the rook square.** Draw a target there when the king is selected, because tapping the rook castles (README) but nothing shows it ([g1-09](review/play/g1-09-castling-targets-flat.jpg)).
2. **En passant shown as a capture.** Draw it with a capture ring, label it "capture en passant", and say "takes en passant".
3. **Illegal tap feedback.** A short reason and a subtle shake (this is the minimal slice of improvement 2).
4. **Hint caption.** "Checkmate" when the hint is mate. The spoken text already says it.
5. **Labels under the board swatches** in Options: Sage, Walnut, Slate.
6. **"Switch sides"** on the result card.
7. **"Back to game" after a finished game.** On Home after relaunch, it leads to a finished game. Hide it once the result card has been dismissed, or label it "Last game".
8. **A link in About.** Link the repository or DECISIONS.md, instead of "see DECISIONS.md in the repository".
9. **The opponent list at 393 and SE.** Add bottom padding so the last card can scroll fully clear of the fixed colour and Play bar. At 393 on first view, part of the Neutro card sits behind it.
10. **Stalemate explanation on the card.** One line: "No legal moves and not in check: that's a draw."

---

## 4. Bugs

Ordered by severity. Every one was reproduced in play, and the causes are from reading the code.

### B1. 2D: plan-mode marks don't show on dark squares

1. Options → View: 2D.
2. Start any game.
3. Tap **Plan**.
4. Tap a dark square (for example d4, with White at the bottom), then a light square (e4).

- **Expected:** both squares tinted red.
- **Actual:** only the light square is tinted. VoiceOver still reads "d4, marked" ([g2-04](review/play/g2-04-plan-mark-dark-square-missing.jpg); pixel check: dark (90,138,87) unchanged, light (235,124,106)).
- **3D** isn't affected ([g5-03](review/play/g5-03-plan-marks-3d.jpg)).
- **Cause:** [`styles.css:441`](src/styles.css) `:where([data-view="2d"]) .sq.d { background: var(--dark); }` has the same specificity as [`styles.css:152`](src/styles.css) `.sq.mark { background-image: … }` (`:where()` adds nothing) and comes later. Its `background` shorthand therefore resets `background-image`. Light squares are fine because `:where(…) .sq` is less specific.
- **Fix direction:** use `background-color` in the 2D square rules, or move or raise the `.sq.mark` rule.

### B2. 3D: the promotion tray overflows the right edge

1. 3D view, 375 or 393 wide.
2. Promote on the f, g or h file:
   - G1b: f8 at 393;
   - G4: h8 at 375.

- **Actual:** the bishop tile is cut off. Measured at 375: the tray spans x 125–385 ([g1-08](review/play/g1-08-promotion-tray-clipped-f8.jpg), [g4-05](review/play/g4-05-promotion-tray-clipped-h8-se.jpg)).
- **Cause:** [`app.js:929`](src/app.js) estimates the tray width as `w = b*4 + 18`, but `.promo-tray` has `gap: 6px` (×3) and `padding: 9px` (×2) ([`styles.css:199-201`](src/styles.css)). Its real width is `b*4 + 36`, so the right-edge clamp at line 930 is 18 px short.
- **Fix direction:** use `w = b*4 + 36`, or measure the tray after inserting it and then clamp. Test every file at all three widths, for both colours.

### B3. Review announcements give ply numbers, not move numbers

1. In any game, tap a move in the strip, or step with ‹ ›.

- **Actual:** VoiceOver hears "Move 28: king to f8" for 14...Kf8, and "Move 37" for 19.Nxe4. The strip's own labels say "Move 14, black: …".
- **Cause:** [`app.js:1161`](src/app.js) announces `Move ${viewPly}`.
- **Fix direction:** announce `Move ${Math.ceil(viewPly/2)}, ${white ? 'white' : 'black'}: …` to match the strip, allowing for games that start with Black to move (`startSide()`).

### B4. 3D: Review from the result card keeps the checkmate zoom, cropping the board

1. 3D, 393.
2. Win or lose by checkmate (for example G1b 16.Bh6#).
3. On the card, tap **Review**.

- **Actual:** the camera stays zoomed on the mated king. The a-file and coordinates are off-screen until you press ‹ ([g1-11](review/play/g1-11-review-camera-cropped.jpg) → [g1-12](review/play/g1-12-review-stepped-back.jpg)).
- **Cause:** [`app.js:1417`](src/app.js) `over-review` only calls `closeSheet()`. The zoom animation has `fill: 'forwards'` ([`app.js:695`](src/app.js)), and `unzoom()` runs only when stepping through the moves ([`app.js:1157`](src/app.js)).
- **Fix direction:** call `unzoom()`, ideally animated back, when Review is tapped.

### B5. Flip doesn't swap the player panels (both views)

**Fixed** (before pass-and-play, in its own commit). When the board shows the opponent's colour at the bottom, the two panels swap places (CSS `order`, and the grid rows in landscape), in both views. Only their order changes, so the board keeps its size. Test: `board3d.spec.js`, "the player panels follow the board's orientation", which fails without the fix.

1. Any game.
2. Options → Flip board.

- **Actual:** the board turns, but the "You" panel stays at the bottom beside the opponent's pieces, and the opponent's panel stays above yours ([g2-07](review/play/g2-07-flipped-2d-panels-not-swapped.jpg) in 2D, [g3-04](review/play/g3-04-flipped-3d.jpg) in 3D).
- **Fix direction:** swap the panel order when flipped. This is also needed before pass-and-play.

### B6. Flip isn't announced

1. With VoiceOver, choose Options → Flip board.

- **Actual:** nothing is announced. The square buttons reorder silently.
- **Fix direction:** announce "Board flipped: black at the bottom."

### B7. The PGN header misses a required tag and uses free-text Termination

- **Cause:** [`app.js:1253-1271`](src/app.js).
  - **Round.** The tags omit `Round`, which is one of the PGN standard's seven required tags (Event, Site, Date, Round, White, Black, Result).
  - **Termination.** The standard's values are "normal", "abandoned", "adjudication", "death", "emergency", "rules infraction", "time forfeit" and "unterminated". The app writes `Termination "checkmate"`, `"resignation"` or `"stalemate"`.
- **Impact:** most tools tolerate both, but strict importers may not.
- **Fix direction:** add `[Round "-"]`; write `Termination "normal"` and keep the reason in a comment or the result text.
- **Not observed directly:** I couldn't read the clipboard in this browser, so this is from the code, not the pasted text.

---

## 5. What's working well and should be protected

- **Tap accuracy in 3D at all three sizes.** About 130 moves (taps and drags, from both sides of the board, after a flip mid-game), and not one mis-tap caused by the app. The two "misses" were my illegal moves. This is the seated camera and silhouette hit-testing paying off (DECISIONS §15). Protect it in any camera change.
- **Resume-anything persistence.** A kill mid-search, a relaunch mid-game, a relaunch with reduced motion and a reload after an update all came back to the exact position, with the search restarted where needed.
- **Offline-first and careful updates.** The app ran from the service worker with the server stopped. The update waited mid-game and applied on request, keeping the game.
- **Level spread.** Rosa (L2) misses free pieces. Tomasz (L5) plays sensibly, then blunders under pressure. Dr. Ofori (L7) punishes and converts. That matches the labels, and a club player meets a real wall at L7.
- **VoiceOver basics.** The labels on all 64 squares and the spoken move announcements are natural.
- **Confirmations where they matter.**
  - **Resign** asks first, and says it counts as a loss.
  - **Abandon** warns before discarding a game.
  - **Undo** works after a game ends.
  - **Hint and takeback counts** appear honestly on the card and in the PGN.
- **Plan mode arrows.** Knights' arrows bend, and drawing doesn't move pieces.
- **Look.** The 3D boards read as real materials in all three themes. 2D is crisp at SE. Switching view mid-game is instant and keeps the game.
- **Clean runtime.** No console errors or warnings from the app across seven sessions (the only errors were the harness-broken offline navigations in G5).

## 6. What needs a real-iPhone check

This review ran in Playwright WebKit on Linux. No iOS Simulator is available in this environment. Before acting on the findings, check these on a real iPhone (or at least the Simulator):

1. **VoiceOver.**
   - When a square's label changes on double-tap ("…, selected"), does VoiceOver speak it? The app announces nothing else for selection.
   - Is the silent deselect after an illegal destination as confusing as I expect?
   - Rotor and swipe order across the 64 buttons after a flip (B6).
2. **True backgrounding.** Use the app switcher, lock screen, and a phone call mid-search, then return after minutes and after hours (iOS may evict the PWA). I could only simulate this with a page close and relaunch.
3. **Airplane Mode from the Home Screen icon.** Playwright can't emulate offline navigation in WebKit (§1, G5).
4. **Touch drags.** Playwright WebKit has no touch-move, so my drags used the mouse pointer. The drag lift offset for touch, finger occlusion and accidental scroll need checking by hand.
5. **The promotion tray** at SE, 393 and Pro Max on real safe areas, before and after the B2 fix.
6. **The share sheet.** `navigator.share` exists on iOS, so the real path (not the clipboard fallback I saw) should be checked, including how the PGN text arrives in Notes, Messages and Lichess.
7. **Sound.** Web Audio unlock on first tap, and the volume of move, capture and check sounds. I couldn't hear anything in headless.
8. **3D performance and heat** on the oldest supported phone, over a 40-move game.
9. **Update timing on an installed PWA.** When iOS fetches the new `sw.js` after a Home Screen launch.
10. **Safe areas** on real notch and Dynamic Island devices. I used the app's `?debugsafe=` insets.

---

## 7. Build briefs (top 3)

### 7.1 Brief: post-game review that shows where the game was won and lost

**Problem and evidence**
- **What review lacks.** Review shows positions but no judgement.
- **G3** (Dr. Ofori, in this file): I lost through:
  - 25.Rxe6? (the b4 bishop fell to ...cxb4);
  - 38.Kf2? (forced mate: 38...Rf7+ 39.Ke3, the only legal move, then 39...Nc4#).

  Nothing in review points to either.
- **G2:** Tomasz's 19.Nxe4?? (drops a knight) and 20.c4?? (allows the ...Nf3+ king-and-queen fork) look like any other move.
- **What already exists.** The app has a full-strength engine in a Web Worker, an arrow for hints, and a move list with per-move buttons.

**Constraints**
- **Platform.** Static GitHub Pages, no backend, offline-first, installed iPhone PWA. Plain ES modules, no new dependencies.
- **Engine.** Don't change playing strength or the weakening model. Analysis is a separate request type in the existing worker.
- **Never block input.** Analysis is cancellable and yields to any user action. If the player starts a new game, it stops.
- **Saves.** Don't rewrite saved games. If you cache analysis, use a new versioned storage key, or add a field that old builds ignore, and handle it being missing.
- **Both views and accessibility.**
  - It works in 3D and 2D.
  - Marks are announced in the move announcement ("Move 38, white: king to f2, blunder. Better was rook to e1.").
- **Keep the existing guarantees.** Dead-button guarantees, no console errors, and the performance budgets in DECISIONS §15.

**What's left to you**
- **Analysis.** The node budget per ply, and whether to analyse both sides or the player first.
- **Marks.** The thresholds for each mark, and how to handle already-lost or mate-in-N positions. Document them in DECISIONS.md.
- **Where it lives.** "Key moments" on the result card, a filter in review, or both.
- **Caching.** Whether to cache analysis, and where.
- **Evaluation display.** Whether to show an eval bar. I'd say not yet.

**Definition of done**
- **Speed.** After any finished game, opening Review shows marks on the moves as the analysis completes. A 40-move game finishes within a budget you set and measure on the slowest supported phone class. The UI stays responsive throughout (the existing "engine search never blocks taps" test still passes).
- **Fixtures.** Using the PGNs in this file as test fixtures:
  - G2 marks 19.Nxe4 and 20.c4 as blunders;
  - G3 marks 38.Kf2 as a blunder, with Re1 as the better move, and flags 25.Rxe6;
  - G1a marks 3...Bb7 as a blunder (it allows 4.Qxf7#).
- **In review:**
  - selecting a marked move shows the better move as an arrow;
  - "Next key moment" jumps between marks;
  - with VoiceOver, each mark is spoken.
- **Robustness.** It works offline. Leaving review, starting a new game or undoing after the game cancels analysis cleanly. No errors in the console.
- **Tests.** Unit tests for the mark thresholds, and e2e in WebKit and Chromium. VERIFICATION.md is updated with timings.

**Deliverables**
- Code and tests.
- DECISIONS.md: a new section covering the thresholds, budget and caching.
- README: How to play.
- VERIFICATION.md: results and timings.
- Screenshots in `review/` showing marks in both views at SE and Pro Max.

### 7.2 Brief: "say why" when the game rejects or does something surprising

**Problem and evidence** (REVIEW.md §1, and §2 item 2)
- **Illegal destinations** are silently deselected ([`app.js:911`](src/app.js)). This happened twice in G3 and once in G4 (in check, via the VoiceOver path).
- **Hints** are a bare arrow. The reason ("checkmate") is only in the spoken text (G1b).
- **En passant** is drawn and labelled as a quiet move and never named (G4 15.axb6).
- **Stalemate.** G4's stalemate came with 14 mates-in-one available on that move, and the card said only "A tie! I'll take it."

**Constraints**
- **Rules core only.** No engine calls in the tap path. The tap-to-response time must not measurably change.
- **Accuracy.** Reasons must be correct for every special move: castling through or out of check, pins, en passant (including the pinned-en-passant edge case), promotion, and double check.
- **Tone.** Brief and friendly, so stronger players aren't nagged. One line per event. Nothing modal.
- **VoiceOver.** Every visual message has a spoken equivalent through the existing live region. The visual shake is skipped under reduced motion.
- **Unchanged.** Offline-first, no new dependencies, and both views.

**What's left to you**
- **Wording.** Pick the exact words.
- **Visual form.** A toast, inline text under the status, or a caption by the arrow.
- **Setting.** Whether to add an Options toggle ("Explain moves", on by default) or tie it to opponent level.
- **Hint wording.** How far to go beyond: mate, check, what it captures, what it defends.

**Definition of done**
- **Illegal destinations.** Tapping one gives one of these reasons, naming the piece and square, by touch and via VoiceOver:
  - "can't move like that";
  - "the path is blocked by …";
  - "you're in check";
  - "that piece is pinned to your king";
  - "the king can't move into check".
- **Hints.** A hint that mates shows "Checkmate" beside the arrow. Other hints show a short reason where one can be derived from the move itself.
- **En passant.** Targets are drawn as captures, labelled "…, capture en passant", and announced as "takes en passant".
- **Stalemate and draws.** A stalemate card explains stalemate in one line. If the player had a mate-in-one on the move that stalemated, the card says so and offers to show it. Other automatic draws (threefold, fifty-move, insufficient material) get one-line explanations too.
- **Tests.** Unit tests for each reason, including pins and the en passant edge cases, plus e2e coverage for one of each.

**Deliverables**
- Code and tests.
- README How to play: a sentence each.
- DECISIONS §6: the reasoning.
- VERIFICATION.md.
- Screenshots of each message at SE in both views.

### 7.3 Brief: fix pack for the review's seven defects

**Problem and evidence:** REVIEW.md §4, B1–B7, each with reproduction steps, screenshots and cause:
- **B1.** 2D marks on dark squares are invisible ([`styles.css:441`](src/styles.css) vs [`:152`](src/styles.css)).
- **B2.** The 3D promotion tray overflows the right edge ([`app.js:929`](src/app.js) width estimate vs [`styles.css:199-201`](src/styles.css)).
- **B3.** Review announces ply numbers ([`app.js:1161`](src/app.js)).
- **B4.** Review keeps the mate zoom ([`app.js:1417`](src/app.js)).
- **B5.** Flip doesn't swap the panels.
- **B6.** Flip isn't announced.
- **B7.** The PGN lacks `Round` and uses free-text `Termination`.

**Constraints**
- **No behaviour change beyond the fixes.** Keep the mate zoom itself, the flip animation and the PGN's hint/takeback comment.
- **Both views, all three phone sizes, both colours.**
- **Unchanged.** Offline-first, no new dependencies, dead-button guarantees.

**What's left to you**
- **B2.** Fix the constant, or measure the tray after it renders.
- **B5.** How the panels follow a flip (swap the order, or animate).
- **B6.** The exact wording.

**Definition of done**
- **B1.** In 2D, marks show on light and dark squares in all three themes. Add a test that checks the computed background of a marked dark square.
- **B2.** The promotion tray sits fully on screen when promoting on every file, at 375, 393 and 430, as White and as Black. Add a test that asserts the tray's bounding box is within the viewport.
- **B3.** Review announcements match the strip labels ("Move 14, black: king to f8"), including games started from a FEN with Black to move.
- **B4.** Tapping Review after a 3D mate returns to the full board without cropping. The mate zoom still plays before the card.
- **B5.** After a flip, the panel next to each army belongs to that side, in both views.
- **B6.** A flip is announced.
- **B7.** The PGN has `[Round "-"]` and `Termination "normal"`. A strict PGN parser accepts the output for a mate, a resignation and a stalemate.
- **Tests.** Existing suites pass, with a new test for each item.

**Deliverables**
- One PR with code and tests.
- VERIFICATION.md: a short section.
- Before and after screenshots for B1, B2, B4 and B5 in `review/`.
