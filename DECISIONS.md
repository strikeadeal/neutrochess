# How NeutroChess works now

Read this with [README.md](README.md). The [old section index](#old-section-index) takes you from a code comment such as §24 to the current decision and the original entry in [DECISIONS-HISTORY.md](DECISIONS-HISTORY.md). Open phone checks are in [VERIFICATION.md](VERIFICATION.md).

## Portrait polish

### Audit before implementation

I built 5989e0c and inspected 42 states at both 17 and 28 px root in Playwright WebKit, 393 × 852 with 59/34 pt simulated insets. The [comparison plates](review/polish/) put that build on the left. Ranked by frequency and impact on the next decision, with each link pointing to its evidence.

1. [Drill](review/polish/393-39-drill.jpg), [promotion](review/polish/393-31-promotion.jpg) and [play](review/polish/393-30-game.jpg). The black king sinks into its charcoal disc and captured black pieces look like smudges. An empty capture line holds the opponent name too high. The active move barely separates from its neighbours and the small white ranks on sage lack contrast. These are cues you use every turn.
2. [First launch](review/polish/393-01-first-launch.jpg), [returning](review/polish/393-02-home-everything-in-progress.jpg), [large](review/polish/393-large-01-first-launch.jpg). Play Pip and Challenge Pip sit almost together without explaining the difference. The shortcut reports feedback but omits colour visually. Section titles and actions have almost identical weight. Repeated tab icons compete with counts, the play triangle is off centre and the round tools turn into ovals on their own line at large text.
3. [Courses](review/polish/393-10-courses.jpg), [Story](review/polish/393-08-story.jpg), [Computer](review/polish/393-05-computer.jpg), [Two players](review/polish/393-large-07-two-players.jpg) and [Puzzles](review/polish/393-09-puzzles.jpg). A gradient and lip on almost every row flatten the hierarchy. Due appears twice. Checks, rings and names crowd one another. Random alone wraps its symbol. The empty circle beside the daily looks like a switch and “1 day in a row so far” reads like generated copy.
4. [Result](review/polish/393-34-result.jpg), [large confirmation](review/polish/393-large-29-replace.jpg), [Records](review/polish/393-22-records.jpg), [Settings](review/polish/393-23-settings.jpg). The verdict gets little more emphasis than the transcript. Sheet headings, body and buttons stay small when rows grow. The fake drag handles suggest a gesture the app lacks. Records scroll behind the indicator and switch tracks are faint.
5. [Introduction](review/polish/393-18-added-story-card.jpg), [line-up](review/polish/393-06-computer-end.jpg). Identical eyes, brow and smile geometry make even sharply different personalities look interchangeable. Strong shadows and double rings shout over a quiet quotation.
6. [Ladder](review/polish/393-16-added-ladder.jpg), [Options](review/polish/393-24-options.jpg). Press filters and grey portrait filters ride moving panels. Timings and material recipes are scattered and some early size declarations are immediately overridden. Preserve interruptible transforms and the instant feedback line.

### References and principles

In [Lichess Mobile’s broadcast view](https://lichess.org/mobile) the positions themselves identify games, with compact labels directly attached. Give the real position space and align repeated data so the eye can stay in one column. In [Mini Metro’s gallery](https://dinopoloclub.com/games/mini-metro/) coloured routes carry the information while stations remain legible by silhouette. Spend brass on action and selection, retain outline, tick and text cues, and quiet the surfaces underneath. Both observations come from the publishers’ screenshots. No assets imported.

### Implementation, in audit order

1. **Fixed.** The seat king sits on ivory. A light stroke is part of the small black SVGs on charcoal, leaving moving pieces untouched. Empty top capture rows collapse. The current move gets brass text and a tinted field. Deeper Sage and Slate bring white coordinates above 4.5:1 on ordinary dark squares. Selection and last-move overlays still change the local contrast. Promotion now reads as one file of four choices, with the rounded ends following orientation.
2. **Fixed.** A low-contrast checker pattern distinguishes the playable Home panel. The computer shortcut shows the mode, colour and feedback. The ladder invitation names Story. Small section labels, lighter icon weight and tabular figures separate progress from actions. Header tools stay 44 pt circles. The real position remains the illustration when resuming. Another banner or a second start button would push progress out of reach.
3. **Fixed.** Course diagrams align along a common rule, with due shown once at the trailing edge and retained in the accessible name. Story keeps the individual plates because their sequence matters. Only the next plate has the strong border. Portrait checks sit further inside the line-up. The colour selector caps its label size so the three icons stay together. A chevron leads into today’s puzzle until the completion check replaces it. A single prior day gets a sentence of its own.
4. **Fixed.** Separate the result, method and accuracy by size and spacing. Headings, notes and buttons grow with the sheet, with bounded sizes for narrow pairs. Remove the inert grabbers. Stop sheet content and Records and Settings above the bottom inset. Keep the material behind the indicator with an unblurred edge. Switches show position and contrast in both states.
5. **Fixed within the original set.** Draw a few different expressions with simple paths and bring the hair in front of the brows. Simplify the Story frame and balance the quotation. Keep the existing colours, hair, clothing and robot for recognition across saves. Bespoke full scenes would need to work at both 22 and 128 pt and add nothing to the position.
6. **Fixed in code.** Shared visual values live at the head of `src/styles.css`, including board swatches, scale, gaps, corners, shadows and CSS transitions. `LOOK.motion` owns script timings and supplies the CSS move duration too. SVG-specific paint stays with the artwork. Deduplicated sprite sizing, removed filters, and kept screen and sheet travel on transforms with shorter settling times. Thinking dots and the hint pulse run only while work is pending. No continuous rendering loop. Installed compositing and frame delivery remain device checks.

**Deliberately left alone.** The six fixed tab labels, square hit testing, board footprint, handover, action order and speaker text remain familiar. A larger fixed bar takes board space. Redrawing the pieces risks losing recognition during fast turns. The three board themes, system fonts, saved preferences, engine, speech hooks and all routes stay local. No new runtime downloads.

<a id="stack"></a>

## Stack and licences

Plain HTML, CSS and ES modules run offline on iOS 16 Safari or later. A dependency-free Node build copies `src/` to `dist/` and stamps the service worker with a hash of the release files so a file change triggers an update. GitHub Actions tests and publishes the build to Pages. React/Svelte and Vite were considered (§1). They would add downloads, parse time and dependency upgrades without solving the difficult parts of a 64-square UI.

The app code, pieces, portraits and icons are MIT. The named opening lines and puzzles are CC0. The bundled Stockfish build is GPL-3.0. The Lichess standard sounds are listed as non-free without a stated licence. The project is for private play. The README records the Stockfish source and notice obligations and the decision to replace the sounds before any public or commercial release. Playwright and local calibration tools are development tools (§14, §33).

<a id="engine"></a>

## Engine and opponent strength

**Stockfish 19 lite, single-threaded WebAssembly** (stockfish.js 19.0.1) supplies play, hints, review, live feedback, puzzle and retry verdicts, and course checks (§33, §39). The app's own `chess.js` remains the authority for legal moves, history and results. The published loader and wasm are bundled at relative paths under `src/stockfish/`, precached with the release and loaded in the worker. The UCI adapter in `engine.js` queues requests through `uci` and `isready`. Single-threaded avoids the COOP/COEP headers needed for `SharedArrayBuffer`, which GitHub Pages cannot send. The full network would add tens of megabytes and lite already meets the brief. The earlier house engine's material and piece-square tables survive for tunnel vision, where Stockfish offers no cheap static evaluation (§2).

**Two instances.** The play instance serves opponents, hints and puzzle or retry attempts. The coach starts on demand for review, feedback and confirmation of mistakes. Sharing one instance was rejected because feedback would interrupt or delay the opponent, and shared hash state would affect its play. Each gets 16 MB of hash and `ucinewgame` on a new game id. `stop` and a request epoch discard cancelled answers. Terminating on every cancellation would fetch and compile wasm again. The watchdog still replaces a stalled or broken worker. Depth and nodes set strength consistently across devices. Wall time is a protective cap (8 s normally, 6 s for Neutro, 2 s for a hint, 400 ms per review position, 500 ms per move judged for puzzles or retries).

**Two books with different jobs.** In casual computer play and Story, `repertoire.js` samples a weighted opening reply up to a preparation limit derived from the game id (Pip 1–2 full moves, Neutro 12–16). After leaving the repertoire or reaching that limit, Stockfish takes over. Most forks use archive counts with smoothing. The first reply to 1.e4 has character-specific weights including the French and Caro-Kann. The course coverage measurements used this repertoire as shipped (§36). Separately, the review's CC0 Lichess book identifies named opening positions, including transpositions, by position key through ply 16. UCI kept replay faster than SAN and the book is built in slices to protect taps (§19, §33).

**The level is the app's own choice.** For weakened levels, take Stockfish's top MultiPV moves from the last complete iteration, then pick by softmax temperature. Style leans by up to 40 cp among eligible moves. The mate-score clamp lets weaker players miss mates. Top-K was kept because unrestricted softmax made steps too steep (§4). Below Margit, one-ply tunnel vision can still miss a recapture, except Tomasz and Femi also check replies to the destination of the moved piece. From Margit up, tunnel vision is off and the 150 cp margin applies before style. Neutro plays Stockfish's `bestmove` at 600,000 nodes, with a 6 s cap. The ratings are approximate labels carried from calibration, with Neutro raised to 2700 when Stockfish took over. They are neither measured human ratings nor a claim about the exact steps between rungs (§12, §24, §33, §39).

| Opponent | Limit | Top | Temp (cp) | Tunnel vision |
|---|---:|---:|---:|---:|
| Pip | Depth 1 | 99 | 300 | 40% |
| Rosa | Depth 1 | 8 | 210 | 28% |
| Marco | Depth 2 | 7 | 160 | 18% |
| Priya | Depth 2 | 5 | 120 | 13% |
| Tomasz | Depth 3 | 4 | 75 | 6%, sees recapture |
| Femi | Depth 3 | 4 | 75 | 1.5%, sees recapture |
| Margit | Depth 3 | 4 | 75 | 0% |
| Joon | Depth 3 | 3 | 70 | 0% |
| Aiko | Depth 4 | 3 | 70 | 0% |
| Ines | 2,500 nodes | 3 | 42 | 0% |
| Dr. Ofori | 3,500 nodes | 3 | 34 | 0% |
| Emil | 8,000 nodes | 3 | 26 | 0% |
| Neutro | 600,000 nodes | 1 | 0 | 0% |

**Why the parser has two outputs (§39).** A stop batch can mix depths and bounds, and long searches can print partial batches between iterations. Comparing those lines made some moves look safe when the last complete iteration already saw the loss. Trying to salvage the finished subset depended on Stockfish's implicit search order. Weakened opponents compare a complete iteration. Hints, review, puzzles, Try again and Courses keep the last batch: the measured labels and verdicts were at least as good, and using the complete batch failed the course check. Neutro has its own `bestmove` path.

**Other weakening rejected (§33, §39).** `UCI_Elo` bottoms out at 1320, above the bottom five labels, and `Skill Level` adds random noise to its MultiPV picks, giving unnatural losing moves rather than the human-looking slips sought here. Slower phones should get the same level, so time is a cap rather than the strength setting. Smaller tunnel-vision rates still produced the same queen-for-minor error when triggered. Extending Tomasz's recapture look to stronger players still bypassed search, where shallow Stockfish already makes the right kind of mistake. Taking it away from Tomasz made him too strong at depth 2–3 or shallower than Priya at depth 1. Aiko at depth 6 without tunnel vision was too strong and depth 5 near the band edge. The strong node budgets stayed because no measurable strength had to be lost. One million nodes for Neutro was more work without a gain seen in the matches. The archive has the rejected settings and measured comparisons.

<a id="added"></a>

**Femi, Margit and Joon: three opponents between Tomasz and Aiko.** Femi (~1200, gambits), Margit (~1300, solid) and Joon (~1400, booked up) join the Computer line-up and the long tables of the ladder. They are levels `'5a'`, `'5b'` and `'5c'` in `MID_LEVELS`, named rather than numbered so levels 1–8 keep their numbers: saves, the repertoire's profiles and the tests key on them. `levelOf` resolves both. Every existing opponent keeps its id, settings, label, repertoire and portrait; a unit test pins them against the previous release.

**Why all three in one gap.** Tomasz to Aiko was the wall in 1000–2000: Aiko scores **93.4% ±1.7** against Tomasz (768 games, ≈ +460 bot Elo). The other steps there were already modest: Aiko → Ines 68.4% ±4.4 and Ines → Dr. Ofori 65.2% ±4.5 (384 games each). A rung inside either would leave two steps of roughly 59% (estimated by halving the measured step), too close for a player to feel or for a few hundred games to separate reliably. Priya → Tomasz is as steep bot against bot (95.3% ±2.9, 192 games), but a rung there could only be labelled 1000, the floor of the range, beside a label step of 300 rather than 400; and §24 kept the low steps because bot matches overstate them for a person, while the tactical ramp (mate in one, free queen) climbs smoothly up to Tomasz. So 1100 → 1500 becomes four steps of 61–67%, the same size as the steps above it.

**Settings: each knob moves from Tomasz's toward Aiko's, at depth 3.** Depth, top-K, temperature, tunnel vision and margin only: device-independent, and no `UCI_Elo` or `Skill Level`. Femi is Tomasz with tunnel vision cut from 6% to 1.5%; he keeps Tomasz's recapture look, so §39's queen-for-a-minor fix still holds. Margit turns tunnel vision off and adds Aiko's 150 cp margin. Joon also narrows to Aiko's choice (top 3, temperature 70) but stays at depth 3. Their styles are leans within the eligible moves, as for the others: Femi aggression 1.4 with open games, the Sicilian and the Scandinavian against 1.e4 (preparation 5–8 full moves); Margit 0.7 with the French and the Caro-Kann (6–8); Joon no lean, main lines from the 1400–1899 book (6–9). Every match below plays each level with its character's style, as the app does (`calibrate.mjs` gained this; before, its matches had none).

Settings tried and rejected (each 192 games against Tomasz and against Aiko, bot Elo against each):

| Setting | v Tomasz | v Aiko | Why not |
|---|---:|---:|---|
| Tomasz + 150 cp margin | +16 | −326 | Indistinguishable from Tomasz |
| Depth 3, top 4, 75, tunnel vision 3%, recapture | +87 | −342 | Kept as Femi's shape; 3% left him only 58.5% over Tomasz |
| Depth 4, top 4, 75, margin, no tunnel vision | +330 | −174 | No better a fit for the third rung than depth 3 with Aiko's top 3 and temperature 70 (+296, −118), and depth 4 is Aiko's own search |
| Femi at tunnel vision 2% / 1% | 62.8% / 68.2% | – | Margit then scored 66.8% / 63.4% over him; 1.5% split the two steps most evenly (65.9%, 65.5% at 384 games) |

**Calibration.** Bot against bot, `node tools/calibrate.mjs pair`, 12 openings, colours alternating, eight runs with different seeds per step. Scores are the higher rung's, with a 95% interval from the per-game variance; Elo is the bot scale, before mapping to labels.

| Step | Games | W–D–L | Score | 95% interval | Bot Elo (95%) |
|---|---:|---|---:|---|---|
| Femi v Tomasz | 768 | 475–33–260 | 64.0% | ±3.3 | +100 (+75 to +125) |
| Margit v Femi | 768 | 493–31–244 | 66.2% | ±3.3 | +117 (+92 to +143) |
| Joon v Margit | 768 | 451–41–276 | 61.4% | ±3.3 | +81 (+56 to +106) |
| Aiko v Joon | 768 | 486–59–223 | 67.1% | ±3.2 | +124 (+100 to +150) |

Every new rung beats the rung below it and loses to the rung above, each with the whole interval clear of 50%. The cross matches agree (384 games each): Margit v Tomasz 77.3% ±4.1, Joon v Tomasz 85.9% ±3.4, Joon v Femi 79.3% ±4.0, Aiko v Femi 85.4% ±3.4, Aiko v Margit 77.2% ±4.0.

**Labels.** A weighted least-squares fit of all ten pairs (residuals within ±26 Elo) puts them +103 ±20, +224 ±22 and +313 ±24 above Tomasz, with Aiko at +436 ±25. On the labels' scale (Tomasz 1100 and Aiko 1500, as §12 and §33 anchor them, the bot scale shrunk to fit) that is **Femi 1194 ±18, Margit 1306 ±20, Joon 1387 ±22**, labelled 1200, 1300 and 1400. The label steps of 100 predict 64% per step; the measured steps are 61–67%. Like every label here, they are bot-against-bot, not human ratings.

**Material blunders (§39's measure): none out of character.** `calibrate.mjs blunders`, each level 24 games against the rung above and 24 against Stockfish at 50,000 nodes, every move judged by native Stockfish 16 (60,000-node screen, 1,500,000-node confirmation); then `patterns` over 120 more games against the rung above. §39's rule: a kind of blunder is out of character at three times the rate of humans of that rating or more.

| Level (label) | Games | Per game | Per 40 live moves | Causes | Queen for a minor, judged runs | Per 100 games (method b, 120 games) | Humans of that rating: per 40 moves; queen for a minor per 100 |
|---|---:|---:|---:|---|---|---:|---|
| Tomasz (1100), §39 | 24 | 0.50 | – | horizon 0.46, tunnel 0.04 | 1 (horizon) | 0 | 1000–1200: 1.70; 1.4 |
| Femi (1200) | 48 | 0.54 | 0.79 | horizon 25, tunnel 1 | 1 (horizon) | 0.8 (1) | 1000–1200: 1.70; 1.4 |
| Margit (1300) | 48 | 0.52 | 0.78 | horizon 25 | 1 (horizon) | 0 | between the two bands |
| Joon (1400) | 48 | 0.23 | 0.30 | horizon 11 | 0 | 0 | 1400–1600: 1.59; 0.6 |
| Aiko (1500), §39 | 48 | 0.23 | – | horizon | 0 | 0 | 1400–1600: 1.59; 0.6 |

All three drop material less often than humans of their rating, and the queen for a minor is at or below the human rate. Both queen captures in the judged runs came from the level's own search against Stockfish, not tunnel vision: Femi's Qxd5 is the poisoned pawn from −3.15 that §39 left in Tomasz's games, Margit's a Qxd5 from −0.78. Hung pieces to captures alone (method b) fall with the rungs: 0.94, 0.79 and 0.66 per 40 moves (Tomasz 1.39 in §39). Femi's tunnel vision fired 0.67 times a game and caused one material blunder in 48 games.

**The existing levels, re-checked.** Their settings are unchanged (pinned by unit test), so a rerun can only show noise, and it does: each scores within its 95% interval of 50% against itself as the previous release built it (`cur:`, `33979fd`, 96 games each, with style). Pip 52.6% ±7.6, Rosa 54.2% ±8.6, Marco 41.7% ±9.2, Priya 50.5% ±9.6, Tomasz 49.0% ±9.6, Aiko 53.1% ±9.7, Ines 46.9% ±9.6, Dr. Ofori 42.7% ±9.4, Emil 57.8% ±8.8; Neutro drew all 8 against its old self (the same moves: it plays Stockfish's best move). Their steps on the ladder (below) keep the order and sizes §33 and §39 measured, so their labels stand.

**The ladder, step by step** (the higher rung's score against the one below; this build, with styles):

| Step | Before (10 rungs) | After (13 rungs) | Games |
|---|---|---|---:|
| Rosa v Pip | 89.8% ±3.3 | the same | 192 |
| Marco v Rosa | 82.6% ±4.9 | the same | 192 |
| Priya v Marco | 78.1% ±5.7 | the same | 192 |
| Tomasz v Priya | 95.3% ±2.9 | the same | 192 |
| Aiko v Tomasz | **93.4% ±1.7** | – | 768 |
| Femi v Tomasz | – | 64.0% ±3.3 | 768 |
| Margit v Femi | – | 66.2% ±3.3 | 768 |
| Joon v Margit | – | 61.4% ±3.3 | 768 |
| Aiko v Joon | – | 67.1% ±3.2 | 768 |
| Ines v Aiko | 68.4% ±4.4 | the same | 384 |
| Dr. Ofori v Ines | 65.2% ±4.5 | the same | 384 |
| Emil v Dr. Ofori | 86.8% ±3.1 | the same | 384 |
| Neutro v Emil | 100% (24–0) | the same | 24 |

"Before" and "after" are the same games where the rungs are the same: the existing levels play identically in both builds. Every step on both ladders is a clear win for the higher rung. §33's 20-game table, on settings §39 later refined, had the same order.

<a id="home"></a>

## Home and the five ways to play

**On main after PR #47.** Home has one featured action near the top: a playable board labelled **Continue vs …** (or both names) for an unfinished normal computer or two-player game. Without one, it shows the selected opponent's portrait and **Play …** using the current computer set-up. The featured card is one button, with a decorative play symbol. Other saved activities sit below as resume rows when available. **Up next** offers a new computer game while the normal slot is occupied (confirm before replacing it), the daily or next puzzle, the next Story rung, and the next course step as applicable. **Progress** shows four counts with icons. Records and Settings are labelled for VoiceOver and drawn as icons. The footer with the pinned start button belongs to the five modules. Home keeps the six labelled tabs (Home, Computer, 2 players, Story, Puzzles, Courses) and highlights the current one. The start button and each row have accessible names with the action and its context. [PR #47](https://github.com/strikeadeal/neutrochess/pull/47) records the aim of one primary action around the saved board or selected opponent. The rationale for the specific card layout, icon-only tools and shorter visible labels is **not recorded**.

**Why the underlying navigation is built this way (§23, §34, §37, §38).** The five modes are peers and have their own set-up screens. The hub gives a one-tap route back to play and to the next activity. Options → Home opens the hub, and a finished game's New opponent or New game opens its set-up module. Launch resumes the saved activity where applicable and otherwise shows Home. Choosing a module does not write `settings.mode`, which is used to resume play. Controls name what they will do now. In particular, continuing a game should be the first action when there is one, and continuing a puzzle should name that puzzle while theme and difficulty affect the next one. Finish or replace a game through its own named action. The §38 two-footer-button alternative competed for attention and did not fit large text. Leaving the fresh-game action prominent and relying on its confirmation hid the user's likely intent. The separate New game row keeps it one tap away before confirmation.

**Choices that still matter.** Merging Computer and Two players into Play, nesting Courses under Puzzles or adding header tools, banners or sub-tabs for modes made peers hard to find and crowded a small screen. Pushed modules without a bar cost a tap to leave, hiding Home behind the knight made returning undiscoverable, and putting Records or Settings in the bar would crowd it or bury them in More. Launching on the last module hides Continue and Up next. A carousel (for opponents, saved activities or suggestions) hides choices, including from VoiceOver; a “2 more” row adds a tap. Keep the eight portraits visible and put full records in Records or the selected nameplate, not on every portrait. The beaten ticks give an at-a-glance record for the full line-up, with a key rather than putting beaten status into only the selected plate. Keep settings in reach in the game as well as on Home. Stacking setup sheets made the player lose their place twice in VoiceOver. Separate Homes would double the navigation tests. A downloaded font adds weight and a licence. Borrowing another app's art, style or names brought more to ship and verify, and the PR #20 restyle was reverted after player feedback. Use the game art and system type. Six bar labels stay fixed to fit; the other controls can grow. §37 reversed the earlier bottom-bar rejection knowingly. The original tap costs, text-only tab and extra quick-start alternatives, and later reversals are in the indexed entries.

**Eleven in the line-up, thirteen on the ladder ([the three added](#added)).** The line-up is a grid of six across, then five, at 393 px: every portrait, the nameplate, colour, feedback and import stay on the first screen above the start button, as the eight did. Portraits shrink from about 59 to 53 px and the name tags from 13 to 12 px; with large text it's three across and scrolls, as before. Keeping four across (4 + 4 + 3) pushed Move feedback under the start button, and a carousel hides choices (above). The nameplate and the line-up's VoiceOver labels now give the rating (**Rated 1100**) instead of **Level 5 · 1100**: with eleven, a level number no longer says where anyone stands, and renumbering would have changed the existing opponents' labels. The PGN names the opponent as `Tomasz (1100)`. On the Story tab, the long tables now hold six plates; a room of more than four shows the three around yours (above, yours, below), as the long tables did before, so your plate and The Ladder stay on the first screen. The front and back rooms are unchanged, and all thirteen plates are on The Ladder. The strip holds thirteen portraits, one size, about 22 px at 393 (28 before).

**Refresh (§25, §37).** Saves, storage events and foregrounding refresh the open hub and featured action, preserving the reader's place and restoring focus when a control disappears. Thumbnails are derived from the replayed position and redraw only when it or the orientation changes. Re-rendering the whole setup would reset the choice in progress. Polling would add idle work, and announcing another tab's changes would interrupt VoiceOver. Refresh is a display concern distinct from permission to write a save.

<a id="board"></a>

## Rules, board and move input

- `chess.js` is the perft-tested 0x88 rules core for UI, replay and SAN/FEN/PGN. It handles castling through check, en passant pins and all four promotions. Stalemate, threefold, fifty moves and insufficient material are automatic (§3). Using claims would surprise app players and could leave a game against the computer running indefinitely.
- The only view is the original 2D grid and SVG set. Sage, Walnut and Slate change square colours. The warm charcoal, amber selection, system type and original artwork keep the design light. Coordinates are inside the squares. The old view preference bytes remain for rollback (§8, §15, §16, §31). Real-time WebGL was rejected for work on iOS's main thread, added download and context-loss recovery. Never snap a near miss to a legal square: an ordinary deselect could become a move. The app root uses `overflow: clip` so focus or a click into a moving sheet cannot scroll the whole game off screen.
- Tap or drag, with the piece lifted clear of the finger. Castle by moving the king two squares or onto the rook; supporting only two squares looked broken on the phone. Dots and rings are optional, with last-move, selection and check cues. The promotion column offers all four pieces and guards against the same touch choosing an option in its trailing click. Flip moves the panels with the board and announces the final bottom colour once. Automatic handovers already announce who moves next (§5, §16, §21, §30). Premoves were rejected because untimed games with short replies do not justify another input state machine.
- **Plan (§17).** A distinct mode turns drag into an arrow, tap into a mark, and repeat into toggle-off. Keyboard and VoiceOver choose start and end squares. Erase takes Undo's place while planning and removes intersected arrows or a mark by tap or swipe. It fills between pointer events so a fast swipe cannot jump over an arrow. Keyboard and VoiceOver erase by endpoint. Plans clear when the position changes and stay in memory. Always-on gestures conflict with playing, long-press is slow and fights iOS callouts, plans across different positions would mislead, and tap-to-erase without a tool also means mark. A separate clear-all key would crowd the five-key bar; a swipe covers it. Square colours use `background-color` so a mark's gradient survives. Raising specificity or using `!important` would leave the next shorthand collision waiting (§30).
- **Why a move is refused (§29).** In feedback, puzzles and Try again, the rules core proves every pseudo-legal move between the squares would leave the king attacked. Only then does the polite toast say the king would be (or still be) in check. Castling through check and pinned en passant can be excluded before generation, so the toast stays quiet there. General explanations need wording for each rule and could lecture experienced players. Quiet games and Story stay quiet. The toast is visible and spoken once, whereas a separate announcement would repeat it. Highlighting the attacker would add timing and speech work. The feedback line belongs to the last move and replacing it temporarily would add state and a timer.

<a id="play"></a>

## Casual play, two players and set positions

**Casual computer play (§5–§7).** Pick a colour or Random. Hint gives the engine's best move. Undo takes back your move and the reply, cancels pending search, and can reopen a finished game and remove its record. Both are unlimited and counted in the result and PGN: limits punish learners and protect nothing. Resign asks first. Online play and time controls were left out because they need their own rules, lifecycle and test surface.

**Two players (§21).** Play on one phone, with a turn to the next player by default. The turn waits for the piece to land and a short pause, and a tap finishes it immediately and plays on the settled board. Reduce Motion swaps sides with a short fade. A fixed board with Flip is available and the highlighted panel and status say who moves. Rematch swaps colours with names attached to people. Names are optional, trimmed, capped, rendered as text and escaped in PGN. The keyboard fields and scroll reset protect the standalone layout. A handover screen would cost a tap every move for a board both players can see. Face-to-face was rejected on a phone: half the controls and small text would face the wrong player.

- Undo takes back one move, counted against its mover. A pair would take somebody else's move as well and a takeback prompt adds a tap to a decision two people sharing a phone can make together. Both can use hints, counted separately, including in PGN. Per-player hint switches add set-up for a rare handicap. Live feedback would give away the reply, so both are reviewed only afterwards. Either can resign or agree a draw in the confirmation sheet. Records and their cap are separate from computer play. Nameless games are saved but do not count toward a named pair's record because White and Black are seats.
- PGN keeps the seven standard tags, `Round "-"`, and `Termination` of `normal` or `unterminated`. The reason in words belongs in a comment so strict readers keep it. A Story rung is not a round. Export tests read actual app output to avoid stale fixtures (§30).

**Set positions (§26, §38).** Import a position in Computer or Two players validates one FEN or one PGN as you paste, gives a preview or an actionable reason, and confirms before replacing the normal game. `pgn.js` matches SAN against legal moves and accepts unambiguous variants such as omitted promotion equals signs or over-specified moves. Using `Position.moveFromSan` would accept only what the app itself writes. No guessing ambiguous moves. Tags, comments, variations and glyphs do not become game moves.

**Play here** starts from a finished game's live or reviewed position, or the end of a course line. It is disabled at a position where play is already over. A Story position starts a casual game against that opponent. Puzzles already offer their own Retry and Next. The original FEN and move history carry castling, en passant, repetition and clocks. `from.ply` is the Undo floor and Rematch start. A bare FEN of the final position would lose replay and repetition history; games from a set position are unrecorded because a winning starting position would inflate a normal record. `from` is optional so older releases can still play the save, though they can undo past the start or record the result. Bumping the schema would lock them out of the normal slot. Saved positions, a board editor, multiple imported games, variations and separate position export were left out.

<a id="story"></a>

## Story and club rules

Thirteen rungs in three rooms (§24). Pip, Rosa, Marco and Priya are in the front room. Tomasz, Femi, Margit, Joon, Aiko and Ines are at the long tables. Dr. Ofori, Emil and Neutro are in the back room. Ines and Emil fill the large gaps measured at the top of the original ladder. Femi, Margit and Joon split the one wall left in 1000–2000, Tomasz to Aiko (see [Engine and opponent strength](#added)); more rungs elsewhere would stretch an already gradual climb. The finale is the same full-strength Neutro as casual play. A weaker, randomised, shorter-search or scripted boss was rejected because the last game should be the hardest ordinary game. Stockfish widened the final step substantially; the measurements are in §33 and §39.

Only a **win on the next rung** moves you up. You can replay beaten opponents without changing progress, and cannot skip ahead. A draw or loss (including resignation) costs a retry, never a rung. Colours alternate starting with White. Fixed White would skip learning to defend, free choice would favour White against the boss and add setup, and random would decide the boss colour by luck.

**Club rules belong to the game. No takebacks, hints, evaluation bar or move feedback**, even on resume, after an update or with feedback enabled in Computer. The action keys disappear and the handlers refuse the actions. Plan, legal-move dots, read-only move history, Flip, sound, resign, automatic draws, PGN and the full post-game review remain. Legal-move dots explain touch input, not which move is good. A Story game shares the board and engine, and has its own save slot so it cannot displace casual play. Its results count against the same opponents. Ines and Emil have their own Records rows.

**Players who climbed before the three joined.** Progress is `beaten` (rung id → when, which game), and the next rung was the first not beaten. Read that way, anyone past Tomasz would have been sent back down to Femi, and a finished player would have been unfinished. So an added rung is **passed** when you have beaten a rung above it, or beaten the original rung just below it on the ten-rung ladder (a win with no `ladder` field: this release stamps `ladder: 13` on every win it settles). A passed rung counts as climbed: your next opponent is the one you had, a finished story stays finished (`done` is untouched), and the progress counts show the same. Passed plates are open, marked **New** rather than ringed, and a win there fills the plate without moving you; a one-time card, *Three new plates*, says why, then goes on to your next challenge. Everyone else, including a player whose last win was Tomasz in this release, climbs through Femi, Margit and Joon in order. Rejected: sending players back (loses progress the brief protects), inserting the three as beaten (a plate you never won), and putting them above Aiko only for new players (two ladders). The rule needs no migration step, so two tabs, or this release and the one before, still merge `beaten` maps as before.

**What the release before does with them.** It reads `beaten` and its own ten rungs, so it shows the same climb on its own ladder and ignores the three ids. It can still offer Aiko to someone whose next rung here is Femi, Margit or Joon (its next rung is Aiko); a win there is a win over Aiko, and this release then counts the three as passed. Its Story game against one of them can't exist: it never loads or overwrites a schema-5 Story save ([Saves](#saves)). Known corner, accepted: a Story game against Aiko started in that release after Tomasz was won in this one, then finished here, doesn't move you (Aiko wasn't your next rung here); finishing it there does.

Brief story cards mark the prologue, chapters, first challenges and wins, and the boss and finale. Continue and Skip keep reading in the player's control. Tap-anywhere can skip an unread line and has no real accessible button. Timed or animated text imposes a reading pace and adds idle work. On the Story module strip, beaten rungs are ringed and the rest subdued. Another ring or larger portrait for the next rung duplicated the plate and button. The strip is progress, not thirteen undersized buttons. The current room has tappable plates; all thirteen belong on The Ladder, where they do not crowd a small screen. An oversized hero portrait would use art drawn to be read at much smaller sizes (§37, §38).

<a id="puzzles"></a>

## Puzzles

**Source (§22).** 3,000 Lichess CC0 puzzles ship offline. The FEN precedes the opponent's first move; the player solves from the second UCI move. The builder filters for liked, well-played puzzles with confident ratings, up to three moves to find, and a clear win or mate. Equality positions would make the goal ambiguous. It checks legality, mate length and the app's draw rules. Selection is deterministic across rating bands and themes. A much bigger pack adds install cost; a smaller one leaves too few per theme and rating. Fetching on first use would break offline play. The set parses when needed, and a saved puzzle carries its own position and line.

**Judge (§22, §33, §39).** The line's move continues and any actual mate solves. An alternative in a mate line must force mate at least as fast. In another line, it must be within the 0.04 win-chance margin, and the engine must see the puzzle move clearly winning (win chance at least 0.5). Two moves are judged together at 100,000 nodes per move. The clearly-winning guard prevents a shallow comparison approving a hallucinated alternative. A good alternative solves on the last move; earlier it is taken back without penalty because the scripted replies no longer fit. Engine replies would make that an engine game. Accepting every alternative as solved would overtrust a bounded search, and ignoring alternatives entirely would fail good moves the brief asked to recognise. A bad move is classified, shown briefly and taken back, including on a verdict timeout. Results are checked against puzzle id and ply. Use the same board and input as games.

**Progress and help.** Only the first attempt counts. Glicko starts at 1200 with deviation 250 and a floor of 60; deviation 350 punished a first miss too heavily, and fixed-K Elo adapts too slowly at first and too much later. Easier, Normal and Harder target −300, −100 and +100 around your rating, with Normal set for more successes than misses. Pick unseen puzzles near the target, widening as needed; repeats are unrated. Daily is a shared date-based selection, with its own completion and streak. It's a stretch for many players, so a daily finished with help still counts as done.

A clean solve adds a streak and a win; the nudge alone counts as half and holds the streak. A piece or move hint, wrong move, solution or skipping an attempted puzzle counts as a loss and resets the streak. An untouched skip or a good alternative taken back earns neither. Hints go idea → piece → move. Showing themes up front would give away the nudge. Hint limits and timers punish learners; rating already prices the help. Retry is unrated. Undo is redundant: a wrong move retracts itself and a right one would just replay the line.

<a id="courses"></a>

## Courses and the line check

`src/course.js` holds human-readable SAN and notes in braces. Six opening courses have six lines each (Italian, London and Scotch Gambit for White, Caro-Kann, Nimzo-Indian and King's Indian for Black). **Middlegame Plans** uses three FEN starts to teach rook activity, a queenside break and development with tempo. A course teaches one side. Each line is one path, 10–24 plies, with checked claims and a short summary. Branches are separate lines. Chapters add a tap to courses already short enough to read in one place. Generated data would make the content harder to review. Video, narration, an editor and rated drills were left out (§32, §35, §36).

**How a line is checked (§32, §33, §39).** `test/courses.test.mjs` parses SAN and plays every move with the rules core from its FEN or the start position, rejecting an illegal move, a game-ending position on the way or inconsistent learner replies in the same position within a course. Positions are scored as the post-game review scores them: Stockfish, `ANALYSE` at **50,000 nodes**, two best lines, latest UCI batch, with the time cap removed and fresh hash for reproducibility. The test uses the book flag, `moveInfo` and `classify`. Neither side may play a **Mistake, Missed chance or Blunder**. The taught side may not even play an **Inaccuracy**. Opponent inaccuracies can be realistic replies to prepare for. Deliberately bad moves verify the check fails. The same test applies to the FEN-start middlegame lines.

**Why these lines.** Prepare for replies the app's own opponents actually play. The opening book was kept when course coverage grew because rebuilding needs the Lichess archive and would change opponents' play. A course move the app's review marks as an error contradicts its own advice. The older Queen's Gambit Declined rejection was engine-specific and the line now passes with Stockfish; the Nimzo course reaches a QGD by another move order. The old engine also drove the original Slav and Accepted exclusions. The London `...Bf5` trap was dropped because the engine preferred taking. The Italian's `...d6` line teaches h3 before castling because the review called immediate castling an Inaccuracy. The Scotch Gambit's f7 trick replaces the classical acceptance after Ng5 and O-O failed the check. Its `4…Bb4+ 5.c3 dxc3` line left inaccurate replies or a sharp castle line, and `7…Ke8` in the f7 trick wants Qh5+ instead of Qxc5. Keep distinct repertoires across courses where they transpose (Italian takes on d4, Scotch Gambit pushes e5). For the same reason, the two courses answer the Petrov differently. The Averbakh, Catalan and other clean sidelines were left out for coverage or length; the exact move-by-move engine and coverage rejections follow.

**Line choices rejected in §36.**

- **By the engine:**
  - **Giuoco 9…Qe7+ 10.Qe2 Qxe2+ 11.Kxe2 Nxd5 12.Rhe1:** the review calls 11…Nxd5 a Blunder and the natural 12.Rhe1 another (it wants 12.Bxd5). Too sharp to teach as an answer.
  - **Scotch Gambit 4…Qf6 5.O-O Bc5 6.c3:** 5…Bc5 is a Mistake and 6.c3 a Blunder by White. 4…Qf6 (15 games) stays uncovered.
  - **London, 1…Nf6 with …g6, then 7.Bd3:** an Inaccuracy by White. The line takes 7.dxc5 instead, then guards the pawn with Nb3.
  - **London, 5…Qb6 6.Qb3 c4 7.Qxb6:** an Inaccuracy by White (it wants 7.Qc2). The 1…Nf6 line follows the book's 5…g6 instead, and the course already had six lines.
  - **London, …e6 and …Qb6, 7.Qb3 c4 8.Qxb6 axb6 9.e4:** 9.e4 is an Inaccuracy there. With 8.Qc2 Bd7, 9.e4 is Excellent; that's the line.
  - **London, …Qb6 met by 7.Rb1:** after 7…Bd6 the review marks four moves in a row as Blunders or a Missed chance.
  - **The 10…Na5 line to 13.O-O:** 25 plies, over the unit test's limit of 10 to 24; it ends at 12…Qxd5.
- **By choice** (six lines per course: the Nimzo-Indian's screen, the longest, already scrolls about a third of a screen past the button):
  - London 6…Nh5 (19 games), the Italian's 6…a6 (12) and 5…h6 (10) in the Two Knights, and 9…Ne7 (11) in the Giuoco: all engine-clean.
  - King's Indian 7.dxe5 after 2.Nf3 (11 games): clean at 24 plies.
  - Caro-Kann Advance 6.Be3 and 5.Be3: clean, fewer games than 8.Nxd4.
  - Nimzo-Indian Catalan 4.g3 (13 games, 4% of the book), 2.Nf3 e6 3.e3 and 3.Bf4: clean. 3.c4 is the book's move, so it won.

**Learn → Drill.** Learn shows the arrow and notes and takes a different move back without penalty. Drill needs the repertoire's exact move, with scripted opposition. An engine verdict on a different move would answer the wrong question. A first miss lights a piece, a second draws the arrow, and the learner plays the right move. Hint follows the same steps. A miss is saved as it happens and queues that line again. Learn plus a clean drill marks it learnt. Leitner boxes bring clean lines back at 1, 3, 7, 14 or 30 days and return a miss to due now. Do the most overdue first, or the weakest learnt lines when nothing is due. Fixed order wastes practice on familiar lines, SM-2 adds opaque complexity, and drills cannot assume unseen lines. There is no rating or streak.

**More material and saved progress.** New lines go after existing ones and keep their ids. A previously finished course keeps that achievement and shows its new work. Each row gives its own due count first and displays a check when nothing is due. Dates are unnecessary because the state comes from the learner's lines. The game report links only opening matches from a normal start, taking the deepest matching position within the opening, including transpositions, with a tie in favour of the player's side. Putting the link on every book move would repeat it in a bubble that isn't a control. The course screen names the scope of its pinned action. A course end can start an unrecorded game with Play here.

**Plan for the report link (13 December, rank 4).** Reproduce the Margit transposition. Check which line the existing matcher returns. Use its title and name the course separately in both the visible text and the accessible name. Keep the course destination and the indication of whose side it teaches. Verify the link, large text, and the first tap after opening the report.

**Report link decision.** The Margit game reached the position in “3.Nf3: a Queen’s Gambit Declined” by playing Nf3 on move two. The old label discarded the matched line id and called the whole game a Nimzo-Indian. Use the original line title so the player can find it in the course. VoiceOver introduces it as “Course line”. A visible prefix wrapped the title and pushed the link below the fold on the target phone. The action underneath names the course and still gives its side for two players or a player on the other side. The accessible name includes both. Keep the existing position match, side preference and course destination. No opening classifier, new book data or special case for one transposition.

<a id="review"></a>

## Review, feedback and trying again

**Review (§18, §19, §20, §33, §39).** The coach analyses one position at a time, outside the main thread, so input stays live and cancellation fits the existing request path. It pauses at Home or when hidden, resets on a new or adopted game, and trims on Undo. Mate and rule draws have exact terminal scores; resignation still needs a search. A batch for a full game would make interruption harder. Analysis runs in memory; once a finished game's check is complete it is kept with the game in `history` ([Recent games](#history)), so that game is never checked twice. A check cut short still starts again. Marks update in place to keep focus and scroll. Both sides are judged. Rating only your positions first would save no work because the same score serves adjacent moves.

**Categories and accuracy.** The app maps centipawns to Lichess win chance and compares before and after from the mover's side. Drops of 0.10, 0.20 and 0.30 are Inaccuracy, Mistake and Blunder. Book needs a named position and a drop under 0.10. An exact mate is always Best. An excellent sacrifice can be Brilliant; a uniquely good choice can be Great, with obvious captures, evasions and mate in one excluded. Missed chance covers giving back the opportunity after an error or letting a short mate go. Allowing a short mate can count as a mistake unless already hopeless. The full ordering and thresholds live in `review.js`. Accuracy uses Lichess's published curve with volatility weights and a harmonic mean; it uses the app's starting score, population deviation and a 1% floor for the harmonic terms. It is not a site-to-site rating. Game rating was rejected for lack of a defensible Elo mapping, and other apps' unpublished classifications cannot be copied.

**Evaluation bar.** A separate Computer setup switch, remembered like feedback and copied into each casual solo game including Play here. Off when absent, no schema change. A fixed 16 pt strip immediately above the board preserves square width and leaves feedback independent. A vertical strip costs touch area and an overlay obscures pieces. White always fills from the left. Both displays convert the coach’s side-to-move score to White using the actual starting colour and ply. The existing win-chance curve separates close positions without a hard visual cutoff. Signed pawn units retain centipawn precision and mate has its own label. No tweening, live speech or move suggestion. The bar can reveal a bad reply, so label this help on results and in PGN, keeping normal record eligibility like hints. No shared advantage signal during handovers, no help under club rules and no answer clues during puzzles, lessons or retries.

**Waiting and review (13 December, rank 2).** The old 0% placeholder painted Black across the strip. Removing the fill variable removes the gradient while keeping its 16 pt space. Checking… distinguishes the wait from an unavailable score (—). Half white suggests equality and a dimmed previous score still describes another position. Neither is safe to read as the current evaluation.

The result used to hide the bar even when stepping through a finished game. Keep the game’s original opt-in through the final position, graph taps, stepping and reopening. Turning it on for every review would override the choice and expose a shared bar in other modes. Try again still hides it. Use the same ply, score and White-side conversion for the visible label and the board description, including an exact-ply answer waiting for the sequential pass. In review the board carries the score once for VoiceOver, so hide the duplicate image from accessibility. No live announcements, new searches, stored fields or changes to the report graph.

The same sequential coach supplies both displays and feedback. Start the opponent immediately and defer the bar’s new search until the piece lands to limit contention during the slide. On resume, check the current position first and keep that result for the sequential pass. Undo drops queued results. The bar follows the board when looking back. No additional analysis budget or work on the opponent worker. With feedback already enabled the searches are shared. Otherwise doing review work during play can increase battery drain and heat, especially after a restart when memory is lost. Pending positions show no stale score.

**Report graph.** A 76 pt plot between progress and counts, White above the centre, fixed horizontal extent from start through final ply. Leave unchecked positions blank. Keep actions outside the scrolling body for large type. A tap chooses the nearest position, then review controls step precisely even in long games. Keyboard activation starts at the initial position and the board description gives the selected score on request. Dragging was left out to preserve scrolling and avoid replaying long lines at touch frequency. Category markers would crowd long games and duplicate the move list.

The game report shows both accuracies and category counts with icons. The move list shows only the glyphs worth a second look; larger icons would crowd it. Start review goes to the first key moment for the player, then the game's first if needed; for two players, either side. The lightning button steps through Brilliant, Great, Missed chance, Mistake and Blunder. An extra filter repeats that action. Inaccuracies remain visible even though they are not key moments. Review captions and a green arrow show the alternative at the correct position. **See the board** closes the result card and **Result** brings it back at the final position. A swipe is undiscoverable with VoiceOver, a shorter sheet still covers the board, “Hide” or “×” looks final, and a menu entry takes two taps and is easily confused with Game report. Moving result actions elsewhere would change an existing path (§27).

**Live feedback (§20).** Chosen for each computer game at setup, off by default and in older saves. The option is remembered, and each game keeps its original choice. Only your moves are rated during play because rating the opponent's gives away the reply. The dedicated line reserves its height and stays through the reply. The old bubble hid the rating, and a larger panel would shrink the board. Keep the best move readable and put details in the review caption and spoken rating. A live arrow would point from an already changed position. The coach keeps the same budget as review so feedback and report agree; a larger budget or using the opponent's worker would diverge or delay replies. Live analysis is reused for the report. Undo already provides the casual mid-game retry.

<a id="history"></a>

**Recent games (REVIEW.md, December 2026, rank 1).** Records counted results but kept no games, so the review, report, Try again and Play here only ever covered the latest one. Now every finished game (computer, Story, two players and Play here games) is written whole to its own key, `history`, as it ends. Entries are keyed by game id, merged at write time like records, and capped at the newest 50. When the game's check is complete (every score, plus Try again's confirmations) its `evals`, `best`, `second`, `book` and `checked` are added to the entry. The engine's move in words and each move's facts are worked out again from the moves on load (`scored()`); they cost a replay, not a search. A finished game whose entry has the same moves loads those scores instead of checking again. That also ends the repeat check of your last game after every relaunch (REVIEW rank 3's second half).

Records lists the games first: the five newest, then the rest under **Earlier games**. Each row names the opponent or the two players, the result, the length, Story or set position, and the time. A row opens the game on its result card, in the normal review. The copy on screen is flagged `past` in memory and never saved. Like a Story game on screen, the normal game stays in storage: Home's rows and resync read storage, and a Rematch or Play here from the copy asks before replacing a game in progress. It has no Undo. It never settles Story progress or touches records. A Story game's Rematch is hidden because the ladder has moved on since; The ladder says what's next. Undo after a game removes its entry, as it removes the record, and the game is kept again when it ends. A waiting update judges the game on screen, so it can install while a reopened game is shown with Home open, as it already can over a finished Story game. The stored game reloads intact.

Sizes, measured: about 35 bytes a ply with scores (1.8 KB for 48 plies, 2.8 KB for 82), so 50 long games are a few hundred KB, far inside Safari's localStorage. The key is read only when a game ends, a finished game opens or Records is drawn. A reopened Story game's card shows Review alone at full width. Rejected: moves in `records` (a shared schema older releases merge); IndexedDB (asynchronous, a second storage model for one feature); search, filters, tags or a full-screen history browser (one player, one phone); storing the derived fields; saving a check halfway. Saved scores are the coach's output at the time: a later release that changes its budget shows old games with their old scores. Older releases never read `history`, and nothing they read has changed shape.

**First retry (13 December, rank 3).** Waiting for the last position before starting the first comparison made even a mistake on move three wait for the entire game. After the result, the opponent worker is idle. It now compares eligible moves in order as their scores arrive, stopping at the first confirmed retry. From then on that worker belongs to attempts. The coach finishes scoring without interleaving comparisons in its search memory and then checks the remaining candidates. If scoring finishes first, wait for the in-flight comparison before continuing. Both workers already exist as clients. This can start Stockfish on a second core after a game, including a reopened game. No extra searches during play, no increase in nodes or time limits and no third worker. Keeping the first comparison on the coach would stall accuracy and change the hash for later scores.

The result shows positions scored as a percentage. A pending move of yours shows Checking… within Try again and names the wait for VoiceOver. Looking at an opponent move or a cleared mistake gives no promise of a retry. The same button stays in place. Scoring another ply updates its move and the key-moment shortcut without rebuilding controls for the selected position.

Keep #54’s completed check with the game in history. A partial check could be misread as finished on older builds. Write only once all comparisons settle. Undo and adoption cancel the outstanding work and invalidate late answers. No new save field. A kill before completion can still interrupt this work.

**Try again (§28).** The deeper comparison checks the player's mistakes, blunders and missed chances again, both moves at the puzzle budget. The mistake must still lose at least the Mistake margin or miss a mate in three or fewer. Confirm first so a player is never invited to retry a move that the later check clears. Broader or deeper checks add delay beyond the already trusted puzzle budget. Play from before the move in memory. The engine move is right, the played move wrong, an alternative is accepted within the Excellent margin or with an equally fast short mate. A wrong attempt is taken back. Next shows the review's answer. Review navigation, Undo and switching games end the attempt. Undo keeps its own place and Hint's place is available after a game. A puzzle-slot retry would replace unrelated progress and a Play here retry would make a real saved game with replies. Past-mistake lists, scoring, its own hints and retrying the opponent's moves were left out.

<a id="saves"></a>

## Saves, tabs and interruptions

`store.js` writes synchronous localStorage envelopes under `neutrochess:v1:` with `schema`, `rev`, `tab`, `at` and `data`. Moves are saved as they land. Keys keep separate activities independent (§11, §21, §22, §24, §26, §32).

| Key | Contents |
|---|---|
| `game` | Normal shared slot for solo (schema 1) or two players (schema 2). A solo game against Femi, Margit or Joon is schema 4. Older code refuses a two-player save instead of treating it as solo. |
| `story-game`, `story` | Story game (schema 3, mode `story`; schema 5 against Femi, Margit or Joon) and progress (schema 1). Finishing or reopening a finished game settles progress by game id, so interruption between the writes and repeat settlement are safe. A win settled since the three were added carries `ladder: 13` ([Story](#story)). |
| `puzzle`, `puzzles` | Puzzle in progress and first attempts by id plus daily results by date. Rating and streaks are recomputed. |
| `course`, `courses` | Lesson or drill in progress and progress keyed by course/line id. Boxes are computed from the current entry at write time. The saved drill includes its moves and queue; an older release can finish a line from saved moves even when it cannot start an unknown queued line on rollback. |
| `records`, `duo-records` | Separate maps of game id to result, each capped at 500. |
| `history` | Recent finished games, whole, with their review scores once checked: a map of game id to `{ at, g, s? }`, merged like records, capped at the newest 50 ([Recent games](#history)). |
| `settings`, `view` | Set-up, preferences and what to resume. The old independent view key is kept for rollback. |

**Games against the three added opponents ([why](#added)).** The release before them falls back to Pip for an id it doesn't know, so it would have played a saved game against Femi as Pip. Their games are saved one schema up for their kind, which that release already refuses to load and goes read-only rather than overwrite: 4 for a solo game (above its 3; schema 4 must be solo and 5 must be Story here, or the save is newer still), 5 for a Story game. Games against everyone else keep their schemas, so existing saves load unchanged both ways. The last opponent picked is kept in `settings.opp` only when the previous release knows them; a new one goes in `settings.oppAdded`, so the release before keeps offering its own last pick. (Accepted: a pick made in the release before after that doesn't clear `oppAdded`, so this release opens on the new opponent again.) Records and progress stay schema 1: that release lists its own opponents and merges the maps, keeping entries it doesn't know. The release before is built from its commit in `added-old.spec.js` and in a unit test (`test/fixtures/store-v3.js`).

Puzzles and courses keep their playable line in the save so a release can change the catalogue. Puzzle moves awaiting a verdict are unwound to the accepted position on adoption; a course takes back a saved wrong move with the miss kept. An opponent reply due in a puzzle or course is re-armed. Separate slots avoid replacing a live casual game with training or Story. Older releases ignore the keys they never knew. Using a single Game key for these modes would displace the existing game and could expose club rules to an older casual UI.

**Across tabs.** The store refuses to write newer or incompatible schemas, and rejects writes over an unseen revision from another tab. The app adopts the stored game on conflict. Records and progress re-read and merge maps at write time rather than writing back a tab's old copy. Foregrounding and storage events resync, and a resumed computer turn can be reissued. The move is applied only when the request token, game id and ply match. Safari and the installed app have separate storage on iOS; PGN crosses that boundary.

**Known gap (REVIEW.md N1).** `loadGame` acknowledges a revision as soon as it reads it. A preview read or `resync` taking its same-id, same-ply and same-result early return can acknowledge a revision without the board adopting its data. A stale tab can then overwrite a counted hint or another same-length change on leaving. Treat the last revision read and the last save actually adopted as distinct when working on this. REVIEW rank 1 is still open.

<a id="updates"></a>

## Offline and updates

**One release in the cache (§13, §33).** Precache the offline files, including both books, puzzles, sounds and wasm, at relative Pages paths. A hash gives each release its own cache. `cache: 'reload'` bypasses the Pages HTTP cache so an install cannot stitch together stale and new assets. Manifest-only icons stay out of precache. Carrying forward a wasm from the old cache would save a download but introduce another way to keep stale code.

**Update handoff.** Registration bypasses the HTTP update cache and checks again on foregrounding, rate-limited to once a minute. The first service worker claim leaves the page in place so launch taps land. On subsequent controller changes the page reloads once. A waiting worker is shown in Options and Home settings. The page sends `SKIP_WAITING` if there is no game or no moves, or a finished game with Home open, and no Story card is open. It also checks at game, puzzle and course start boundaries (save first so reload resumes the new activity) and when a Story card closes. Update ready is the user's explicit override. The rollback and reload paths rely on the same saved envelopes above. Turning every controller change into a reload ate the player's first taps.

**Known gap (REVIEW.md N2).** That eligibility is per page while the worker activates for every client in scope. An idle sibling can let a new worker claim a busy tab, which reloads and keeps the durable position but loses a transient plan or selection. REVIEW rank 2 is still open.

<a id="iphone"></a>

## Lessons from the installed iPhone

- **Viewport (§11.1).** On the 393×852 iPhone 14 Pro, the measured app frame, `html` and `body` all need `--app-h`. iOS 26 once painted only the short document and lost the bottom 59 pt, even with the right frame height. The standalone fallback uses screen dimensions if the viewport reports short. Use `viewport-fit=cover`, native safe areas and the matching root background. `?debugsafe=59,34` simulates insets for layout checks.
- **First taps (§11.2, §37).** Screens and sheets in the DOM switch with classes. A closing sheet drops pointer events before its fade can swallow a tap. Move-list scroll measurement runs in the next frame. The engine starts after first paint (250 ms), Home can prebuild after a board launch, and service worker registration waits a further 2.5 s. WebKit routed worker loads through the main thread in measurements, so startup work must stay clear of taps. The churn of redrawing a focused Home row or resetting a module scroll position after its redraw also showed up as lost focus or forced layout.
- **Motion (§11.3, §15, §21, §32).** Move separate piece layers with transforms and keep shadows in the art. CSS filters, large blurred sheet shadows and forced layout/style reads in input or animation paths caused measurable repaint or delay. Motion ends by itself, with no idle animation loop. The two-player turn remains interruptible. The scene animation helper forces fresh style because Chromium once animated the old inert scene after Rematch.
- **Interruptions (§11.4, §11.5).** Durable moves, a position guard on engine replies and re-arming on visibility changes matter because iOS suspends a page rather than always relaunching it.

<a id="accessibility"></a>

## Accessibility

The board is 64 real, named square buttons. Tap and keyboard paths cover every move. VoiceOver can select and choose with double-taps and hears moves, side to play, flip orientation, review labels and the checked refusal through polite live regions. Review uses move number and colour, not ply. Keep focus stable as marks appear and when sheets close. Keep 44 pt targets and legible contrast. Reduce Motion removes slides and turns or swaps with a short fade as appropriate. Home, Records, Settings and sheets grow with iOS text size and wrap or scroll to keep controls reachable. The narrow fixed action and tab labels need separate checks (§10, §17, §19, §21, §23, §27, §29, §30, §37).

<a id="sound"></a>

## Sound and haptics

The offline Lichess standard recordings supply wooden move/capture knocks, error and notify. Its Check and Checkmate are silence and it has no castle or promotion recordings. Keeping one sound set led to variations of the same knock for these cases: two for castle, a sharper one for check (including mate), and a second light one for promotion. Move-kind priority is promotion, check, castle, capture, ordinary move. Game start and end use notify, and a final move sounds first. Illegal drops and puzzle misses use error, while returning a piece to its square or off the board is quiet. Menu taps and piece pickup are quiet (§9).

Decode in an offline audio context and play a fresh buffer source for each sound so quick moves overlap. Trim the opening silence and match levels. Unlock or resume Web Audio on `touchend` and `click`, since iOS does not count `pointerdown` for this. A timer risks a silent app and a sound due before the first tap is skipped. Turning Sound off skips audio entirely. Linux WebKit can stall on audio startup and the physical phone path still needs checking (§11). There are no haptics: Safari lacks the Vibration API and the hidden-switch workaround is undocumented and can break with an iOS update.

<a id="12-calibration-measured"></a>
<a id="24-story-mode-the-club-ladder"></a>
<a id="old-section-index"></a>

## Old section index

The full original text is in history, in its original order. “Current” refers to the decision, even where the verification run is historical. “Partly current” includes sections with a decision that stands but a design or implementation detail that changed.

| Old section | Status | Current notes | Original |
|---|---|---|---|
| §1 | Current | [Stack and licences](#stack) | [Plain modules, build and deployment](DECISIONS-HISTORY.md#1-stack-plain-es-modules-no-framework-no-runtime-dependencies) |
| §2 | Superseded | [Engine and levels](#engine) | [House engine replaced by §33; worker and beginner-play reasoning survives](DECISIONS-HISTORY.md#2-engine-written-for-this-app-mit-sharing-one-rules-core-with-the-ui) |
| §3 | Partly current | [Board and input](#board) | [Rules core still owns legality; Stockfish owns search](DECISIONS-HISTORY.md#3-rules-implementation) |
| §4 | Partly current | [Engine and levels](#engine) | [Opponent model survives; settings come from §§33 and 39](DECISIONS-HISTORY.md#4-computer-opponents-and-levels) |
| §5 | Current | [Board and input](#board) | [Board input and orientation](DECISIONS-HISTORY.md#5-move-input) |
| §6 | Current | [Play modes](#play) | [Casual hints, undo and resignation](DECISIONS-HISTORY.md#6-help-features) |
| §7 | Partly current | [Play modes](#play) | [Scope exclusions that still apply; several modes since shipped](DECISIONS-HISTORY.md#7-modes-and-depth-whats-in-and-whats-left-out) |
| §8 | Partly current | [Board and input](#board) | [Visual language survives; layouts have changed](DECISIONS-HISTORY.md#8-visual-design) |
| §9 | Current | [Sound](#sound) | [Recorded sound, audio unlock and haptics](DECISIONS-HISTORY.md#9-sound-and-haptics) |
| §10 | Current | [Accessibility](#accessibility) | [Board accessibility and motion](DECISIONS-HISTORY.md#10-accessibility) |
| §11 | Partly current | [iPhone](#iphone) · [Saves](#saves) · [Offline and updates](#updates) | [iPhone lessons and lifecycle; cross-tab limits in saves and updates](DECISIONS-HISTORY.md#11-lessons-from-earlier-iphone-pwas-and-how-each-is-handled) |
| §12 | Build log; superseded settings | [Engine and levels](#engine) | [House calibration and original rating anchors](DECISIONS-HISTORY.md#12-calibration-measured) |
| §13 | Partly current | [Offline and updates](#updates) | [Cache and update handoff; eligibility and sibling-tab limit](DECISIONS-HISTORY.md#13-updates-and-offline) |
| §14 | Partly current | [Stack and licences](#stack) | [Licences with current exceptions](DECISIONS-HISTORY.md#14-licence) |
| §15 | Superseded | [Board and input](#board) | [3D board removed by §31; input and iPhone performance lessons survive](DECISIONS-HISTORY.md#15-the-3d-redesign) |
| §16 | Superseded | [Board and input](#board) | [View switch removed by §31; 2D board and WebKit clipping fix survive](DECISIONS-HISTORY.md#16-the-second-view-is-the-first-releases-2d-design) |
| §17 | Partly current | [Board and input](#board) | [Plan and Erase; 3D and early erase proposals are history](DECISIONS-HISTORY.md#17-plan-mode-arrows-and-marked-squares) |
| §18 | Partly current | [Review and feedback](#review) | [Review lifecycle survives; categories and worker superseded](DECISIONS-HISTORY.md#18-post-game-review-where-the-game-was-won-and-lost) |
| §19 | Partly current | [Review and feedback](#review) | [Categories, book and accuracy; Stockfish supplies the scores](DECISIONS-HISTORY.md#19-move-categories-and-accuracy) |
| §20 | Partly current | [Review and feedback](#review) | [Live feedback and coach; Home control moved to Computer](DECISIONS-HISTORY.md#20-move-feedback-while-you-play) |
| §21 | Partly current | [Play modes](#play) · [Saves](#saves) | [Two-player rules and saves survive; Home layout and 3D do not](DECISIONS-HISTORY.md#21-pass-and-play-two-people-one-phone) |
| §22 | Partly current | [Puzzles](#puzzles) · [Saves](#saves) | [Puzzle rules and saves survive; navigation and judge updated](DECISIONS-HISTORY.md#22-puzzles) |
| §23 | Superseded | [Home](#home) | [First Home redesign; design language, settings and some rejections survive](DECISIONS-HISTORY.md#23-home-and-the-navigation-around-it) |
| §24 | Partly current | [Story](#story) · [Saves](#saves) · [Engine and levels](#engine) | [Club ladder and rules survive; calibration and Home layout changed](DECISIONS-HISTORY.md#24-story-mode-the-club-ladder) |
| §25 | Partly current | [Home](#home) | [Live refresh survives; cards and featured action now redraw together](DECISIONS-HISTORY.md#25-homes-resume-cards-follow-other-tabs-reviewmd-rank-4-n3) |
| §26 | Current | [Play modes](#play) | [Play here, FEN and PGN; import label updated by §38](DECISIONS-HISTORY.md#26-play-from-here-and-starting-from-a-fen-or-a-pgn-game-reviewmd-rank-5) |
| §27 | Partly current | [Review and feedback](#review) | [Result and final board; 3D close-up removed](DECISIONS-HISTORY.md#27-the-final-board-and-back-to-the-result-reviewmd-rank-7) |
| §28 | Partly current | [Review and feedback](#review) | [Retry in memory; Stockfish now judges the two moves together](DECISIONS-HISTORY.md#28-try-again-at-your-mistake-reviewmd-rank-6) |
| §29 | Current | [Board and input](#board) | [Provable king warnings and their scope](DECISIONS-HISTORY.md#29-saying-why-a-move-isnt-allowed-the-king-reviewmd-rank-8) |
| §30 | Partly current | [Board and input](#board) · [Play modes](#play) | [2D marks, Flip and PGN survive; 3D tray removed](DECISIONS-HISTORY.md#30-the-four-november-defects-left-open-reviewmd-rank-3) |
| §31 | Current | [Board and input](#board) | [One 2D view and old preference bytes](DECISIONS-HISTORY.md#31-ship-the-original-2d-board-as-the-only-view) |
| §32 | Partly current | [Courses](#courses) · [Saves](#saves) | [Learn, Drill and checks survive; as-built save shape, navigation and middlegame](DECISIONS-HISTORY.md#32-courses-opening-lines-to-learn-and-drill) |
| §33 | Partly current | [Engine and levels](#engine) | [Stockfish migration, calibration and design; level settings refined by §39](DECISIONS-HISTORY.md#33-stockfish-is-the-engine-supersedes-2) |
| §34 | Superseded | [Home](#home) | [Five tabs above setup replaced by modules; navigation reasoning retained where applicable](DECISIONS-HISTORY.md#34-home-reorganised-five-ways-to-play-reached-one-way) |
| §35 | Current | [Courses](#courses) | [Scotch Gambit and King's Indian; test runs are history](DECISIONS-HISTORY.md#35-two-more-opening-courses-the-scotch-gambit-and-the-kings-indian) |
| §36 | Current | [Courses](#courses) | [Line coverage and saved progress; measurements are history](DECISIONS-HISTORY.md#36-more-lines-in-each-opening-course) |
| §37 | Partly current | [Home](#home) | [Six-place navigation and module setup survive; hub and footer changed in #47](DECISIONS-HISTORY.md#37-home-as-five-modules-with-a-bottom-bar) |
| §38 | Partly current | [Home](#home) · [Story](#story) · [Courses](#courses) | [Clear action names and module changes survive; Home featured card changed in #47](DECISIONS-HISTORY.md#38-the-design-review-every-action-says-what-it-does) |
| §39 | Current | [Engine and levels](#engine) | [Complete iterations, tunnel vision and score margin; calibration runs are history](DECISIONS-HISTORY.md#39-why-the-computer-gave-away-pieces-and-the-fix) |
