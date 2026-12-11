# Portrait review

**Left** is the original build at 5989e0c. **Right** is the polished build. Each half shows the 393 × 852 pt viewport at 2× with simulated top and bottom insets of 59 and 34 pt. Large text uses a 28 px root in place of the default 17 px. The [audit](../../DECISIONS.md#portrait-polish) explains the order of work.

These are Playwright WebKit screenshots on Linux. It supplies its own system fonts and does not draw iOS status icons. Some lists scroll. Paired frames show the same task, with live engine scores, replies and review timing that can vary.

| State | Default | Large |
| --- | --- | --- |
| First launch | [View](393-01-first-launch.jpg) | [View](393-large-01-first-launch.jpg) |
| Home with four activities | [View](393-02-home-everything-in-progress.jpg) | [View](393-large-02-home-everything-in-progress.jpg) |
| Home scrolled to Progress | [View](393-03-home-everything-in-progress-end.jpg) | [View](393-large-03-home-everything-in-progress-end.jpg) |
| Returning player | [View](393-04-home-returning.jpg) | [View](393-large-04-home-returning.jpg) |
| Computer | [View](393-05-computer.jpg) | [View](393-large-05-computer.jpg) |
| Computer at the end of setup | [View](393-06-computer-end.jpg) | [View](393-large-06-computer-end.jpg) |
| Two players | [View](393-07-two-players.jpg) | [View](393-large-07-two-players.jpg) |
| Story | [View](393-08-story.jpg) | [View](393-large-08-story.jpg) |
| Puzzles | [View](393-09-puzzles.jpg) | [View](393-large-09-puzzles.jpg) |
| Courses | [View](393-10-courses.jpg) | [View](393-large-10-courses.jpg) |
| Courses at the end of the list | [View](393-11-courses-end.jpg) | [View](393-large-11-courses-end.jpg) |
| The Ladder | [View](393-16-added-ladder.jpg) | [View](393-large-16-added-ladder.jpg) |
| Lower rungs | [View](393-17-added-ladder-end.jpg) | [View](393-large-17-added-ladder-end.jpg) |
| Opponent introduction | [View](393-18-added-story-card.jpg) | [View](393-large-18-added-story-card.jpg) |
| Story after the ladder grew | [View](393-19-added-story-from-before.jpg) | [View](393-large-19-added-story-from-before.jpg) |
| Club news | [View](393-20-added-news-card.jpg) | [View](393-large-20-added-news-card.jpg) |
| Empty Records | [View](393-21-empty.jpg) | [View](393-large-21-empty.jpg) |
| Records with results | [View](393-22-records.jpg) | [View](393-large-22-records.jpg) |
| Settings | [View](393-23-settings.jpg) | [View](393-large-23-settings.jpg) |
| Options | [View](393-24-options.jpg) | [View](393-large-24-options.jpg) |
| About and licences | [View](393-25-about.jpg) | [View](393-large-25-about.jpg) |
| PGN import | [View](393-26-import.jpg) | [View](393-large-26-import.jpg) |
| Resignation | [View](393-27-resign.jpg) | [View](393-large-27-resign.jpg) |
| End a two-player game | [View](393-28-end.jpg) | [View](393-large-28-end.jpg) |
| Replace a game | [View](393-29-replace.jpg) | [View](393-large-29-replace.jpg) |
| Selected knight | [View](393-30-game.jpg) | [View](393-large-30-game.jpg) |
| Promotion on the h-file | [View](393-31-promotion.jpg) | [View](393-large-31-promotion.jpg) |
| Engine hint | [View](393-32-hint.jpg) | [View](393-large-32-hint.jpg) |
| Live feedback | [View](393-33-feedback.jpg) | [View](393-large-33-feedback.jpg) |
| Checkmate result | [View](393-34-result.jpg) | [View](393-large-34-result.jpg) |
| Game report | [View](393-35-report.jpg) | [View](393-large-35-report.jpg) |
| Review at a mistake | [View](393-36-review.jpg) | [View](393-large-36-review.jpg) |
| Finished board | [View](393-37-final.jpg) | [View](393-large-37-final.jpg) |
| Italian Game | [View](393-38-course.jpg) | [View](393-large-38-course.jpg) |
| Drill | [View](393-39-drill.jpg) | [View](393-large-39-drill.jpg) |
| Puzzle hint | [View](393-40-puzzle.jpg) | [View](393-large-40-puzzle.jpg) |
| Solved puzzle | [View](393-41-solved.jpg) | [View](393-large-41-solved.jpg) |
| Prologue | [View](393-42-prologue.jpg) | [View](393-large-42-prologue.jpg) |
| Plan | [View](393-43-plan.jpg) | [View](393-large-43-plan.jpg) |
| Learn | [View](393-44-lesson.jpg) | [View](393-large-44-lesson.jpg) |
| Pass and play | [View](393-45-duo.jpg) | [View](393-large-45-duo.jpg) |
| Story game | [View](393-46-story-game.jpg) | [View](393-large-46-story-game.jpg) |
| Challenge | [View](393-47-challenge.jpg) | [View](393-large-47-challenge.jpg) |
| Boss challenge | [View](393-48-boss.jpg) | [View](393-large-48-boss.jpg) |
| Completed ladder | [View](393-49-finished-ladder.jpg) | [View](393-large-49-finished-ladder.jpg) |
| Try again | [View](393-50-try-again.jpg) | [View](393-large-50-try-again.jpg) |

## Capture again

Use the checkout’s current tooling against both builds. After `npm ci` and `npx playwright install webkit`, run the following from the repository root with ImageMagick available. The temporary directory holds the two sets of raw captures. Keep the two servers on separate ports away from the older-release tests.

```sh
work=$(mktemp -d)
git archive 5989e0c src tools package.json | tar -x -C "$work"
(cd "$work" && node tools/build.mjs)
npm run build
DIST="$work/dist" node tools/serve.mjs 4276 &
old=$!
node tools/serve.mjs 4275 &
current=$!
BASE_URL=http://localhost:4276/neutrochess/ node tools/module-shots.mjs --polish --out="$work/before"
BASE_URL=http://localhost:4275/neutrochess/ node tools/module-shots.mjs --polish --out="$work/after"
kill "$old" "$current"
for path in "$work"/after/*.jpg; do
  file=$(basename "$path")
  convert "$work/before/$file" -size 16x1704 xc:'#807c73' "$path" +append -strip -sampling-factor 4:4:4 -quality 86 "review/polish/$file"
done
```
