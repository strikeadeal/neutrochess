# NeutroChess design review

The highest-priority change is on Home. A player partway through a game against Aiko sees two ways to play Aiko. The more prominent one starts a new game. Two other screens have a similar problem of intent: Puzzles puts next-puzzle settings on a resume button, and Courses gives its strongest completion signal to courses with work due.

This review covers the six supplied iPhone screenshots. The action and state details below were checked against `src/app.js` and `src/index.html` on main at `bd94366`. Touch behavior, Dynamic Type and VoiceOver were not tested on a device.

## Fix first

| Screen | What the player sees and why it matters | Suggested change |
| --- | --- | --- |
| Home | “You v Aiko” is outlined and says “Move 21 · Your move.” The large amber “Play Aiko as Black” button names the same opponent. A player trying to resume via the most prominent control reaches a confirmation to replace the game. | Give the primary button to “Resume game against Aiko” while a game is in progress. Keep “New game” as a separate, explicitly named action. Use the space beneath Resume for “Move 21 · Your move.” |
| Puzzles | “Puzzle of the day” says “Done today,” yet the footer says “Continue the puzzle.” Its subtitle “Harder · any theme” changes with the controls above. Continuing actually restores the unfinished position. Difficulty and theme only affect a newly drawn puzzle. | Identify the saved puzzle on the resume action using the rating and side to move already shown on Home. Label the settings “Next puzzle” and keep the daily completion state on the daily row. Changing difficulty should leave the resume description intact. |
| Courses | The right edge is where the eye finds “1 due” or “2 due.” Italian Game and Scotch Gambit each have **three** due, but both show a gold check in that spot. The check preserves a previously earned completion after new lines were added. It makes two of the busiest rows look finished. The headline counts 14 due across courses while the button drills three from Scotch Gambit. | Put the due count in the same place on every row with work due. Preserve prior completion in the detail text. Name the scope in the action, e.g. “Drill 3 Scotch Gambit lines,” and label the headline total “due across all courses.” |

## Reduce noise at the point of choice

| Screen | What the player sees and why it matters | Suggested change |
| --- | --- | --- |
| Computer | Aiko has a gold ring and name pill, and shares a green check with six other portraits. To a first-time visitor, the familiar selection check appears to select seven opponents. Below, six lit squares sit directly beside “7 wins · 38 losses.” The squares encode level, already printed beside Aiko’s name, but their placement invites reading them as results. | Keep the ring as the selection cue. Give the checks a visible “beaten” key or move beaten status into the selected opponent’s record. Remove the duplicate level meter and label whose wins and losses are shown. |
| Story | Ines appears in the headline, the enlarged portrait in the strip, the outlined “Next” row and the play button. The portrait strip gives little help identifying anyone by name, while the numbered rows immediately below give names and ratings. Four cues for the next opponent compete with the club rules that actually change how the game plays. | Keep the named rung, the rules and “Play Ines as White.” Use the heading for progress alone (“6 of 10 rungs climbed”). The full Ladder already provides a destination for browsing opponents. |
| Two players | With Steve set to Black, the footer repeats “Steve plays Black · the board turns.” The person holding the phone still has to infer that Bob makes the first move. “Both are rated after the game” also leaves the reader guessing what is rated. | For this standard starting position, use “Bob moves first as White” beneath the play button. Describe the actual post-game measure by name. For an imported position, derive the first mover from the position. |
| Computer and Two players | “Start from a position” looks like an informational card with a caption. It opens an import sheet, but lacks the trailing chevron used on Story’s otherwise similar “The Ladder” row. A player looking for somewhere to paste a position has to guess the whole card is a button. | Use the existing disclosure-row treatment and a verb such as “Import a position.” Keep “FEN or PGN” visible so a player can recognize the feature before opening it. |

## Shared navigation

The bottom bar has six equal slots. “Two players” alone wraps, while the colored opponent portrait and the green star on Puzzles compete with the amber active-tab marker, even on other tabs. The star’s meaning is unclear from all six screenshots. Keep the visible destination labels. Use one consistent active treatment, simplify inactive icons, and try “2 players” at this width. Check larger text sizes before adopting the shorter label.

## Checks for a revision

- With the move-21 game saved, ask a player to resume it from Home, then to start a new one. They should be able to predict both outcomes before tapping.
- With today’s puzzle complete and a separate puzzle unfinished, change difficulty and resume. The description should still identify the position that opens.
- Ask a player to find every course with three lines due by scanning the same edge of the list. On the captured screen the next course fades beneath the fixed footer. On device, scroll to the last row and check that its title, status and tap area clear the footer at normal and enlarged text sizes.
