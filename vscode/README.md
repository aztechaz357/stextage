# Stextage for VS Code

**English** | [日本語](https://github.com/aztechaz357/stextage/blob/main/vscode/README.ja.md)

Turn the Markdown you are editing into a presentation that zooms across one big canvas. No slides to design: write headings, and Stextage places them, connects them and moves between them.

![In VS Code, a Markdown file opens as a presentation beside the editor. The view zooms into a scene, a line added in the editor appears in it at once, and the view moves on to a diagram and back out.](https://raw.githubusercontent.com/aztechaz357/stextage/main/docs/images/vscode.gif)

## Get started

1. Open a Markdown file.
2. Click **Open with Stextage** at the top right of the editor. You can also run it from the Command Palette, or right-click a file in the Explorer.
3. Press → to move to the next scene, and O to see everything at once.

The presentation opens beside the editor. Keep writing: it follows your edits without saving and stays on the scene you are looking at. To see the scene at your cursor, click **Open with Stextage** again. To fix the scene on screen, press E.

## What it does

- **Zooms instead of flipping slides.** Each heading becomes a scene, and deeper headings sit inside their parent. Your audience always sees where they are.
- **Draws Mermaid diagrams.** Walk through a flowchart, a state diagram or a sequence diagram one block at a time.
- **Shows formulas.** `$...$` and `$$...$$` written in TeX appear as formulas.
- **Shows your images.** Images in your workspace appear as they are.
- **Points at what you are talking about.** Fade everything except the current item, or use the laser pointer.
- **Takes you to the right place.** Go from the cursor to its scene, and from a scene back to the line where it is written.
- **Highlights the text you are presenting.** Press H, and the editor highlights the lines of the current scene and follows as you move. With S or D on, it highlights only the current item, or the lines of the diagram block you click.
- **Shows your speaker notes.** Press P to open them in a separate window with the next scene and the elapsed time. Put it on your own screen while the audience sees the presentation.
- **Lets you draw as you talk.** Press W and circle a word or sketch on the canvas with a mouse or a pen tablet, or press T and click to type a short text. What you add stays with its scene. Click **Save** to keep it in `talk.ink.json` next to `talk.md`, and it comes back the next time you open the presentation. Your Markdown does not change.
- **Exports one HTML file.** Click **Export as HTML** and share the file. It opens in any browser, without VS Code or Stextage. If the spotlight is on when you export, the file starts with it on. If you wrote on the canvas, you choose whether to include it.

![A view zooms into a scene, highlights list items one by one, jumps to a diagram, and zooms back out](https://raw.githubusercontent.com/aztechaz357/stextage/main/docs/images/demo.gif)

## Keys

Click the presentation first if you were typing in the editor.

| Key | Action |
| --- | --- |
| → / Space | Next scene (after the last scene, everything at once) |
| ← / Shift + Space | Previous scene |
| Home / End | First / last scene |
| O / Esc | See everything, or go back to the scene |
| Drag, wheel, + / − | Look around freely |
| 0 | Return to the scene after looking around |
| Click an image, a diagram or a table | Zoom in on it. Click again or press Esc to return (while the diagram spotlight is on, a click on a diagram selects a block) |
| P | Open or close the speaker notes |
| E | Edit this scene: move to its line in the editor |
| H | Sync with the editor on or off: highlight the lines you are presenting |
| S | Spotlight one paragraph or list item at a time |
| D | Spotlight one diagram block at a time |
| L | Laser pointer |
| W | Pen: drag to draw on the canvas |
| T | Text: click the canvas and type. Esc finishes |
| C | Change the color of the laser pointer or the pen |
| X / Z | Eraser / undo, while the pen is on |

## Writing Markdown

Ordinary Markdown works as it is.

````markdown
# Title in the center

## A scene around it

- One point
- Another point

---

A second page of the same scene

### A smaller scene inside

```mermaid
flowchart LR
  A[Write] --> B[Zoom]
```
````

- `---` starts a new page in the same scene. Long content is also split into pages, including long tables, lists and code.
- `$x^2$` is a formula within the line and `$$...$$` a formula on its own line, written in TeX. If an ordinary `$` is taken as a formula, write `\$`.
- `[^1]` becomes a footnote number, with its text written as `[^1]: text`. With a numbered list under a heading such as "References", `[1]`, `[1, 3]` and `[2-4]` in the text are linked to its entries. Click a number to read the entry on the spot.
- `<!-- note: what to say -->` is a speaker note. It is never shown in the presentation or put in exported files.
- `<!-- box -->` before a paragraph, a formula, an image or another block draws a box around it when you press → during the presentation. With several, they are boxed one at a time in order.
- With questions and choices, people choose what happens next. See "Presentations you play" below.

### Presentations you play

Playable presentations open in game mode. To review every outcome, click “Switch to normal mode” at the bottom left. Choices stay in the text and → visits every scene in source order. Switching either way restarts the presentation and clears the path. Exported HTML opens in the mode selected when you exported it and includes the same switch.

Write the choices of a question as a list of links to headings. Choosing one moves to the scene of that heading.

```markdown
# Beat the queue!

## Where do you act?

- [Add a cashier](#the-queue-is-just-as-long)
- [Move a cashier to the kitchen](#the-queue-is-gone)

<!-- scene: alert -->
## The queue is just as long!

There were already enough cashiers.

<!-- scene: clear -->
## The queue is gone!

You helped the slowest step.
```

Write the kind of the scene before the heading of each result.

| Write | Kind | Going on from it |
| --- | --- | --- |
| `<!-- scene: alert -->` | Failure | Returns to the question by default |
| `<!-- scene: warn -->` | Works, at a cost | Moves on like success. A button returns to the question |
| `<!-- scene: clear -->` | Success | Moves to the next scene that is not the result of a choice |
| `<!-- scene: event -->` | Event (situation change) | Shows no retry button and advances with Continue or → |
| `<!-- scene: ending -->` | The end of the story | Shows the map of the way taken. A button returns to the question chosen last |

To bring separate explanations back to a shared review, put the destination just before each explanation's heading.

```markdown
<!-- next: #review -->
## Checkout explained
```

In game mode, use `next` on scenes without choices. For example, show a hint after a failed attempt and let the player try again.

```markdown
## How can we shorten the line?

- [Open another register](#failure)
- [Add a cook](#success)

<!-- scene: alert -->
<!-- next: #hint -->
## Failure

We take more orders, but the line keeps growing.

<!-- next: @retry -->
## Hint

Orders are piling up in the kitchen.

<!-- scene: ending -->
## Success

The line is gone.
```

On failure, click **Go on with this** or press → for the hint. **Choose again** returns directly to the question. The map shows solid lines for progress and dashed lines for retries.

At the hint, press → to follow `@retry` back to the last question you answered. Several questions can share the same hint. Pressing ← retraces your steps, taking you back to the failure in this example.

You can also use `next` on `clear` and `warn`. A missing heading, a link to the same scene, a directive on an ending or a scene with choices, or an `@retry` before any answer shows a warning and leaves the default behavior in place. Normal mode follows source order.

Open [The queue](https://github.com/aztechaz357/stextage/blob/main/examples/next.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=next)) and press → to reach the question. Choose 1 (Checkout) or 2 (Kitchen), then press → twice to go through the matching explanation to Review. Press → again to return to the question.

After the `#` of a link, write the heading changed as follows. These rules follow the links to headings on GitHub.

| Rule | Heading | Link |
| --- | --- | --- |
| Remove marks such as `!` `?` `,` | `Wait, what?` | `#wait-what` |
| Turn spaces into `-` | `next step` | `#next-step` |
| Use lowercase letters | `Stage Clear!` | `#stage-clear` |
| Add a number from the second heading of the same name | the second `Failed` | `#failed-1` |

- To choose, click or press the number key. You can also go through the choices with → and decide with Enter. ← returns to the scene you saw just before.
- The overview (O) becomes a map of the way taken. An ending not seen yet shows only `?`.
- Indent the lines below a link to add an explanation or code to the choice.

**Show how a choice affects a budget or score**

Open the [sandwich shop example](https://github.com/aztechaz357/stextage/blob/main/examples/game-state.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=game-state)) and press → to reach the question. Press 1 to hire a worker. The budget drops from 100,000 to 52,000 and customer satisfaction rises from 50 to 70. Choose again to restore the starting values, then press 2. The budget stays at 100,000 and satisfaction falls to 40.

Use `state` at the start of the document (after any front matter) to give each value a name and an integer starting amount.

```markdown
<!-- state: Budget=100000, Customer satisfaction=50 -->
# Sandwich shop
```

Put `effect` immediately before the heading of the scene that changes the values. Use `+=` to add and `-=` to subtract. Separate entries with commas.

```markdown
<!-- scene: warn -->
<!-- effect: Budget-=48000, Customer satisfaction+=20 -->
## Hire

The queue got shorter, but payroll costs went up.
```

Game mode keeps current values visible. A choice or forward step applies the changes once each time you enter the scene. Turning a page within a scene or jumping directly from the map leaves the values unchanged. Press ← to restore the previous scene and its values. Choosing again or following `@retry` restores the values just before the choice. Duplicate entries, undeclared names and invalid numbers trigger a warning and are ignored.

Switch to normal mode and back to game mode to start over. Exported HTML also starts from the initial values.

**Choose the next scene using current values**

Put `next-if` immediately before the heading of a scene without choices.

```markdown
<!-- next-if: Customer satisfaction >= 90 #booming-shop -->
<!-- next-if: Customer satisfaction >= 70 #busy-shop -->
<!-- next: #struggling-shop -->
## Closing review
```

Compare a value declared with `state` to a signed safe integer using `<`, `<=`, `==`, `!=`, `>=` or `>`.
The first matching condition from top to bottom sets the destination. If none match, follow `next` if present or use the default action.

The check uses current values after the scene’s own `effect`. The destination’s `effect` runs on arrival.
Presenter notes preview the destination you will reach with Next. Any remaining pages in the current scene come first.
When you go back or choose again and then advance, the conditions use the values at that point.

A condition can also lead to `@retry`. Without a previous choice, a warning appears and the player follows `next` if present or uses the default action.
An invalid condition, undeclared name, missing heading or link to the same scene triggers a warning and skips that line.
Conditions on scenes with choices or on endings also trigger a warning and are ignored. Normal mode follows source order.

In the [sandwich shop with conditional routes](https://github.com/aztechaz357/stextage/blob/main/examples/game-next-if.md), choices 1, 2, 3 and 4 give customer satisfaction scores of 69, 70, 71 and 90.
Advance from Closing review to see Struggling shop at 69, Busy shop at 70 or 71, and Booming shop at 90.

**Enable or disable choices using current values**

Attach `<!-- if: ... -->` to a choice item so players can choose it only when current values match.

```markdown
- [Hire a part-time worker](#hire) <!-- if: Budget >= 48000 -->
- [Keep the current staff](#keep-the-current-staff)
```

Compare a value declared with `state` to a signed safe integer using the same operators as `next-if` (`<`, `<=`, `==`, `!=`, `>=`, `>`). You can place the comment on the link line or an indented line in the same item.

Unavailable choices stay in place with their original numbers, showing an “Unavailable” label and the condition without relying on color alone. Clicks, taps, number keys and arrow-plus-confirm actions cannot select them and leave history and values unchanged. Cycling with arrow keys skips unavailable items. Going back or choosing again updates availability using the restored values. Jumping directly from the map keeps current values unchanged and checks availability against them.

When no choice in a scene is available, a notice appears with **Go back** (when history exists) and **Open map** buttons, and unavailable items are omitted from the presenter notes preview. Invalid conditions, undeclared names and duplicate conditions on the same choice trigger a warning and are ignored while keeping the choice available. Normal mode omits choice conditions and follows source order.

In the [sandwich shop with conditional choices](https://github.com/aztechaz357/stextage/blob/main/examples/game-choice-if.md), choosing 1 lowers the budget to 47,999 and locks “Hire a part-time worker”. Go back and choose 2 to keep the budget at 48,000 and unlock it.

**Review your path and value changes at the end**

When you reach an ending (or a final scene with no next destination), a **Review path** button appears. After pressing `→` to open the overview map, the same button also appears at the bottom right.

- Shows the reached ending along with counts for choices, retries (Choose again and `@retry`), steps undone with Back and direct map jumps. Map browsing and direct jumps are not counted as choices or retries.
- For games with declared values (`state`), shows a table of starting values, final values and total changes, plus per-choice changes. Undone attempts appear separately under **Retried paths** and are never double counted in final values.
- For games without values, omits the value table and change badges while still showing the ending, final path and retried paths.
- Opening or closing the review leaves your position, history, current values and unseen endings (`?`) unchanged. Normal mode hides the review controls, and restarting by switching modes resets the history.

**Announce situational changes with event scenes**

Use `<!-- scene: event -->` to distinguish time passing or external changes from the direct result of a choice. Write the before-and-after details in the Markdown body and use `effect` for game value changes.

```markdown
<!-- scene: event -->
<!-- effect: Customers+=20 -->
## A new building opens

One month later, traffic grew from 30 to **50 customers/hour**.
```

No retry button is shown; readers move on at their own pace with **Continue** or `→` (following `next`, or the next scene that is not a choice result when omitted). Event scenes use a dedicated frame, `◆` symbol and label without relying on color or motion alone, and sit on the main central path in all four map layouts. Example: [examples/game-event.md](https://github.com/aztechaz357/stextage/blob/main/examples/game-event.md)

**Choose a map layout**

Press O in game mode and use **Map layout** to rearrange the overview. Press O again to resume from the same scene. Your path and choices carry over when you switch layouts.

| Layout | Markdown value | Arrangement |
| --- | --- | --- |
| River (default) | `river` | The main path curves gently, with other outcomes on either side |
| Linear | `linear` | The main path runs left to right, as in earlier versions |
| Snake | `snake` | Each question and its outcomes stay on the same row. The next row runs in the opposite direction |
| Branch | `branch` | Outcomes spread to either side of the question. The next question appears below |

To set the initial layout, put a comment such as `<!-- game-layout: linear -->` at the start of the Markdown, after front matter if present. A missing or unrecognized value opens in River. The setting applies to game mode in the browser, VS Code and exported HTML. Choosing a layout during playback applies to the current presentation. Exported HTML reads its initial map layout from the Markdown setting.

Open [Five-question practice](https://github.com/aztechaz357/stextage/blob/main/examples/five-questions.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=five-questions)) to compare layouts on a longer map. Press → at the title, then use 1 to try a failure or 2 to succeed. Press → from the result to continue. Press O to open the map and compare the layouts.

**Check the flow before sharing**

Click **Check flow** in the game toolbar in your browser or VS Code. The author map shows every path, including unseen endings. Select a finding to highlight its scenes and the path of a loop.

Arrows distinguish numbered choices, default steps (Continue), fixed `next` targets and conditional `next-if` routes. All map layouts show each condition and the default route. During play, only the routes taken are highlighted. Check flow follows all conditional and default destinations without enumerating numerical values. Dashed arrows show Choose again and `@retry`. Select a scene to read its content and destinations. For a shared hint, check where each question sends you back. In VS Code, **Go to source** takes you to the selected heading.

- **Warning** — A scene is unreachable from the start, or a loop has no way to finish even after retrying. This includes an appendix after an ending if no path leads to it.
- **Note** — Pressing → repeatedly loops through scenes such as Failure → Hint → Failure, but **Choose again** offers an exit. To return to the question from the hint, put `<!-- next: @retry -->` before the hint heading.

The check excludes ←, direct jumps from the map and replay after an ending. Close the list to resume where you were. Normal mode and exported HTML omit the button.

A question whose choices all lead to the same scene, and a failure with nothing but its heading, are pointed out in the scene. Filling them in also fills gaps in the explanation. If the same scene is what you mean, write `<!-- same -->` before the list, and it is not pointed out.

If the choices stay ordinary links, check these two things:

- The document has `<!-- scene: alert -->`, `<!-- scene: warn -->`, `<!-- scene: clear -->`, `<!-- scene: event -->` or `<!-- scene: ending -->` somewhere. Without it, lists are not taken as choices, so that a table of contents stays as it is.
- Every item of the list starts with a link to a heading in the document. **When you change a heading, change its links too.** If even one leads nowhere, the whole list is not taken as choices, and the links that lead nowhere are shown above it.

Example: [examples/game.md](https://github.com/aztechaz357/stextage/blob/main/examples/game.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=game))

## Privacy

Your files never leave your computer. The extension reads only images inside your workspace folder, and the presentation cannot send anything out. Only when your document uses images from the web are those images loaded from their sites.

## Not available yet

- A full screen button in the presentation. Use the [browser version](https://aztechaz357.github.io/stextage/) for it.

## More

- Requires VS Code 1.100 or later. The interface is in English or Japanese, following the display language of VS Code.
- [Try it in the browser](https://aztechaz357.github.io/stextage/)
- [Source code](https://github.com/aztechaz357/stextage)
- [Report a problem or suggest an idea](https://github.com/aztechaz357/stextage/issues)
