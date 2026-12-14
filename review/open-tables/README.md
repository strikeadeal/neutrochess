# Open tables on Home

[Design choice](../../DECISIONS.md#home-and-the-five-ways-to-play) · [Alternatives](../home-directions/COMPARISON.md) · [Tests and timings](../../VERIFICATION.md)

Before is main at `aeeda6f` (same app as `6a28919`). After is direction B with the final labels, review total and large text layout. Playwright WebKit at 393×852, scale 2, with 59 and 34 px safe areas. Large means 28 px root text. Open a capture for full size or follow **End** for the bottom of a scrolling screen.

## The same situation on the phone

[IMG_8267](../2026-12-design/IMG_8267.png) is the only installed Home capture and predates the first-move wording change. Both builds recreate Femi before move one, Dr. Ofori on rung 11, a saved puzzle and reviews due. The puzzle, records, counts, focus and font metrics can differ. The other installed captures show different screens. The single game below uses the position from [IMG_8273](../2026-12-design/IMG_8273.png).

| Installed | Before | After |
|---|---|---|
| [![Installed Home](../2026-12-design/IMG_8267.png)](../2026-12-design/IMG_8267.png) | [![Before before move one, with other saves](before/393-zero.jpg)](before/393-zero.jpg)<br>[End](before/393-zero-end.jpg) | [![After before move one, with other saves](after/393-zero.jpg)](after/393-zero.jpg) |

## All states

Reproduce with [design-fix-shots.mjs](../../tools/design-fix-shots.mjs) using `--rank=home` against each build as in [README](../../README.md). The script sets up local examples and navigates through the app. The failure case blocks the puzzle set.

### Before move one, with other saves

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before before move one, with other saves](before/393-zero.jpg)](before/393-zero.jpg)<br>[End](before/393-zero-end.jpg) | [![After before move one, with other saves](after/393-zero.jpg)](after/393-zero.jpg) | [![Before before move one, with other saves, large text](before/393-large-zero.jpg)](before/393-large-zero.jpg)<br>[End](before/393-large-zero-end.jpg) | [![After before move one, with other saves, large text](after/393-large-zero.jpg)](after/393-large-zero.jpg)<br>[End](after/393-large-zero-end.jpg) |

### First launch

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before first launch](before/393-first.jpg)](before/393-first.jpg) | [![After first launch](after/393-first.jpg)](after/393-first.jpg) | [![Before first launch, large text](before/393-large-first.jpg)](before/393-large-first.jpg)<br>[End](before/393-large-first-end.jpg) | [![After first launch, large text](after/393-large-first.jpg)](after/393-large-first.jpg)<br>[End](after/393-large-first-end.jpg) |

### Computer game after 4…Bb4

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before computer game after 4…bb4](before/393-single.jpg)](before/393-single.jpg) | [![After computer game after 4…bb4](after/393-single.jpg)](after/393-single.jpg) | [![Before computer game after 4…bb4, large text](before/393-large-single.jpg)](before/393-large-single.jpg)<br>[End](before/393-large-single-end.jpg) | [![After computer game after 4…bb4, large text](after/393-large-single.jpg)](after/393-large-single.jpg)<br>[End](after/393-large-single-end.jpg) |

### Two players

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before two players](before/393-duo.jpg)](before/393-duo.jpg) | [![After two players](after/393-duo.jpg)](after/393-duo.jpg) | [![Before two players, large text](before/393-large-duo.jpg)](before/393-large-duo.jpg)<br>[End](before/393-large-duo-end.jpg) | [![After two players, large text](after/393-large-duo.jpg)](after/393-large-duo.jpg)<br>[End](after/393-large-duo-end.jpg) |

### All four saves, a daily puzzle and reviews due

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before all four saves, a daily puzzle and reviews due](before/393-all.jpg)](before/393-all.jpg)<br>[End](before/393-all-end.jpg) | [![After all four saves, a daily puzzle and reviews due](after/393-all.jpg)](after/393-all.jpg) | [![Before all four saves, a daily puzzle and reviews due, large text](before/393-large-all.jpg)](before/393-large-all.jpg)<br>[End](before/393-large-all-end.jpg) | [![After all four saves, a daily puzzle and reviews due, large text](after/393-large-all.jpg)](after/393-large-all.jpg)<br>[End](after/393-large-all-end.jpg) |

### Last game

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before last game](before/393-finished.jpg)](before/393-finished.jpg) | [![After last game](after/393-finished.jpg)](after/393-finished.jpg) | [![Before last game, large text](before/393-large-finished.jpg)](before/393-large-finished.jpg)<br>[End](before/393-large-finished-end.jpg) | [![After last game, large text](after/393-large-finished.jpg)](after/393-large-finished.jpg)<br>[End](after/393-large-finished-end.jpg) |

