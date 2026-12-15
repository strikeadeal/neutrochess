# NeutroChess · iPhone design review

13 December 2026 · [main at d178c69](https://github.com/strikeadeal/neutrochess/tree/d178c69) · [Previous play review, all eight ranks closed](https://github.com/strikeadeal/neutrochess/blob/cd89073/REVIEW.md)

**Keep the chess club. Finish the states players see every day.** The full-width board, warm paper pieces, brass controls and editorial titles already belong together on the phone. The illusion breaks when a square changes colour and loses its label, Home calls an untouched board both continued and unstarted, or a bright command ignores a tap. I would ship those three repairs before commissioning more art.

[Phone comparisons](#first-look-and-device-comparison) · [Findings](#ranked-findings) · [Motion](#motion-and-sound) · [#50](#portrait-polish-50) · [Build briefs](#build-briefs) · [Paired capture index](#paired-capture-index)

## First look and device comparison

I recorded the phone impressions before running WebKit. Left-hand links are the eight original installed-app PNGs, in supplied order. They decide questions of type, layout, colour and safe area. The right column is a later comparison. W numbers throughout point to [both sizes](#paired-capture-index). Different records, scores, dates and selected opponents are fixture differences.

| Phone | First look | WebKit comparison |
|---|---|---|
| [IMG_8267.png](review/2026-12-design/IMG_8267.png) | Home. Beautiful masthead. Five boards, two Femi choices and an emphatic white edge. “Continue” and “Not started” clash. | W54 reproduces the words and two-line title. The ivory outline is absent. W02 fits four active tasks with narrower type. On the phone even three bring Progress close to the tab rule. |
| [IMG_8268.png](review/2026-12-design/IMG_8268.png) | Computer. Friendly faces compete with nine checks. Dr. Ofori wraps alone. Import is almost invisible. | W55 also fades Import. The substitute fits Dr. Ofori on one line. The phone’s italic is more spacious and has more character. W06 shows Import after scrolling. |
| [IMG_8269.png](review/2026-12-design/IMG_8269.png) | Two players. Obvious start and seating. The small floating italic v is easy to mistake for a stray mark. The instructions feel dense. | W07 adds head-to-head results. The phone has a more prominent serif title and a cleaner single block of space above Play. No apparent inset fault. |
| [IMG_8270.png](review/2026-12-design/IMG_8270.png) | Story. Tiny faces repeated on larger plates. The Back Room has little atmosphere. In progress and Next share one row. | W08 shows the same structure in the Long Tables with a fresh challenge, where Next makes sense. W16 gives names room. Phone title and progress have stronger weight contrast. |
| [IMG_8271.png](review/2026-12-design/IMG_8271.png) | Puzzles. The rating is excellent. The only pictured position is the daily, yet Continue sits beneath setup for a different puzzle. | W56 reproduces that relationship. iOS has a taller-looking numeral and paired native arrows. Linux paints a small dropdown triangle. W57 shows the expanded rules. |
| [IMG_8272.png](review/2026-12-design/IMG_8272.png) | Courses. Clean due column. “Complete” beside work due, and a pinned action for a row midway down. | W10 also shows Complete with additions. Scotch notation takes two lines on the phone and the next defence disappears earlier under the fade. W11 confirms the list scrolls clear. |
| [IMG_8273.png](review/2026-12-design/IMG_8273.png) | Femi after 4…Bb4. Lovely board scale. Tight d beside the queen, dark crown on green, cut notation on the left, snug score. | W51 recreates the position and bar. Board edges agree closely. Both clip old notation, with different fragments. Judge the +0.22 label on the phone. The live engine need not agree exactly. |
| [IMG_8274.png](review/2026-12-design/IMG_8274.png) | Options. Calm list. Home and Records dominate the game commands, which all look available. | W53 shows the same hierarchy and report problem with Sound off. The phone’s serif and larger-looking labels fill more of each row. W99 large confirms Close can scroll above the inset. |

## Quality bar

1. **Read the position first.** The player can recognise every piece, target, orientation and change at a glance, including where signals overlap.
2. **Tell one true story.** Labels, illustrations, eligibility and the next tap describe the same event. Failure states have a visible way back.
3. **Make repeated decisions predictable.** A list has a clear reading edge, like actions look alike and fixed controls leave enough of the content visible.
4. **Give the club a voice.** Spend original illustration and precise language where the player meets an opponent or earns something.
5. **Preserve continuity.** One focal change at a time. Support fast interruption, focus, large type, reduced motion and silent play.

Two mobile chess references, inspected through publisher imagery only. [Lichess Mobile, Boards](https://lichess.org/mobile) places names and clocks against the corresponding edges of each position. Even five near-identical boards have clear ownership. Apply that proximity to saved tasks and Records. [Chess.com, iPhone gallery, Puzzles and Review](https://apps.apple.com/us/app/chess-play-learn-online/id329218549) connects the same judgement symbol to a specific move and its square. The player can follow a verdict across contexts. Carry that clarity from NeutroChess’s excellent move chips into the report. No borrowed graphics or claims about their performance.

## Ranked findings

Ordered by the frequency and prominence of the impression, then cost and regression risk. Each row gives **impact / effort / risk**. H, M and L mean high, medium and low. Effort ranges from one local styling or copy change through coordinated state changes to new interaction work. Evidence is observed unless marked as inference. Design consequences and directions are judgements.

### 1. Board cues lose contrast during play · H / M / M · Read the position first

**IMG_8273.png**, W30, W52, W79–82. On the phone the d already grazes the queen’s base. In W52 the white a nearly disappears when the rook is selected. In W81–82 compare rank 7 against 6. In W30 the two knight targets sit on dark squares. W79 adds an occupied target whose corner fragments are easy to miss. The weakest marks are precisely the ones the player asked to see.

Calculated from [square paint](src/styles.css#L361-L374), rounded sRGB alpha blends and WCAG relative luminance. White against a dark square, then the 46% last-move and 66% selection overlays. Last column compares the 42% legal dot with its ordinary dark square. These are paint estimates, excluding antialiasing and the panel’s optical response.

| Theme | Plain | Last | Selected | Dot |
|---|---:|---:|---:|---:|
| Sage | 5.13 | 2.92 | 2.30 | 1.74 |
| Walnut | 4.76 | 2.76 | 2.21 | 1.77 |
| Slate | 4.92 | 2.87 | 2.29 | 1.77 |

Use state-aware coordinate ink or a tiny stable backing, and a contrasting centre or rim for legal dots and capture corners. Inspect d1 and the flipped back rank at actual scale. Keep the excellent [piece silhouettes](src/pieces.js), square size and hit testing. I would leave the black queen alone until the phone test separates crown detail from recognition.

### 2. Home contradicts itself before move one · H / L / L · Tell one true story

**IMG_8267.png**, W54 vs W02 and W01. “Continue vs Femi / Not started · Your move” is followed by “New game vs Femi”. The same pairing gets two invitations with no visible difference in setup. It reads like a duplicate save. [Resume rendering](src/app.js#L2380-L2391) uses move count for the subtitle and result for the verb. [New game](src/app.js#L2475) reserves colour and assists for speech.

For a fresh standard board use “Play Femi” and “White · Your move”. Use the actual seat and turn. Identify an imported board as such. Give the separate new-game row a short setup summary. Keep Continue after play begins. The phone’s white outline resembles the existing focus treatment. Its input origin is unknown. Preserve keyboard focus visibility.

### 3. Options offers commands that cannot work · H / L / L · Make repeated decisions predictable

**IMG_8274.png**, W53, W83, W106 vs W27 and W37. In a live game Game report reads just like Flip board. Before a move Share joins it. [The buttons are disabled](src/app.js#L2766-L2771) but the generic row has no disabled appearance. A dead tap feels like a missed touch, especially beside a working switch. Give unavailable actions a restrained text treatment and a short reason such as “After the game” or “After a move”. Use the correct condition in practice. Keep the list stable and real disabled semantics.

### 4. Computer leaves a ghost row above Play · H / M / M · Make repeated decisions predictable

**IMG_8268.png**, **IMG_8272.png**, W05–06, W55, W10–11. Import is almost completely under the [36 pt footer fade](src/styles.css#L637-L644). On Courses a diagram and due badge signal more list below. On Computer the leftover letter tops look like a paint error. The extra evaluation row since the [old comparison](review/polish/393-05-computer.jpg) consumes real space. This is discoverability, not permanent clipping. Shorten the overlap and reclaim space from gaps around the beaten key and plate at default size. Aim for a readable title or a clean scroll boundary. At 28 px keep scrolling and a clear end stop. Preserve the pinned action and targets.

### 5. A failed puzzle load opens an empty game · H when triggered, rare / M / M · Tell one true story

W73 then W78, both sizes. With puzzles.txt blocked on clean launch, Start closes setup. “Puzzles couldn’t be loaded. Try again.” vanishes, leaving Opponent, a blank board and game tools. No Retry. This looks like lost state. This is fault injection, with no evidence of a failure on a healthy installed cache. [fromHome and nextPuzzle](src/app.js#L893-L910) handle completion and failure at different times. Keep setup or the current position until a valid puzzle exists. Offer a persistent inline failure and Retry with polite status. Preserve focus, attempts and active slots.

### 6. The report gives unchecked moves a scorecard · M / M / M · Tell one true story

W70–72, W35, W62–63, W101. “Checking move 0 of 8…” and “couldn’t be checked” both show rows of zeros, a bare baseline and “Tap to review”. [fillReport](src/app.js#L478-L496) uses zero for missing counts. A player can read zero mistakes as a result. Distinguish unknown from zero, label partial counts by scope, and show the plot hint when there is a trace. Preserve unscored replay. In a completed report the swing in W62 has no move reference. Add one short textual anchor to an existing key moment when available. Keep the uncluttered plot, nearest-ply tap and keyboard route. No new analysis.

### 7. Results can sound disconnected from the game · M / L / L · Give the club a voice

W60–61, W70, W34, W84. After three moves and a resignation Dr. Ofori says “The endgame rarely forgives.” Femi celebrates every pawn in an opening with no captures. This makes the portraits feel scripted at the moment they should feel most responsive. [Result copy](src/app.js#L2798) selects by outcome alone. Replace phase-specific lines with original characterful lines true for every result of that kind, or gate them on existing facts. For Ofori, “I’ll take the point. Another game?” Avoid inventing what the engine saw. Keep the separate factual verdict.

### 8. The puzzle being continued has no visual owner · M / L / L · Tell one true story

**IMG_8271.png**, W09, W56–57, W104. The player sees a daily position, controls for the next puzzle and a pinned Continue for a third task. Rating and side help, but the strongest visual association is with the controls directly above. While a save exists, say “For your next puzzle” and identify the saved objective and side in the existing footer. Keep the daily separate, retain rating in the accessible name and avoid a second start button.

### 9. Course progress mixes three clocks · M / L / L · Tell one true story

**IMG_8272.png**, W10, W38, W39, W101–102. “Complete · 3 lines added”, “4 due” and a pinned drill can all describe Scotch. The [earlier completion branch](src/app.js#L1362) honours past work, but the label sounds like full mastery today. Use “Original lines learnt · 3 new” when accurate, distinguish learnt from due for review, and mark the course supplying the footer with a small leading rule plus text such as “Up next”. Do not repeat the due count. Retain the accurate line-to-course link in W101. On arrival in W102 the footer offers Rubinstein while the matched Queen’s Gambit Declined line is lower down. Mark that row “From your game” for this visit without changing the course destination or practice order.

### 10. Notation starts in the middle of a move · M / M / M · Read the position first

**IMG_8273.png**, W51, W65, W80. The orphaned left fragment looks like a cropped numeral. The adjacent edge of the board below is exact, making the cut more obvious. At rest, bring the first complete visible token into view when the active move still fits, or mask only the partial token at the scroll boundary. Never obscure focus. Keep immediate horizontal input and the selected brass chip.

### 11. Recent games resemble a static ledger · M / L / L · Make repeated decisions predictable

W21–22, W60–61, W96–98. The newest game opens a valuable review, yet the row has less indication of a tap than Earlier games. At large size “PM” falls onto a line alone in the English Linux locale. Seven similar games expose the scan cost. Add the existing trailing chevron to actionable history, group time with its suffix and wrap date as a unit. In the empty case lead with the helpful Recent games sentence and defer the all-zero table behind its section summary. Preserve the accessible names and full records.

### 12. Small fixed type leaks into flexible surfaces · M / M / M · Preserve continuity

**IMG_8273.png**, W34, W53, W58–59, W61, W99 at both sizes. Large Options scrolls correctly, yet “See the board” stays tiny beside the enlarged result, and import text appears much smaller than its error. The fixed 12 px [result control](src/styles.css#L291) sits in a flexible sheet. Give the link and text input bounded growth and let adjacent copy reflow. Keep the fixed board, 11 px tabs, 12 px action labels and 16 pt evaluation slot under device review. Do not generalise the sheet fix to the board.

### 13. Two layers compete on the way Home · M / M / M · Preserve continuity

[Home strip at 60](review/2026-12-design/motion/home60.jpg) and [120](review/2026-12-design/motion/home120.jpg). The sheet travels down while Home travels up. A band of game, the Home masthead and the retreating sheet share the frame. The eye has two moving edges to chase. On this specific route, test one incoming transform with the outgoing sheet settling by opacity. Keep the immediate pointer handoff, focus and interruptibility. Verify on phone before changing timing.

### 14. The club spends detail at the wrong scale · M / M / L · Give the club a voice

**IMG_8268.png**, **IMG_8270.png**, W16, W18, W47, W85–95. Nine ticks compete with eyes, while the 13 tiny faces repeat the larger plates. “Next” beside “In progress” is redundant. The promised “Your plate” finale reuses the generic ladder icon. The boss’s cool lighting proves how little is needed for a distinct beat. Lighten the check surround while retaining a solid tick, reserve two name lines, use “Resume” for the live rung, and draw one original static engraved plate for the earned ending. Keep the familiar [hair, colours and expressions](src/opponents.js#L129-L150).

### 15. Two-player copy does too much setup work · L / L / L · Make repeated decisions predictable

**IMG_8269.png**, W07, W28, W45, W84. The tiny central v floats between left-labelled fields. A dense paragraph explains even the post-game accounting before either player has moved. Remove the isolated v and lead with “Pass the phone after each move.” Keep the individual help and accuracy explanation in a short secondary sentence or disclosure. Preserve names and the explicit first mover.

## Motion and sound

[Default recording](review/2026-12-design/motion/default.webm) · [Large recording](review/2026-12-design/motion/large.webm) · [WebKit easing samples](review/2026-12-design/motion/cadence.csv)

Watch the pawn take on d5, reply, Options, Home, Settings and return, then the two-player start and knight handover. Feedback is above the opponent. Evaluation is immediately above the board. The strip clears to Checking while the next score is pending. In the default recording, WebKit logged the capture at 2.98 s, “exd5 Book move” with +0.53 at 3.41 s, the reply and another pending state at 3.46 s and +0.69 at 3.82 s. The intermediate value lasted about 51 ms. In the large run the corresponding gap was 414 ms. These are page-clock observations and video timestamps can drift. Verdict and score arrive separately and the high-contrast fill can disappear twice in a quick exchange. Keeping the board fixed and the score honest is worth that discontinuity. Preserve the [decision against tweening or stale scores](DECISIONS.md#review-feedback-and-trying-again). No evidence here for slowing the game.

| Transition | 60 Hz sample grid | 120 Hz sample grid | Judgement |
|---|---|---|---|
| Capture, board crop | [60](review/2026-12-design/motion/take60.jpg) | [120](review/2026-12-design/motion/take120.jpg) | 170 ms travel, 120 ms fade. The advancing pawn owns the destination before it settles. A fast, legible exchange. |
| Options opening | [60](review/2026-12-design/motion/open60.jpg) | [120](review/2026-12-design/motion/open120.jpg) | 240 ms travel over 200 ms dimming. Early arrival and short settling suit a repeated action. |
| Options to Home | [60](review/2026-12-design/motion/home60.jpg) | [120](review/2026-12-design/motion/home120.jpg) | 260 ms entrance overlaps the sheet exit. Both sample grids show the split attention in rank 13. |

Read across, then down. Default text, two players with auto-turn off. Paused WebKit’s real CSS transitions, sought their current times and deferred the 180 ms removal timer so the outgoing piece could be sampled. Frames 0, 1, 2, 3, 4, 6, 8, 11, 13, 16 at 60, and 0, 1, 2, 3, 4, 6, 8, 12, 16, 22, 26, 32 at 120. The CSV samples the corresponding easing curves at every nominal tick. First step covers 30% versus 15% of the move, 28% versus 14% of sheet travel. The extra samples make the biggest visible difference near the start. A missed early refresh would be conspicuous.

**Measurement limit.** These are sampled positions. True 60 and 120 Hz delivery with iPhone 14 Pro CPU throttling remains unverified. Playwright WebKit on Linux offers neither a ProMotion switch nor calibrated A16 throttling. CPU affinity limited the recorder run to two logical CPUs and strips to one. This constrains parallel work only. Median requestAnimationFrame intervals were 16 ms in both runs, with 632 and 644 intervals sampled respectively. The live Playwright files are 25 fps with a 394 px even-width encoder canvas around a 393 px viewport. They show event order and overlap. Do not infer touch latency, dropped frames, engine speed or iOS startup quality from their pauses.

**Sound audit by source**, [mix and dispatch](src/sound.js#L1-L28) and [landing](src/app.js#L723-L730). The clips are silent. A single wooden family with a distinct capture, a double knock 90 ms apart for castling and a lighter second note 120 ms later for promotion fits the restrained motion. A checking capture prioritises check. Mate gets the move then notify after 300 ms. Reusing notify for every result puts the emotional work on the verdict. Keep it neutral. Assess actual separation, gain and first-gesture unlock on the speaker. No haptic implementation is expected in Safari.

## Portrait polish #50

Compared the [December plates](review/polish/README.md) to main, using the [six recorded groups](DECISIONS.md#portrait-polish). No confirmed reversal of a shipped correction. The extra Computer row and the new report/history surfaces change the pressure on the design.

| Group | Verdict | Check |
|---|---|---|
| 1 · Board | Held except overlay contrast, incomplete | W30–31, W39, W45, W80. Ivory king seat, outlined small captures, collapsed empty rows, current chip, promotion file and ordinary dark-square contrast survive. Rank 1 quantifies the recorded exception and weak legal dots. |
| 2 · Home | Held | W01–04. Computer and Story distinguished, colour and feedback visible, patterned feature, centred triangle, circular tools and quieter counts. Rank 2 covers a separate zero-move case. |
| 3 · Modules | Held with a new fit issue | W05–11, W55. Flatter rows, single due badge, one active plate, inset checks, Random stays together, daily chevron and “Keep yesterday’s streak going” survive. Import now sits in the fade. W98 still uses “1 day in a row” in Records. |
| 4 · Sheets and records | Held, scaling incomplete | W23–29, W34, W61, W98–99. Verdict leads, handles gone, switches distinct, large confirmation fits and scroll ends clear the inset. Rank 12 identifies small holdouts. |
| 5 · Portraits | Held within original set | W18, W47, W87, W93–94. Hair layers and brow and mouth variation are visible at conversation size. Small roundels mostly communicate through silhouette and colour. |
| 6 · Motion and shared values | Held in source and sampled transitions | [LOOK](src/look.js), [shared paint](src/styles.css), W46 and strips above. No moving CSS filters found. Dots and hint pulse are tied to work. Real compositing remains open. |

## Quick wins and things to protect

- Start with rank 3’s disabled reasons, rank 2’s fresh-board wording and rank 7’s phase-neutral lines. Smaller still, use “1 day” in W98 and “Resume” for the live Story plate.
- Keep the screen-filling board, queen and knight silhouettes, visible square names, immediate check explanation (W67–68), single-file promotion and Plan’s explicit Erase (W75). Preserve the distinct red, blue and brass marks with their existing text or shape cues.
- Keep the warm near-black floor, quiet hairlines, serif personality on real hardware, readable brass actions, single pinned decision, six stable tabs and history that reopens without displacing play. Keep the concise spoken paths and the way the report scrolls independently of its buttons.
- **Skip** a new piece set, 3D, extra themes and cinematic room paintings. Recognition and the position matter more on this one phone. No downloaded font to copy a Linux screenshot, carousel to hide opponents, second footer action, graph scrubber, permanent ambient loop, moving filter, celebratory audio pack or undocumented haptic trick. Each adds weight, ambiguity, accessibility work or maintenance for little gain. No need to reopen the rejected navigation or evaluation choices.

## On the installed iPhone 14 Pro

1. Repeat IMG_8267.png by returning through Options before White moves. Compare ordinary touch, keyboard and VoiceOver focus. Check that the ivory ring tracks the correct element, and that cancellation restores focus without scroll jumps.
2. Use actual default and accessibility text sizes. With Femi selected, scroll to Import, paste invalid and valid PGN with the keyboard up, dismiss it, then check Options, report, Records and the last course row above the indicator. Verify every 44 pt target, especially adjacent notation, colour choices and sheet exits. Check narrow tab and action labels with Larger Text and Bold Text.
3. At low and high brightness, inspect Sage, Walnut and Slate, especially d1, a1 selected, a7–a5, c6 as a capture, and the black crown on green. Flip and repeat. Check OLED separation of floor, cards and disabled rows in a dark room. PNG pixels cannot establish black crush, glare or perceived depth.
4. Compare normal ProMotion with Limit Frame Rate enabled, Low Power Mode off. Confirm actual cadence with a device trace if available. A setting alone cannot certify 120 Hz. Repeat cold and warm, with feedback and evaluation on. Tap and drag captures, undo immediately, interrupt handover, open Options then Home and tap a tab early. Feel for a jump at pickup, double landing, a moving board edge, a swallowed tap, two competing slides or feedback arriving against the wrong position. Repeat with Reduce Motion and expect immediate swaps or brief fades.
5. Listen on the speaker after first launch and foregrounding. Compare capture, checking capture, promotion, castle, mate and wrong puzzle. Confirm silence when disabled. Check real VoiceOver square selection, legal targets, promotion, Plan and Erase, one check refusal, report graph activation, review score spoken once, retry and focus return. No simulated vibration expected. Use disposable play data for destructive or failure paths.

## Build briefs

### 1 · Maintain square legibility through state changes

Work in strikeadeal/neutrochess on a new branch from main. Read README.md, DECISIONS.md sections Portrait polish, Rules and Accessibility, src/styles.css square paint, src/pieces.js and board rendering in src/app.js. Use review/2026-12-design/IMG_8273.png and captures 30, 52, 79–82 as baselines. At 393×852 with 59/34 insets the dark-square white coordinates fall to about 2.2–2.3:1 on selection and legal dots to about 1.75:1 on ordinary dark squares.

Make coordinate ink independent of destructive overlay blending and give legal dots and occupied targets a distinct edge. Target 4.5:1 for small text and 3:1 for essential non-text cues against adjacent colours. Verify both orientations in all three themes on plain, last, selected, hint, check, marked and target squares, including overlaps. Keep current geometry, 64 named buttons, keyboard focus, VoiceOver, promotion, drag, Plan, animation timing and saved preferences. No new downloads, moving filters or idle loops. Use original local artwork only.

Deliver a focused PR with contrast calculations, paired WebKit captures at 17 and 28 px root, before/after device checklist, build and relevant board, Plan and accessibility regression results. Include a1 rook, d1 queen, a7–a5 and Bb5 taking Nc6. Check Reduce Motion. Do not change rules, hit testing or saves.

### 2 · Make Home unambiguous at zero moves

In strikeadeal/neutrochess branch from main. Read README.md, DECISIONS.md Home and the five ways to play, Accessibility and Saves, then src/app.js renderStart, refreshResume, fillNext and src/index.html Home. Reproduce review/2026-12-design/IMG_8267.png and capture 54 by starting Femi as White and returning through Options before moving. The same card says Continue and Not started, with New game vs Femi below.

Use the saved position, seat and side to move for the hero. Use a first-move invitation on untouched standard games, clear set-position language for imports and Continue for played games. Keep named two-player turns, random colour resolution, finished games and Story separate. Add a concise setup distinction to the existing New game row using current setup. Align visible and spoken meaning. Keep the same routes, replacement guards, single feature, real thumbnail, six tabs, activity heading, focus ring, scroll position and 44 pt targets. No second CTA, storage change, remote asset, new motion or speech duplication.

Deliver one PR with coverage for zero moves, Black to play, a set position, two players, a played game, simultaneous saves and a lone result. Compare phone and WebKit at 393×852, 59/34 insets, 17 and 28 px roots. Verify keyboard and VoiceOver return, reduced motion, offline build and Home/navigation tests. Show the before and after copy and captures.

### 3 · Make unavailable Options commands recognisable

Start from main in strikeadeal/neutrochess. Read README.md, DECISIONS.md Accessibility and Portrait polish, src/index.html sheet-options, src/app.js around opt-share and opt-report, and src/styles.css row and disabled selectors. Compare review/2026-12-design/IMG_8274.png and both sizes of 53, 83, 99, 106 and 107. Open Options before and after the first move. Share and Game report can look identical to enabled Flip while disabled.

Style disabled game rows locally, with readable secondary ink and concise visible eligibility text derived from the actual reason. Account for practice, read-only and unavailable states. Match the accessible description without repeating it. Keep native disabled semantics, existing eligibility, tab order, focus return and action order. Never dim enabled preferences or remove the route to finished reports. Keep 44 pt targets, scrollable content, bottom inset and reduced motion. No new assets, network dependency, idle animation, moving filters, storage or rule changes.

Deliver one PR with 393×852 WebKit evidence at 59/34 insets and 17/28 px roots. Exercise untouched, live, completed, reopened, two-player, puzzle and drill positions. Verify Close is reachable, Share enables only when valid, finished report opens, controls announce correctly on the phone, and build and relevant navigation/review tests pass.

## Implementation status

| Rank | Status | PR | Notes |
|---|---|---|---|
| 2 | Fixed | [#63](https://github.com/strikeadeal/neutrochess/pull/63) | Untouched games read "Play …" with seat and turn; imports and Play here say so; New game row shows the next set-up. No save change. |
| 3 | Fixed | [#64](https://github.com/strikeadeal/neutrochess/pull/64) | Disabled Options rows dim to new token `--text-off` and say when they work; same eligibility. |
| 4 | Fixed | [#65](https://github.com/strikeadeal/neutrochess/pull/65) | The fade is now token `--fade` (16 px, every pinned start button); key and plate gaps tightened on Computer. Import's title clears the fade at the phone's line breaks (emulated in WebKit). |
| 5 | Fixed | [#66](https://github.com/strikeadeal/neutrochess/pull/66) | Home stays until a puzzle exists; Start becomes Try again and the puzzle rows say why, announced once. Next no longer counts a miss when the set can't load. No save change. |
| 6 | Fixed | [#67](https://github.com/strikeadeal/neutrochess/pull/67) | Unchecked counts show a dash read as “not checked”; partial counts say their reach; the plot hint appears with a trace; a finished report names its biggest swing among the key moments. No new analysis. |
| 7 | Fixed | [#68](https://github.com/strikeadeal/neutrochess/pull/68) | Seven phase- or event-specific result lines replaced with in-voice lines true for any result of that kind, including Ofori’s “I’ll take the point. Another game?”. Factual verdict unchanged; a unit test guards the wording. |
| 8 | Fixed | [#69](https://github.com/strikeadeal/neutrochess/pull/69) | With a puzzle saved, the settings heading reads “For your next puzzle” and the pinned button names the saved puzzle’s goal and side; its rating stays in the spoken name. Daily row and layout unchanged; no second start button. |
| 9 | Fixed | [#70](https://github.com/strikeadeal/neutrochess/pull/70) | Rows say “Original lines learnt · N new” or “All N lines learnt”, with due only at the right edge; the pinned button’s course is marked “Up next” with a short brass rule; a course opened from a report marks the matched line “From your game” for that visit. Order and destinations unchanged. |
| 10 | Fixed | [#71](https://github.com/strikeadeal/neutrochess/pull/71) | At rest the move list shows the token cut on its left whole when nothing whole is pushed out; otherwise only cut tokens are hidden until the list moves. A focused token always shows; scrolling, taps and the brass chip unchanged. |
| 11 | Fixed | [#72](https://github.com/strikeadeal/neutrochess/pull/72) | Recent games rows end with Home’s chevron and keep date and time on one line; with no games, the computer and Story tables fold behind their section lines. Names, order and records unchanged. The “1 day” quick win (W98) was already on main. |
| 15 | Fixed | [#79](https://github.com/strikeadeal/neutrochess/pull/79) | Two labelled seats replace the floating v. The handover leads and individual counts and accuracy follow. No saved data changes. |

## Paired capture index

Built main with npm ci and npm run build (5399d854e3), served locally under /neutrochess/. Browser plugin not available. Used the requested Playwright 1.63 WebKit on Linux. Portrait 393×852 CSS pixels with debugsafe=59,34, 2× stills, default root and 28 px root following [the repository harness](tools/module-shots.mjs). Linux substitutes fonts, here even giving headings a sans-like appearance, and omits the iOS status and gesture indicators. A root override simulates scaling only. Compare in the installed app before changing line breaks.

103 paired states. W01–50 follow the polish numbering, omitting the same four duplicate opponent variations. W51 onward use additional temporary Playwright scenarios against the same build. Fresh browser contexts and synthetic positions only. No player saves used. W60–66 use a resigned six-ply game reopened through Records. W69–73 and W78 cover blocked or delayed worker assets and blocked puzzle data in isolated contexts. W91–95 follow the existing endStory test hook. W96–98 repeat a fixture to stress the history list. Native share, keyboard, system install prompts and OS accessibility surfaces are outside this browser evidence.

| ID | State | Default | Large |
|---|---|---|---|
| W01 | First launch | [17](review/2026-12-design/393-01-first-launch.jpg) | [28](review/2026-12-design/393-large-01-first-launch.jpg) |
| W02 | Home with four activities | [17](review/2026-12-design/393-02-home-everything-in-progress.jpg) | [28](review/2026-12-design/393-large-02-home-everything-in-progress.jpg) |
| W03 | Home scrolled to Progress | [17](review/2026-12-design/393-03-home-everything-in-progress-end.jpg) | [28](review/2026-12-design/393-large-03-home-everything-in-progress-end.jpg) |
| W04 | Returning player | [17](review/2026-12-design/393-04-home-returning.jpg) | [28](review/2026-12-design/393-large-04-home-returning.jpg) |
| W05 | Computer | [17](review/2026-12-design/393-05-computer.jpg) | [28](review/2026-12-design/393-large-05-computer.jpg) |
| W06 | Computer at the end of setup | [17](review/2026-12-design/393-06-computer-end.jpg) | [28](review/2026-12-design/393-large-06-computer-end.jpg) |
| W07 | Two players | [17](review/2026-12-design/393-07-two-players.jpg) | [28](review/2026-12-design/393-large-07-two-players.jpg) |
| W08 | Story | [17](review/2026-12-design/393-08-story.jpg) | [28](review/2026-12-design/393-large-08-story.jpg) |
| W09 | Puzzles | [17](review/2026-12-design/393-09-puzzles.jpg) | [28](review/2026-12-design/393-large-09-puzzles.jpg) |
| W10 | Courses | [17](review/2026-12-design/393-10-courses.jpg) | [28](review/2026-12-design/393-large-10-courses.jpg) |
| W11 | Courses at the end of the list | [17](review/2026-12-design/393-11-courses-end.jpg) | [28](review/2026-12-design/393-large-11-courses-end.jpg) |
| W16 | The Ladder | [17](review/2026-12-design/393-16-added-ladder.jpg) | [28](review/2026-12-design/393-large-16-added-ladder.jpg) |
| W17 | Lower rungs | [17](review/2026-12-design/393-17-added-ladder-end.jpg) | [28](review/2026-12-design/393-large-17-added-ladder-end.jpg) |
| W18 | Opponent introduction | [17](review/2026-12-design/393-18-added-story-card.jpg) | [28](review/2026-12-design/393-large-18-added-story-card.jpg) |
| W19 | Story after the ladder grew | [17](review/2026-12-design/393-19-added-story-from-before.jpg) | [28](review/2026-12-design/393-large-19-added-story-from-before.jpg) |
| W20 | Club news | [17](review/2026-12-design/393-20-added-news-card.jpg) | [28](review/2026-12-design/393-large-20-added-news-card.jpg) |
| W21 | Empty Records | [17](review/2026-12-design/393-21-empty.jpg) | [28](review/2026-12-design/393-large-21-empty.jpg) |
| W22 | Records with results | [17](review/2026-12-design/393-22-records.jpg) | [28](review/2026-12-design/393-large-22-records.jpg) |
| W23 | Settings | [17](review/2026-12-design/393-23-settings.jpg) | [28](review/2026-12-design/393-large-23-settings.jpg) |
| W24 | Options | [17](review/2026-12-design/393-24-options.jpg) | [28](review/2026-12-design/393-large-24-options.jpg) |
| W25 | About and licences | [17](review/2026-12-design/393-25-about.jpg) | [28](review/2026-12-design/393-large-25-about.jpg) |
| W26 | PGN import | [17](review/2026-12-design/393-26-import.jpg) | [28](review/2026-12-design/393-large-26-import.jpg) |
| W27 | Resignation | [17](review/2026-12-design/393-27-resign.jpg) | [28](review/2026-12-design/393-large-27-resign.jpg) |
| W28 | End a two-player game | [17](review/2026-12-design/393-28-end.jpg) | [28](review/2026-12-design/393-large-28-end.jpg) |
| W29 | Replace a game | [17](review/2026-12-design/393-29-replace.jpg) | [28](review/2026-12-design/393-large-29-replace.jpg) |
| W30 | Selected knight | [17](review/2026-12-design/393-30-game.jpg) | [28](review/2026-12-design/393-large-30-game.jpg) |
| W31 | Promotion on the h-file | [17](review/2026-12-design/393-31-promotion.jpg) | [28](review/2026-12-design/393-large-31-promotion.jpg) |
| W32 | Engine hint | [17](review/2026-12-design/393-32-hint.jpg) | [28](review/2026-12-design/393-large-32-hint.jpg) |
| W33 | Live feedback | [17](review/2026-12-design/393-33-feedback.jpg) | [28](review/2026-12-design/393-large-33-feedback.jpg) |
| W34 | Checkmate result | [17](review/2026-12-design/393-34-result.jpg) | [28](review/2026-12-design/393-large-34-result.jpg) |
| W35 | Game report | [17](review/2026-12-design/393-35-report.jpg) | [28](review/2026-12-design/393-large-35-report.jpg) |
| W36 | Review at a mistake | [17](review/2026-12-design/393-36-review.jpg) | [28](review/2026-12-design/393-large-36-review.jpg) |
| W37 | Finished board | [17](review/2026-12-design/393-37-final.jpg) | [28](review/2026-12-design/393-large-37-final.jpg) |
| W38 | Italian Game | [17](review/2026-12-design/393-38-course.jpg) | [28](review/2026-12-design/393-large-38-course.jpg) |
| W39 | Drill | [17](review/2026-12-design/393-39-drill.jpg) | [28](review/2026-12-design/393-large-39-drill.jpg) |
| W40 | Puzzle hint | [17](review/2026-12-design/393-40-puzzle.jpg) | [28](review/2026-12-design/393-large-40-puzzle.jpg) |
| W41 | Solved puzzle | [17](review/2026-12-design/393-41-solved.jpg) | [28](review/2026-12-design/393-large-41-solved.jpg) |
| W42 | Prologue | [17](review/2026-12-design/393-42-prologue.jpg) | [28](review/2026-12-design/393-large-42-prologue.jpg) |
| W43 | Plan | [17](review/2026-12-design/393-43-plan.jpg) | [28](review/2026-12-design/393-large-43-plan.jpg) |
| W44 | Learn | [17](review/2026-12-design/393-44-lesson.jpg) | [28](review/2026-12-design/393-large-44-lesson.jpg) |
| W45 | Pass and play | [17](review/2026-12-design/393-45-duo.jpg) | [28](review/2026-12-design/393-large-45-duo.jpg) |
| W46 | Story game | [17](review/2026-12-design/393-46-story-game.jpg) | [28](review/2026-12-design/393-large-46-story-game.jpg) |
| W47 | Challenge | [17](review/2026-12-design/393-47-challenge.jpg) | [28](review/2026-12-design/393-large-47-challenge.jpg) |
| W48 | Boss challenge | [17](review/2026-12-design/393-48-boss.jpg) | [28](review/2026-12-design/393-large-48-boss.jpg) |
| W49 | Completed ladder | [17](review/2026-12-design/393-49-finished-ladder.jpg) | [28](review/2026-12-design/393-large-49-finished-ladder.jpg) |
| W50 | Try again | [17](review/2026-12-design/393-50-try-again.jpg) | [28](review/2026-12-design/393-large-50-try-again.jpg) |
| W51 | Femi after 4…Bb4 with evaluation | [17](review/2026-12-design/393-51-femi.jpg) | [28](review/2026-12-design/393-large-51-femi.jpg) |
| W52 | Selected a1 rook | [17](review/2026-12-design/393-52-edge.jpg) | [28](review/2026-12-design/393-large-52-edge.jpg) |
| W53 | Options in live Femi game | [17](review/2026-12-design/393-53-live-options.jpg) | [28](review/2026-12-design/393-large-53-live-options.jpg) |
| W54 | Zero moves and saved puzzle | [17](review/2026-12-design/393-54-zero.jpg) | [28](review/2026-12-design/393-large-54-zero.jpg) |
| W55 | Femi setup with evaluation | [17](review/2026-12-design/393-55-computer.jpg) | [28](review/2026-12-design/393-large-55-computer.jpg) |
| W56 | Saved puzzle and next settings | [17](review/2026-12-design/393-56-continue.jpg) | [28](review/2026-12-design/393-large-56-continue.jpg) |
| W57 | Rating explanation expanded | [17](review/2026-12-design/393-57-rating.jpg) | [28](review/2026-12-design/393-large-57-rating.jpg) |
| W58 | Empty import | [17](review/2026-12-design/393-58-blank.jpg) | [28](review/2026-12-design/393-large-58-blank.jpg) |
| W59 | Illegal PGN | [17](review/2026-12-design/393-59-illegal.jpg) | [28](review/2026-12-design/393-large-59-illegal.jpg) |
| W60 | Recent resignation in Records | [17](review/2026-12-design/393-60-history.jpg) | [28](review/2026-12-design/393-large-60-history.jpg) |
| W61 | Reopened result | [17](review/2026-12-design/393-61-reopened.jpg) | [28](review/2026-12-design/393-large-61-reopened.jpg) |
| W62 | Reopened report and evaluation swing | [17](review/2026-12-design/393-62-swing.jpg) | [28](review/2026-12-design/393-large-62-swing.jpg) |
| W63 | Report scrolled to last category | [17](review/2026-12-design/393-63-summary.jpg) | [28](review/2026-12-design/393-large-63-summary.jpg) |
| W64 | Reopened review entry | [17](review/2026-12-design/393-64-replay.jpg) | [28](review/2026-12-design/393-large-64-replay.jpg) |
| W65 | Missed chance selected | [17](review/2026-12-design/393-65-miss.jpg) | [28](review/2026-12-design/393-large-65-miss.jpg) |
| W66 | Accepted alternative in retry | [17](review/2026-12-design/393-66-retry.jpg) | [28](review/2026-12-design/393-large-66-retry.jpg) |
| W67 | Check | [17](review/2026-12-design/393-67-check.jpg) | [28](review/2026-12-design/393-large-67-check.jpg) |
| W68 | Refusal while in check | [17](review/2026-12-design/393-68-refusal.jpg) | [28](review/2026-12-design/393-large-68-refusal.jpg) |
| W69 | Evaluation pending | [17](review/2026-12-design/393-69-loading.jpg) | [28](review/2026-12-design/393-large-69-loading.jpg) |
| W70 | Result analysis starting | [17](review/2026-12-design/393-70-analysing.jpg) | [28](review/2026-12-design/393-large-70-analysing.jpg) |
| W71 | Report waiting for worker | [17](review/2026-12-design/393-71-pending.jpg) | [28](review/2026-12-design/393-large-71-pending.jpg) |
| W72 | Report after worker failure | [17](review/2026-12-design/393-72-failed.jpg) | [28](review/2026-12-design/393-large-72-failed.jpg) |
| W73 | Puzzle load failure toast | [17](review/2026-12-design/393-73-no-data.jpg) | [28](review/2026-12-design/393-large-73-no-data.jpg) |
| W74 | Puzzle solution played | [17](review/2026-12-design/393-74-solution.jpg) | [28](review/2026-12-design/393-large-74-solution.jpg) |
| W75 | Plan arrow and marked square | [17](review/2026-12-design/393-75-arrow.jpg) | [28](review/2026-12-design/393-large-75-arrow.jpg) |
| W76 | Story prologue, second beat | [17](review/2026-12-design/393-76-chapter.jpg) | [28](review/2026-12-design/393-large-76-chapter.jpg) |
| W77 | Story rules | [17](review/2026-12-design/393-77-intro.jpg) | [28](review/2026-12-design/393-large-77-intro.jpg) |
| W78 | Puzzle load failure after toast | [17](review/2026-12-design/393-78-stranded.jpg) | [28](review/2026-12-design/393-large-78-stranded.jpg) |
| W79 | Bishop legal targets including capture | [17](review/2026-12-design/393-79-capture.jpg) | [28](review/2026-12-design/393-large-79-capture.jpg) |
| W80 | Flipped board | [17](review/2026-12-design/393-80-flipped.jpg) | [28](review/2026-12-design/393-large-80-flipped.jpg) |
| W81 | Walnut with edge highlights | [17](review/2026-12-design/393-81-walnut.jpg) | [28](review/2026-12-design/393-large-81-walnut.jpg) |
| W82 | Slate with edge highlights | [17](review/2026-12-design/393-82-slate.jpg) | [28](review/2026-12-design/393-large-82-slate.jpg) |
| W83 | Options before first move | [17](review/2026-12-design/393-83-no-moves.jpg) | [28](review/2026-12-design/393-large-83-no-moves.jpg) |
| W84 | Two-player agreed draw | [17](review/2026-12-design/393-84-draw.jpg) | [28](review/2026-12-design/393-large-84-draw.jpg) |
| W85 | First room | [17](review/2026-12-design/393-85-room.jpg) | [28](review/2026-12-design/393-large-85-room.jpg) |
| W86 | Final door | [17](review/2026-12-design/393-86-door.jpg) | [28](review/2026-12-design/393-large-86-door.jpg) |
| W87 | Boss arrival | [17](review/2026-12-design/393-87-arrival.jpg) | [28](review/2026-12-design/393-large-87-arrival.jpg) |
| W88 | Boss introduction | [17](review/2026-12-design/393-88-neutro.jpg) | [28](review/2026-12-design/393-large-88-neutro.jpg) |
| W89 | Final challenge | [17](review/2026-12-design/393-89-final-rung.jpg) | [28](review/2026-12-design/393-large-89-final-rung.jpg) |
| W90 | Boss board | [17](review/2026-12-design/393-90-boss-game.jpg) | [28](review/2026-12-design/393-large-90-boss-game.jpg) |
| W91 | Victory dialogue | [17](review/2026-12-design/393-91-onward.jpg) | [28](review/2026-12-design/393-large-91-onward.jpg) |
| W92 | Your plate | [17](review/2026-12-design/393-92-plate.jpg) | [28](review/2026-12-design/393-large-92-plate.jpg) |
| W93 | Emil finale | [17](review/2026-12-design/393-93-emil.jpg) | [28](review/2026-12-design/393-large-93-emil.jpg) |
| W94 | Pip finale | [17](review/2026-12-design/393-94-pip.jpg) | [28](review/2026-12-design/393-large-94-pip.jpg) |
| W95 | Story complete | [17](review/2026-12-design/393-95-ending.jpg) | [28](review/2026-12-design/393-large-95-ending.jpg) |
| W96 | Five recent games | [17](review/2026-12-design/393-96-recent.jpg) | [28](review/2026-12-design/393-large-96-recent.jpg) |
| W97 | Earlier games expanded | [17](review/2026-12-design/393-97-earlier.jpg) | [28](review/2026-12-design/393-large-97-earlier.jpg) |
| W98 | Records end | [17](review/2026-12-design/393-98-records-end.jpg) | [28](review/2026-12-design/393-large-98-records-end.jpg) |
| W99 | Options end | [17](review/2026-12-design/393-99-options-end.jpg) | [28](review/2026-12-design/393-large-99-options-end.jpg) |
| W100 | Drag in flight | [17](review/2026-12-design/393-100-drag.jpg) | [28](review/2026-12-design/393-large-100-drag.jpg) |
| W101 | Report course match | [17](review/2026-12-design/393-101-link.jpg) | [28](review/2026-12-design/393-large-101-link.jpg) |
| W102 | Course opened from report | [17](review/2026-12-design/393-102-course.jpg) | [28](review/2026-12-design/393-large-102-course.jpg) |
| W103 | Rejected retry | [17](review/2026-12-design/393-103-wrong.jpg) | [28](review/2026-12-design/393-large-103-wrong.jpg) |
| W104 | Puzzle before hints | [17](review/2026-12-design/393-104-puzzle-start.jpg) | [28](review/2026-12-design/393-large-104-puzzle-start.jpg) |
| W105 | Puzzle blunder | [17](review/2026-12-design/393-105-miss.jpg) | [28](review/2026-12-design/393-large-105-miss.jpg) |
| W106 | Puzzle Options | [17](review/2026-12-design/393-106-practice-options.jpg) | [28](review/2026-12-design/393-large-106-practice-options.jpg) |
| W107 | Two-player Options | [17](review/2026-12-design/393-107-duo-options.jpg) | [28](review/2026-12-design/393-large-107-duo-options.jpg) |
