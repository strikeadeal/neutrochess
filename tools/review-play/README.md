# Play-review harness (December 2026 review)

Dev-only scripts used for the play review in `REVIEW.md` on `claude/exciting-maxwell-anr6e5`. They drive the built app in
Playwright WebKit at 393×852 with the iPhone 14 Pro's 59/34 pt insets (`?debugsafe=59,34`), touch only. "My" moves are
chosen by the app's own Stockfish wasm in Node (`tools/sf-node.mjs`) at a chosen opponent level, then made by tapping
squares. State is only read from localStorage and `window.__nc`; nothing is seeded except where a script says so.

```sh
npm ci && npx playwright install webkit && npx playwright install-deps webkit
npm run build && node tools/serve.mjs 4173 &
node tools/review-play/01-first.mjs          # first launch and a tour; screenshots to review/2026-12-play/
node tools/review-play/02-pip.mjs            # Pip with feedback and evaluation bar on, hint, undo, report, graph
node tools/review-play/03-margit.mjs         # Margit as Black: kill and relaunch, a second tab, review
node tools/review-play/04-ofori.mjs          # Dr. Ofori, bar sampling, review, Try again (then 04b, 04c)
node tools/review-play/05-neutro.mjs         # Neutro reply times, resign, Records
node tools/review-play/06-duo.mjs            # two players to mate, hint, undo, rematch
node tools/review-play/07-story.mjs          # Story from the prologue into the second room
node tools/review-play/08-puzzles.mjs        # daily and a run of puzzles, wrong moves, hints, Solution, Retry
node tools/review-play/09-course.mjs         # learn and drill a course line with misses
node tools/review-play/11-settings-a11y.mjs  # Settings, VoiceOver names, large text, reduced motion, Play here
node tools/review-play/13-misc.mjs           # Home names, Random rematch colours, import, Records
node tools/review-play/14-kill.mjs           # kill during the computer's reply
taskset -c 2,3 node tools/review-play/12-perf.mjs   # timings on two cores (approximate; see REVIEW.md)

# Update, N2 and offline need a mutable copy served on its own port:
cp -r dist tools/review-play/out/dist-upd && DIST=$PWD/tools/review-play/out/dist-upd/ node tools/serve.mjs 4291 &
node tools/review-play/n2-update.mjs         # update mid-game (one tab), then N2 (two tabs)
node tools/review-play/10c-offline.mjs       # install, kill the server, relaunch and play
node tools/review-play/n1-reproduce-hint.mjs # 7 December N1 script, unchanged but for the import
node tools/review-play/n1-line.mjs           # N1 with moves: a suspended stale tab replaces your line
```

Sessions save their storage to `tools/review-play/out/` for the next one (04b/04c/05/08/09/11/13 read it), and log to
`tools/review-play/out/log.md`. The failing tests for REVIEW.md's bugs are in `test/e2e/review-2026-12.spec.js`.
