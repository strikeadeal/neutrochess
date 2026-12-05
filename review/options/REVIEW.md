# Why NeutroChess reads as unprofessional: diagnosis

**Short answer:** the 3D board is the only part of the app that looks like it had a designer. Everything around it is made from one component, a dark rounded tray with a 1 px highlight, repeated at every scale. Brass marks selection, state and action alike. The type has no hierarchy, and the portraits are one face template with the hair swapped. Nothing is broken. It just has no point of view, and that's what "machine-made" means here.

PR #20 fixed the hierarchy on Home. It did that by adopting another product's navigation and layout, and it left the palette, the trays and the portraits alone.

Evidence: the current design captured in real WebKit at iPhone SE and Pro Max (`shots/current/`, the same harness as the options), and PR #20's own review stills from git history (`017fdea:review/`).

![Current design, iPhone SE: Home, choosing an opponent, ladder, story moment, puzzles, game 3D and 2D, result card, records, large text](diagnosis/current-se.jpg)
![Current design, Pro Max: Home, game, result card, a key moment in review](diagnosis/current-promax.jpg)

## Across the app

| Problem | Where you see it | Why it reads as machine-made |
|---|---|---|
| One surface for everything | Home has trays inside trays: the tabs, the plate, the colour rail, the resume cards. The ladder rungs, sheets, action keys and move bar are trays too | When everything is a container, no part of the screen leads. Templates and generated UIs look like this |
| Brass means everything | On first launch, brass marks the selected opponent's ring, the name pill, the tab underline, the White segment, the record pip and the Play button | Selection, progress and the call to action share one colour, so the one action that matters doesn't stand out |
| Type without a scale | System serif bold for names, serif italic for blurbs, and SF at 0.68 to 1.2 em across about 9 sizes. Labels and chips are 11–12 px | No display face and no deliberate steps between sizes. The serif is used because it's warm, not because it does a job |
| Portraits from one template | Every face is the same ellipse, two dot eyes and an arc smile. Only the hair, skin and background change (Home lineup, Records) | People can spot a parametric avatar. The characters are the app's personality, and they look generated |
| Space left over, not designed | On the Pro Max, ~140 px of empty charcoal sits between Move feedback and Play, and ~70 px above and ~90 px below the board | The layout was fitted to the SE and stretched, not composed for each size |

## Screen by screen

- **Home (§23).** The structure is sound: what's in progress, then three ways to play, then a start button that says what it starts. The tabs are icon-over-label tiles with tiny clip-art (a portrait, two piece sprites, a piece and a star). They look like a settings picker, not a way into a game. On SE it all fits, but only just.
- **Choosing an opponent.** Eight 64 px faces and a nameplate. The selected one is shown three times over (a brass ring, a 6 % scale-up and a brass name pill), and beaten opponents get a fourth badge. The plate's italic blurb is the most "designed" thing on screen and also the hardest to read.
- **Story: ladder, moment, boss.** The ladder is the Home list again, with rung numbers in it. Nothing says "club" or "ladder". A story moment is a portrait, an italic quote and a Continue button on a gradient. It's tidy but anonymous, with no setting and no stakes. The boss game differs only by a cooler plate behind Neutro.
- **Pass-and-play set-up.** Name fields in a tray, a toggle and a colour rail. It works and is plain. Nothing on it shows that this is two people at one table.
- **Puzzles home and puzzle in play.** The rating numerals are the only large type in the app, and they help. The rest is the same rows and rails. In play, the "Puzzle" panel uses a piece sprite as its avatar, which looks like a placeholder.
- **Game, 3D.** The board (§15) is the best thing in the app, so keep it. The chrome around it is four separate dark bars (opponent, moves, you, keys), and the action bar is five raised keycaps with 12 px labels. On tall phones the board floats in empty space.
- **Game, 2D.** This is the first release's flat design (§16) and is consistent in itself. It shares the same chrome, so the same criticisms apply.
- **Check and checkmate.** Check is a red glow and "Check! Your move" in the status pill, which is clear enough. Checkmate tips the king over (good), then the result sheet covers half the board straight away.
- **Result card.** "You won" is set at ~20 px, barely bigger than the body text. Four buttons of almost equal weight sit in a 2×2 grid, and only colour separates Rematch from Share PGN. The accuracy, the one number players care about, is a line of grey text. A finished game doesn't feel like an event.
- **Post-game review.** The opponent's comment on a key moment is squeezed into a ~110 px column beside the name and wraps to four lines ("Allows / mate in 2. / Re1 was / better."). This is the one place that looks broken rather than plain.
- **Records, Settings, Options sheet.** These are clean tables and rows. Readable, with no identity: they could belong to any app.
- **Large text.** Home reflows properly: the lineup drops to two columns and the start button stays put. This works, so every option keeps it.

## PR #20 (merged in `017fdea`, reverted in `9cbdd18`)

![PR #20 review stills: Play hub, Computer, Options sheet, Puzzles path, Records, large text](diagnosis/pr20-stills.jpg)

**Why it was reverted is not recorded.** The revert commit says only that it returns Home to §23 and that saved data carries back. What follows is my reading of the stills and code, not a known reason.

**What it fixed:**

- It gave Home a hierarchy: one character, one big button.
- It made the opponents bigger and more characterful (portrait cards).
- It made puzzle progress visible (a path with milestones).
- It gave a single, obvious place for Records and Settings (a tab bar).

**What it didn't fix, or made worse:**

- **Borrowed identity.** A bottom tab bar (Play / Puzzles / Records / Settings), a Play hub with a hero character, a grid of character cards with a speech bubble, and an isometric puzzle path. Each pattern is reasonable on its own. Together they read as a well-known chess app's product language, which works against the brief's "original identity".
- **More taps and two navigation systems.**
  - A game against a chosen opponent took 3 taps from launch (Computer, pick, Play), against 2 now.
  - The tab bar exists only outside the game, so the game screen still needs Options for Home, Records and Settings.
  - The tab bar also takes about 64 px of every Home screen, which costs most on the SE.
- **Settings hidden in a sheet.** Move feedback and the other game settings moved into an Options sheet inside set-up, one level deeper than now.
- **Hero art in a second style.** Pip with a cartoon board doesn't match the ray-traced 3D board, so the app had two rendering styles.
- **The base was unchanged.** It kept the same charcoal, the same brass, the same trays and the same portraits. The things that make the app look templated were still there.

## What every option therefore has to do (and not do)

1. **Do:**
   - Give each screen one lead element, and keep the accent for the action, not the selection.
   - Use one display face with a real type scale, built around names and numbers.
   - Make characters that don't look parametric, or drop faces deliberately.
   - Compose for both SE and Pro Max, rather than stretching.
   - Turn the result into a moment and fix the review bubble.
2. **Don't:**
   - Add a tab bar.
   - Add a hub screen in front of the start button.
   - Use isometric worlds or character-card grids.
   - Add taps to the common paths (§23's counts are the floor).
   - Restyle the board so that pieces get harder to tell apart.

**Caveat on the "current" captures:** on Linux, WebKit has no New York, so the app's system serif renders as a DejaVu-like fallback. On an iPhone the current design's serif is a little more refined than these stills show. The options embed their fonts, so they render the same everywhere.
