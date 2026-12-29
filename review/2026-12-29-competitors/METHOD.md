# How the 29 December review was run and scored

Written after the app was played and the competitors were read, and committed before any candidate was scored. Scores are in [EVIDENCE.md](EVIDENCE.md#scores).

## What was played

Build [8626fbd](https://github.com/strikeadeal/neutrochess/tree/8626fbd), served locally from `npm run build`, before any competitor's marketing was read.

- **Screen.** 393×852 CSS px at scale 2, portrait, with the iPhone 14 Pro's safe areas from `?debugsafe=59,34`. Each main screen at default and at 28 px root text.
- **Browser.** WebKitGTK 2.52.6 driven through WebKitWebDriver. It is real WebKit, but not Safari, not iOS and not the Playwright build the test suite uses, which isn't installed on the review machine.
- **How much.** One game or more in every main flow: three against the computer by result (Priya, Tomasz and a short one for the label bug), a full game with Bea, one for two players, one Story rung, five puzzles in one theme, one course line learnt and drilled, one principles lesson, three imports and a relaunch with the server stopped.
- **Who moved.** The openings and key decisions were chosen by hand to invite mistakes. Local Stockfish finished won games. In the Bea game, later moves were random or shallow on purpose, to see what she says when a player drifts. These games test the app's responses. They say nothing about anyone's strength.

## How competitors were read

Every claim carries one label:

| Label | Means |
|---|---|
| **Played** | Done in a browser for this review, without an account |
| **Source code** | Read in the project's public repository at the commit linked |
| **Official page** | The maker's site, App Store listing or release notes |
| **Third party** | A review, a user's rating or a site quoting someone else |
| **Not verified** | Nobody reachable from here confirms it |

lichess.org, chess.com and chessable.com answer this machine with a browser challenge, so nothing there was played this time. The 18 December review did play both signed out, and is cited with its date where it still applies. No account was made, no trial started and no competitor's image is kept.

## Scoring

Three numbers, then two rules that can move an item.

**How often (F).** How often this one player meets it.

| F | |
|---:|---|
| 4 | Nearly every finished game or sitting |
| 3 | Most weeks |
| 2 | Some weeks, or about one game in six |
| 1 | A few times a year or less |

**What it costs (C).** What is lost each time.

| C | |
|---:|---|
| 4 | Something for good: progress, or a won game with no way to learn why |
| 3 | The lesson, at the moment it was wanted, or the player is told something false |
| 2 | Motivation or a detour |
| 1 | A moment's confusion |

**How sure (E).** 1 if seen in the current build. 0.7 if the absence is seen but how often it matters is inferred. 0.5 if the whole thing is inferred.

**Severity** = F × C × E, at most 16. In the table, impact is High from 8, Medium from 4 and Low below.

**Effort** is 1 for a few lines in one file, 2 for one feature across a few files, 3 for new content or a new kind of saved data. **Risk** to what already works is 1, 2 or 3: new and separate, shared code, or code every game runs through.

**Priority** = severity ÷ the average of effort and risk.

**Fix order** is priority, except:

1. **Dependencies.** If one item makes another cheaper or safer, it goes first.
2. **Permanent loss.** An event that happens once in years scores 1 for F however bad it is. If it can't be undone, it moves up past items that cost only motivation or a detour, but not past anything rated High.

An inferred item never outranks one seen in the build unless rule 2 moves it, and the review says so. Items under 10 minutes' work with low risk that don't need a rank are listed as quick wins. F, C, effort and risk are judgements by one reviewer. There is no usage data.
