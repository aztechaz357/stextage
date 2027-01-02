<img src="src/app/icon.svg" alt="" width="96" height="96">

# Stextage

English | [日本語](README.ja.md)

> Spatial, zooming presentations from Markdown.

Stextage turns the Markdown you already have into a presentation that zooms and pans across one big canvas. No coordinates to write: scenes are laid out from your headings.

**Try it: https://aztechaz357.github.io/stextage/?lang=en**

![A Markdown file becomes one big canvas. The view zooms into a scene, highlights list items one by one, jumps to a diagram, points at it with a laser, and zooms back out.](docs/images/demo.gif)

## Your files never leave your device

Everything, from opening to exporting, happens inside your browser. On the published page, a Content Security Policy also blocks the page from sending data out. Only when your document uses images from the web are those images loaded from their sites.

## Usage

Open the link above and drop a Markdown file. If your document uses local images, drop the whole folder.

## What you can do

Look up what you want to do to find how. The main features also have buttons at the top, which appear when you move the mouse during a presentation.

### Open, preview and share

| To do this | Do this |
| --- | --- |
| Turn Markdown into a presentation | Drop the file, or choose it with "Open a file" |
| Show local images too | Drop the whole folder, or choose it with "Open a folder" |
| Just try it | Click "See a demo" |
| Try a presentation you play by choosing | Pick one under "Play a sample by choosing" on the start page, or open the [advanced demo](https://aztechaz357.github.io/stextage/?lang=en&demo=game) directly. "Read the Markdown" shows how each one is written |
| See how it looks while you write | Use the [VS Code extension](#vs-code-extension) or the [command](#command) |
| Share the presentation as one file | Click "Export as HTML", or add `--export` to the command |
| Change the language of the interface | Choose it at the top right of the start page |

To add formulas, diagrams, footnotes, speaker notes and more, see [Writing Markdown](#writing-markdown).

### Move through the presentation

| To do this | Do this |
| --- | --- |
| Go to the next scene (after the last scene, the overview) | → / ↓ / Space / Enter / PageDown. On a touch screen, swipe left quickly |
| Go back to the previous scene | ← / ↑ / Shift + Space / PageUp. On a touch screen, swipe right quickly |
| Go to the first / last scene | Home / End |
| Show the overview | O or Esc. Press again to return to the current scene |
| Jump to any scene | Press O for the overview, then click the scene |
| Fill the screen | F. Press again to leave |
| See the notes, the next scene and the elapsed time on your side only | P opens a separate window. Press again to close it |

### Zoom in and look around

| To do this | Do this |
| --- | --- |
| Show an image, a diagram or a table large | Click it. Click again or press Esc to return (while the diagram spotlight is on, a click on a diagram selects a block) |
| Move around | Drag (on a touch screen, drag slowly) |
| Zoom in and out | Wheel (zooms at the pointer), or + / − |
| Return to the current scene after moving freely | 0 or Esc |
| Read a footnote or a reference on the spot | Click its number |
| Select text | Shift + drag, or double-click |

### Show what you are talking about

| To do this | Do this |
| --- | --- |
| Highlight one paragraph or list item at a time | Press S, then → to move on. The rest fades. Press S again to stop |
| Highlight one block of a Mermaid diagram at a time | Press D, then → to move on, or click a block or an arrow. The arrows into the block are highlighted too, and the rest of the diagram fades. Press D again to stop |
| Draw a box around a paragraph, a formula or an image | Write `<!-- box -->` before it in the Markdown, then press → |
| Point with a laser | L. Press again to turn it off |
| Change the color of the laser | C while the laser is on (red, green, blue, pink) |

### Write on the canvas

| To do this | Do this |
| --- | --- |
| Draw lines | Press W, then drag. A pen tablet changes the thickness with pressure. Press W again or Esc to stop |
| Write a text | Press T, then click the canvas and type. Enter starts a new line, Esc finishes |
| Edit a text you wrote | Click it while the text tool (T) is on |
| Change the color | C while the pen is on, or click a color in the pen toolbar |
| Change the line thickness or the text size | Click one of the black dots of different sizes in the pen toolbar |
| Erase a part | Press X while the pen is on, then drag over it |
| Undo | Z or Ctrl + Z while the pen is on |
| Erase everything | Click "Clear all" in the pen toolbar |
| Keep it for the next time | Click "Save" in the pen toolbar |

### About saving and exporting

"Save" in the pen toolbar keeps your lines and texts in a separate file, `talk.ink.json` for `talk.md`. In the browser it is downloaded: put it next to the Markdown file and open the folder, or select both files, and they come back on the same scenes. The VS Code extension saves and reads it next to the document. Your Markdown never changes, and what you do not save is gone when you close the presentation.

"Export as HTML" saves the presentation as a single HTML file. It opens without a network connection, except for images from the web. If you export while the spotlight or the diagram spotlight is on, the file starts with it on. If you wrote on the canvas, you choose whether to include it. The keys above also work in the file, except P. A short guide to the main controls appears when the file is opened.

The interface follows your browser's language: Japanese or English. You can switch at the top right of the start page, or open a link with `?lang=en` or `?lang=ja`.

## VS Code extension

Shows the Markdown you are editing as a presentation beside the editor, and follows your edits.

Install [Stextage from the Marketplace](https://marketplace.visualstudio.com/items?itemName=aztechaz357.stextage), or search for "Stextage" in the Extensions view of VS Code.

Open a Markdown file and click **Open with Stextage** above the editor. See [the extension's page](vscode/README.md) for more.

## Command

Write in your usual editor and watch the presentation in the browser. Each time you save, it shows the new content and stays on the same scene.

It is not on npm yet. Build it from this repository and install it (Node.js 22 or later runs it; building needs 24 or later):

```sh
npm install
npm run command
npm install --global ./command/stextage.tgz
```

```sh
stextage talk.md
```

Images in the folder where you run the command are shown too. Only your computer can open the address it prints. Press Ctrl+C to stop. `stextage --help` lists the options.

To write the presentation to one HTML file without opening a window:

```sh
stextage talk.md --export talk.html
```

This uses the Chrome or Edge on your computer. If `talk.html` already exists, it is replaced. Add `--with-ink` to include what you wrote on the canvas and saved in `talk.ink.json`.

## Writing Markdown

- Each heading is one scene. The top heading sits large in the center, the next level is placed around it, and deeper levels sit small inside their parent.
- `---` starts a new page within the same scene. Content that does not fit on one screen is also split into pages. Long tables, lists and code are split between rows, items and lines, and the header row and the numbers continue on the next page.
- Front matter is not shown. `title` sets the document title, and `lang` (such as `en`) sets its language.
- `<!-- note: what to say -->` becomes the speaker note of that scene. It appears only in the separate window opened with P, never on the audience screen or in exported HTML.
- `<!-- box -->` before a paragraph, a formula, an image or another block draws a box around it when you press → during the presentation. With several, they are boxed one at a time in order.
- With questions and choices, people choose what happens next. See [Presentations you play](#presentations-you-play).
- ` ```mermaid ` code blocks are drawn as diagrams. D highlights one block at a time in flowcharts, state, class and ER diagrams, and one message or note at a time in sequence diagrams. Click an arrow to highlight it.
- `$x^2$` is a formula within the line and `$$...$$` a formula on its own line, written in TeX. Wide formulas shrink to the width of the page. If a `$` such as in an amount is taken as a formula, write `\$`.
- `[^1]` becomes a footnote number, with its text written as `[^1]: text`. With a numbered list under a heading such as "References", `[1]`, `[1, 3]` and `[2-4]` in the text are linked to its entries. Click a number to read the entry on the spot.

Example: [examples/demo.md](examples/demo.md)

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

Open [The queue](examples/next.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=next)) and press → to reach the question. Choose 1 (Checkout) or 2 (Kitchen), then press → twice to go through the matching explanation to Review. Press → again to return to the question.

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

Open the [sandwich shop example](examples/game-state.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=game-state)) and press → to reach the question. Press 1 to hire a worker. The budget drops from 100,000 to 52,000 and customer satisfaction rises from 50 to 70. Choose again to restore the starting values, then press 2. The budget stays at 100,000 and satisfaction falls to 40.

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

In the [sandwich shop with conditional routes](examples/game-next-if.md), choices 1, 2, 3 and 4 give customer satisfaction scores of 69, 70, 71 and 90.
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

In the [sandwich shop with conditional choices](examples/game-choice-if.md), choosing 1 lowers the budget to 47,999 and locks “Hire a part-time worker”. Go back and choose 2 to keep the budget at 48,000 and unlock it.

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

No retry button is shown; readers move on at their own pace with **Continue** or `→` (following `next`, or the next scene that is not a choice result when omitted). Event scenes use a dedicated frame, `◆` symbol and label without relying on color or motion alone, and sit on the main central path in all four map layouts. Example: [examples/game-event.md](examples/game-event.md)

**Choose a map layout**

Press O in game mode and use **Map layout** to rearrange the overview. Press O again to resume from the same scene. Your path and choices carry over when you switch layouts.

| Layout | Markdown value | Arrangement |
| --- | --- | --- |
| River (default) | `river` | The main path curves gently, with other outcomes on either side |
| Linear | `linear` | The main path runs left to right, as in earlier versions |
| Snake | `snake` | Each question and its outcomes stay on the same row. The next row runs in the opposite direction |
| Branch | `branch` | Outcomes spread to either side of the question. The next question appears below |

To set the initial layout, put a comment such as `<!-- game-layout: linear -->` at the start of the Markdown, after front matter if present. A missing or unrecognized value opens in River. The setting applies to game mode in the browser, VS Code and exported HTML. Choosing a layout during playback applies to the current presentation. Exported HTML reads its initial map layout from the Markdown setting.

Open [Five-question practice](examples/five-questions.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=five-questions)) to compare layouts on a longer map. Press → at the title, then use 1 to try a failure or 2 to succeed. Press → from the result to continue. Press O to open the map and compare the layouts.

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

Example: [examples/game.md](examples/game.md) ([play it](https://aztechaz357.github.io/stextage/?lang=en&demo=game))

## Development

Documents: [requirements, design, test cases and more](https://aztechaz357.github.io/stextage/docs/)

```sh
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run check` | Check formatting and lint |
| `npm run typecheck` | Check types |
| `npm test` | Test parsing, layout, and camera math |
| `npm run e2e` | Test the app in Chrome |
| `npm run vscode` | Build the VS Code extension into `vscode/stextage.vsix` |
| `npm run e2e:vscode` | Test the extension in the real VS Code |
| `npm run command` | Build the command into `command/stextage.tgz` |
| `npm run e2e:command` | Test the command with Chrome |
| `npm run build` | Build into `dist/` |
| `npm run demo` | Record the demo above again (needs [ffmpeg](https://ffmpeg.org/)) |
| `npm run demo:vscode` | Record the demo of the VS Code extension again, in the real VS Code (needs ffmpeg and the Japanese language pack) |
| `npm run logo` | Make the PNG images again from `src/app/icon.svg` |
| `npm run trace` | Regenerate the requirements, test cases and other documents from `spec/usdm/*.yaml` and the tags in the code |
| `npm run site` | Build the app and the documents into `dist/`, as they are published |

GitHub runs all of these on pull requests and on pushes to `main`. When they pass on `main`, the app is published to GitHub Pages.

- `src/core`: Markdown parsing, layout, and camera math. Independent of the screen.
- `src/viewer`: The player, shared by the app and exported HTML files.
- `src/app`: Opening files, converting to HTML, and exporting.
- `src/vscode`: The VS Code extension.
- `src/command`: The `stextage` command.

## License

[MIT](LICENSE)
