# Working on NeutroChess

Read this first. The app is played installed from Safari on an iPhone 14 Pro, served from GitHub Pages, and a merge to `main` deploys it to that phone. For what the app does, see [README.md](README.md). Before changing an area, read its section of [DECISIONS.md](DECISIONS.md).

## The documents

| File | Holds | How it changes |
|---|---|---|
| [README.md](README.md) | What the player can do; install, run, tests, tools, layout, licences | Edit the affected section in place |
| [DECISIONS.md](DECISIONS.md) | How the app works now and why, by area (Home, Puzzles, Courses, Saves…) | Add or revise entries in the matching area |
| [DECISIONS-HISTORY.md](DECISIONS-HISTORY.md) | The original log, sections 1–39, frozen at the split (#48) | Never edit |
| [VERIFICATION.md](VERIFICATION.md) | Open checks: a dated entry per change (newest first), the standing iPhone checklist, known flakes | New entry at the top |
| [VERIFICATION-HISTORY.md](VERIFICATION-HISTORY.md) | Runs from before the split | Never edit |
| [REVIEW.md](REVIEW.md) | The current review: ranked findings, build briefs, **Implementation status** | A status row per fixed rank |
| `review/` | Evidence: before/after captures | A folder per change |
| `docs/` | README's screenshots | Retake the one whose screen changed, or add one |

## Every change updates

- **DECISIONS.md:** the entry in its area.
- **README.md:** whenever behaviour it describes changes (How to play, the tests list, tools, project layout). Edit in place. Keep every detail that is still true: how to get there, what it shows, examples, the DECISIONS pointer. Remove only what the change made false.
- **VERIFICATION.md:** a new entry.
- **Evidence:** before/after captures in `review/`.
- **REVIEW.md:** for a rank fix, add the rank's row to Implementation status (`Fixed`, PR link, one-line note including whether saves changed). Leave the finding's text alone.
- **Saves:** if a stored format changes, follow "Saves and older releases". If not, the decision says "No saved data changes."

Copy from #70 for a rank fix, #49 for a new save format, #54 for a feature.

## DECISIONS entries

- Put the entry in its area. Don't add numbered sections: those stop at 39 and belong to the old section index that code comments cite.
- Start the entry with a bold title carrying its source tag: the rank (`**Whose puzzle the pinned button continues, plan (December 2026 design review, rank 8).**`), the PR (`**Across tabs (rank 5, [#58](…)).**`) or old sections (`(§22, §33)`). A feature without a rank takes its PR link.
- A rank fix has two paragraphs. The **plan**, written before the code, says what the phone shows (cite the capture: IMG_8272.png, W10), what to change and what must stay. The **decision** says what was built, with exact wording and values.
- A feature's entry says what was chosen and why. Every entry names its alternatives: "Rejected: X (why), Y (why)."
- If the reason isn't known, write **not recorded**. Don't guess.
- If README or another doc links to an entry, put `<a id="short-name"></a>` on its own line before it (as `history` and `added` do). Never rename or remove an anchor.

## VERIFICATION entries

Heading: `## <What changed>, 14 December 2026 (design review rank 9, [#70](…))`, then:

- **Browser checks.** For a fix, reproduce the problem on main first ("main reproduced IMG_8272.png (W10)"), then say what is different now. Name the tests that cover the change (for a fix, the one that fails on main), say which browsers passed them, and link the captures. For a change to a screen or a tap path, give timings from WebKit restricted to two CPUs (`taskset -c 0,1`, `tools/polish-perf.mjs`) against main, labelled "a proxy, not A16 or ProMotion".
- **Automated checks.** Give counts and browsers, plus any failure and whether it also fails on the base commit.
- **On the installed iPhone 14 Pro.** One `- [ ]` tick box per check: a concrete action and the expected result (touch, VoiceOver, large Dynamic Type, offline, update). If the phone can't reach a state, say why (#66).
- Say what wasn't tested ("isn't tested by a fault injection here", #67).

## Evidence

- Take captures in Playwright WebKit at 393×852 CSS px, scale 2 (786×1704 JPEG), with the iPhone 14 Pro safe areas simulated by `?debugsafe=59,34`. Shoot each at the default and 28 px root text. **Before** is main, **after** is the branch.
- For a rank, use `review/2026-12-design/fixes/<rank>/{before,after}/393-NN-name.jpg` and `393-large-NN-name.jpg`. For a feature, use `review/<feature>/`. Commit them and link the folder from VERIFICATION. `docs/` screenshots are not evidence.
- Add the scenario to its capture script (`tools/design-fix-shots.mjs --rank=N`, or the feature's `tools/*-shots.mjs`) so it can be retaken.

## Saves and older releases

Keys and schemas: [DECISIONS → Saves](DECISIONS.md#saves). When a stored format changes:

- An older release must refuse what it can't read, never misread or overwrite it. Give the new save a schema above any it knows (two players 2, Story 3, added opponents 4 and 5, principle sessions 6), or add only optional fields it ignores (`from`).
- Update the Saves table.
- Test against the release just before, in two ways. First, copy that release's `src/store.js` verbatim into `test/fixtures/store-vN.js` (v1 came before two players, v2 before Story, v3 before #49) and unit-test against it in `test/store.test.mjs` (see `createV3Store`). Second, write an e2e `test/e2e/*-old.spec.js` that builds that release from a pinned commit and serves it beside this one. The e2e test needs full git history: CI fetches it, and locally you run `git fetch --unshallow`.
- Don't change an older-release test to expect new behaviour: it records what the old release does (#70).

## Tests and flakes

- Run `npm test`, `npx playwright test` (Chromium) and `CI=1 npx playwright test` (adds WebKit). Setup is in README → Tests.
- Each fix adds a test that fails on main and passes on the branch; rank fixes go in `test/e2e/design-review.spec.js`. A feature adds its own spec (`history.spec.js` in #54).
- Run the full suites. If something fails, run it on the unchanged base commit. If it fails there too, it's the baseline: record both results in VERIFICATION and the PR (#58, #73). Known flakes are listed in VERIFICATION → Known flakes and harness limits.
- Never loosen a threshold, add a retry, or skip or delete a check to get green (#58: "No threshold or retry policy changed"). Change an expectation only when the behaviour it checks changed on purpose, and say so in VERIFICATION (#54, #72).

## The docs history check

`node tools/check-doc-history.mjs` runs first in CI. It fails if:

- a paragraph from before the split is missing from both the document and its history file;
- an old section index row or anchor breaks;
- any file cites a section number that isn't in the index.

Run it after every doc edit.

## One change per PR

- One rank, fix or feature per branch and PR (#63–#72). The title says what changed, plus the rank if it fixes one: "Courses: learnt apart from due… (design review rank 9)". The body lists the changes, the docs updated and the checks run (#70).
- PRs run the tests. A merge to main tests, builds and deploys to Pages, and the phone picks it up the next time the app opens. Merge only finished, checked work.

## Writing

- Use plain Australian English: colour, practise, learnt, recognise.
- Keep entries short: what was decided, what else was considered, why.
- Never write "we" or "I". Say what the app does and what was checked.
- Make no claim without evidence. Name the test, capture or measurement, and label estimates and proxies. Where it's true, write "not recorded" or "not tested".