### Result and live activities

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before result and live activities](before/393-mixed.jpg)](before/393-mixed.jpg)<br>[End](before/393-mixed-end.jpg) | [![After result and live activities](after/393-mixed.jpg)](after/393-mixed.jpg) | [![Before result and live activities, large text](before/393-large-mixed.jpg)](before/393-large-mixed.jpg)<br>[End](before/393-large-mixed-end.jpg) | [![After result and live activities, large text](after/393-large-mixed.jpg)](after/393-large-mixed.jpg)<br>[End](after/393-large-mixed-end.jpg) |

### Puzzle set unavailable

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before puzzle set unavailable](before/393-failure.jpg)](before/393-failure.jpg) | [![After puzzle set unavailable](after/393-failure.jpg)](after/393-failure.jpg) | [![Before puzzle set unavailable, large text](before/393-large-failure.jpg)](before/393-large-failure.jpg)<br>[End](before/393-large-failure-end.jpg) | [![After puzzle set unavailable, large text](after/393-large-failure.jpg)](after/393-large-failure.jpg)<br>[End](after/393-large-failure-end.jpg) |

### Daily done, next puzzle ready

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before daily done, next puzzle ready](before/393-next.jpg)](before/393-next.jpg) | [![After daily done, next puzzle ready](after/393-next.jpg)](after/393-next.jpg) | [![Before daily done, next puzzle ready, large text](before/393-large-next.jpg)](before/393-large-next.jpg)<br>[End](before/393-large-next-end.jpg) | [![After daily done, next puzzle ready, large text](after/393-large-next.jpg)](after/393-large-next.jpg)<br>[End](after/393-large-next-end.jpg) |

### Story in progress

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before story in progress](before/393-story.jpg)](before/393-story.jpg) | [![After story in progress](after/393-story.jpg)](after/393-story.jpg) | [![Before story in progress, large text](before/393-large-story.jpg)](before/393-large-story.jpg)<br>[End](before/393-large-story-end.jpg) | [![After story in progress, large text](after/393-large-story.jpg)](after/393-large-story.jpg)<br>[End](after/393-large-story-end.jpg) |

### Course drill in progress

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before course drill in progress](before/393-course.jpg)](before/393-course.jpg) | [![After course drill in progress](after/393-course.jpg)](after/393-course.jpg) | [![Before course drill in progress, large text](before/393-large-course.jpg)](before/393-large-course.jpg)<br>[End](before/393-large-course-end.jpg) | [![After course drill in progress, large text](after/393-large-course.jpg)](after/393-large-course.jpg)<br>[End](after/393-large-course-end.jpg) |

### Saved puzzle alongside the daily

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before saved puzzle alongside the daily](before/393-puzzle.jpg)](before/393-puzzle.jpg) | [![After saved puzzle alongside the daily](after/393-puzzle.jpg)](after/393-puzzle.jpg) | [![Before saved puzzle alongside the daily, large text](before/393-large-puzzle.jpg)](before/393-large-puzzle.jpg)<br>[End](before/393-large-puzzle-end.jpg) | [![After saved puzzle alongside the daily, large text](after/393-large-puzzle.jpg)](after/393-large-puzzle.jpg)<br>[End](after/393-large-puzzle-end.jpg) |

### Imported position before move one

| Before | After | Before, large | After, large |
|---|---|---|---|
| [![Before imported position before move one](before/393-import.jpg)](before/393-import.jpg) | [![After imported position before move one](after/393-import.jpg)](after/393-import.jpg) | [![Before imported position before move one, large text](before/393-large-import.jpg)](before/393-large-import.jpg)<br>[End](before/393-large-import-end.jpg) | [![After imported position before move one, large text](after/393-large-import.jpg)](after/393-large-import.jpg)<br>[End](after/393-large-import-end.jpg) |

## Taps from Home

| Action | Main | Open tables |
|---|---:|---:|
| Return to any of the four saves, including a two-player game in the game slot | 1 | 1 |
| Play the untouched position or view the result | 1 | 1 |
| Start the usual computer set-up without moves to replace | 1 | 1 |
| Replace a game with moves, including confirmation | 2 | 2 |
| Choose another opponent and play, no live game | 3 | 3 |
| Open any of the five modes, Records or Settings | 1 | 1 |
| Start two players with current seats, no live game | 2 | 2 |
| Start the offered puzzle, Story rung or course step | 1 | 1 |
| Return from the board via Options → Home | 2 | 2 |

Counts follow the [navigation tests](../../test/e2e/nav.spec.js), [replacement and first-move checks](../../test/e2e/design-review.spec.js) and the retained routes. They exclude scrolling and any later Story dialogue. New game sits below the gallery, so reaching it with large text can require a scroll.
