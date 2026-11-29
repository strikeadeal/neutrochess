# Verification notes

What was checked, where, and what still needs a real iPhone. No iOS Simulator was available: the work was done in a Linux container, and the Simulator needs macOS and Xcode. So **nothing here was run on iOS itself.** The closest stand-ins were real WebKit on Linux (WebKitGTK, and Playwright's WebKit in CI) and Chromium with iPhone emulation.

## Checked in Node (V8), locally and on GitHub Actions

| Check | Result |
|---|---|
| Perft on 7 standard positions (start, Kiwipete, CPW 3–6 incl. mirrored 4), to depth 4–5 | All match published counts |
| Castling through/out of/into check, rights lost on king/rook move or rook capture | Pass |
| En passant, incl. the horizontal-pin case and "ep square only when legal" | Pass |
| Promotion to all four pieces (both colours, incl. capture-promotions), SAN | Pass |
| Check/checkmate/stalemate, threefold (incl. castling-rights difference), fifty-move (mate on the 100th half-move still wins), insufficient material | Pass |
| Incremental hash = fresh hash over 1,800 random plies; FEN round trip | Pass |
| Tests fail when rules break | Verified by mutation: removing the castling attack check fails perft and the castling test; disabling the ep-pin check fails its test |
| Engine finds mates in 1, 2 and 3 and takes hanging material | Pass |
| **A complete game from the start position at every level (1–8)**; levels 3+ beat a random mover | Pass (~35 s total) |
| Storage: stale tab refused, newer schema never overwritten, records merge, corrupt or blocked storage doesn't throw | Pass |

## Checked in Chromium (desktop Chromium, iPhone 13 emulation): not WebKit

19 Playwright tests against the production build served under `/neutrochess/`, locally and in CI:

- **First launch:** pick an opponent, tap moves, the computer replies, and both moves are announced.
- **Drag and drop:** an illegal drop snaps back.
- **Castling:** king two squares, or onto its rook by tap or drag, for both colours.
- **Promotion picker:** all four pieces.
- **Hint, undo, and undo during a search:** a stale reply never lands.
- **Checkmate and resignation:** the result card and records.
- **Reload:** it resumes exactly, including when the reload happens mid-search; background/foreground doesn't duplicate anything.
- **Second tab:** it follows the first tab's moves; an older version refuses to overwrite a newer schema.
- **Keyboard / assistive-tech activation:** a whole move with no pointer.
- **A complete game to checkmate:** level 8 versus a random-moving player.
- **Offline:** relaunch offline after first launch, start a game, and the computer moves.
- **Update flow:** a "pushed" version is detected mid-game, isn't applied and leaves the game untouched. It's applied between games, and records survive.
- **Responsiveness, with 4× CPU throttling.** Each test fails if a tap's handler runs more than 100 ms late or a visible response takes over 100 ms. A background probe also fails it if the main thread freezes for over 250 ms; that limit is looser only because shared CI machines are noisy. The tests run with sound off (see the audio note below). Results:

  | Scenario | Worst tap delay | Worst response | Longest main-thread gap |
  |---|---|---|---|
  | During a full-strength search | ~37 ms | ~40 ms | ~65 ms |
  | Rapid sheet/screen changes with immediate taps, including hit-testing every action button for invisible overlays | ~9 ms | ~38 ms | ~66 ms |
  | First tap after launch | — | ~40 ms | — |

  Injecting just 40 ms of extra work into a screen change makes the first two tests fail, so the check has teeth.
- **No console errors** in any of these runs.

**Screenshots** (`tools/screenshots.mjs`) were taken at iPhone SE (375×667), 15 (393×852) and 15 Pro Max (430×932). They're full-screen, as the installed app would be, with **simulated** safe-area insets (`?debugsafe`). Landscape was also checked. These verify layout logic only; they aren't iOS rendering.

## Checked in real WebKit

**WebKitGTK 2.52.6 via WebKitWebDriver (local, Linux).** `tools/webkit-check.mjs` pins the browser to a single CPU core shared with a busy loop, which roughly emulates a much slower device.

| Scenario | Worst tap delay | Worst response | Longest main-thread gap |
|---|---|---|---|
| During a level-8 search | 26 ms | 70 ms | 57 ms |
| Screen changes (Options → New game → pick opponent → back → Options) | 21 ms | — | 119 ms |

- **Offline:** after the service worker installed, the web server was killed and the app reloaded. It relaunched from cache and the computer played its move.
- **Found and fixed here:**
  - service-worker install work was landing on the main thread during launch;
  - the engine starting during first paint.

  See DECISIONS.md §11.2.
- **Remaining:** the first tap of a session stalls ~0.5 s while WebKitGTK starts its GStreamer audio backend (568 ms measured), with or without a sound server. This is Linux-specific plumbing. iOS uses CoreAudio, which I couldn't measure.

**Playwright WebKit (GitHub Actions, Ubuntu).** It runs the full suite at normal speed and gates deploys, with two exceptions:

- **The offline test is skipped** there: Playwright's WebKit can't reload while emulating offline. Real-WebKit offline relaunch is covered by the WebKitGTK check above.
- **The responsiveness tests are lenient there.** Playwright's *headless* WebKit on GitHub's runners shows intermittent 0.4–0.6 s main-thread stalls whenever a search starts, even unthrottled and with sound off (for example, worst tap delay 458 ms on one run and 74 ms on its retry). Real WebKit doesn't: WebKitGTK under a much harsher CPU squeeze is clean (table above). So on that runner the tests fail only on a dead button (over 1 s) and log the numbers. The 100 ms budgets are enforced by the throttled Chromium gate.

**WebKit under a CPU squeeze on GitHub's shared runners was tried and dropped as a gate.**

- **What it showed:** with the browser, test runner and server squeezed onto 1–2 cores beside a busy loop, input itself stayed fine (taps handled in 9–13 ms during a level-8 search). But the probe saw intermittent 0.6–1 s main-thread gaps that came and went between retries, even with sound off.
- **Why that's the runner, not the app:** the same checks in real WebKit with only the browser squeezed (the WebKitGTK table above) are clean.
- **The consequence of gating on it:** a gate that flips on retries would block deploys at random.
- **Where squeezed checks live now:** the strict throttled gate is Chromium at 4×, and squeezed real-WebKit numbers come from `tools/webkit-check.mjs`.
- **On iPhone:** whether search start-up causes any hitch is item 2 of the on-device list below.

## What I could not verify (needs a real iPhone)

- **Add to Home Screen:** the icon, the name ("NeutroChess") and a full-screen launch.
- **The standalone viewport:** whether there's a dead band at the top or bottom, and how it handles the notch, Dynamic Island and home indicator. The code measures `screen.height` and uses `env(safe-area-inset-*)`, but only a device shows what iOS actually reports. A first on-device check (iOS 26, 393×852) found the bottom 59 pt cut off; fixed by sizing the document to the measured app height (DECISIONS.md §11.1). That fix still needs confirming on the device.
- **iOS Web Audio:**
  - the unlock on the first tap and how long it takes;
  - whether the silent switch is respected (via `navigator.audioSession.type = 'ambient'`, iOS 16.4+);
  - whether music in other apps keeps playing.
- **VoiceOver's actual speech:** labels and live-region announcements were checked in the DOM, not spoken.
- **Old-iPhone performance:** frame rate of piece animation, and how long level 8 thinks. The node budget is fixed, so on an older phone it thinks longer; there's a hard cap of 6 s.
- **Interruptions as iOS delivers them:** a phone call, locking the phone, or swiping the app away mid-think. They were simulated with reloads and `visibilitychange`.
- **The update flow** inside an installed iOS app.

## What to try first on the iPhone (about 10 minutes)

1. **Install and launch.** Open the site in Safari, then Share → Add to Home Screen. Launch from the icon. Check there are no gaps above or below the app, in portrait and after rotating.
2. **Taps straight after launch.** Within a second of launching, tap **Play** (or a piece) and check it reacts instantly. Then pick **Neutro** and, while it's thinking, tap **Options** and **Close** repeatedly. If the first tap of a session ever feels sticky, try again with Sound off in Options. That isolates the audio start-up.
3. **Interruptions.** Mid-game, while the computer is thinking:
   - lock the phone and unlock it;
   - swipe the app away and relaunch it;
   - take or decline a call if you can.

   The game should resume at the same move, and the computer should still reply.
4. **Offline.** Turn on Airplane Mode, relaunch, and play a few moves against any level.
5. **Sound.** Check you hear move sounds with the silent switch off, silence with it on, and that a podcast or music keeps playing.
6. **VoiceOver.** Swipe across the board, make a move with two double-taps, and listen for the computer's move.
7. **Update.** Push any small change to `main` and wait for the deploy. Open the installed app mid-game: it shouldn't change, and Options shows "Update ready". Finish the game and tap **New opponent**: About should now show the new version.
