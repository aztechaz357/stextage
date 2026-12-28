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

| Key | Action |
| --- | --- |
| → ↓ / Space / Enter / PageDown | Next scene (after the last scene, the overview) |
| ← ↑ / Shift + Space / PageUp | Previous scene |
| Home / End | First / last scene |
| O / Esc | Switch between the overview and the current scene (in the overview, click a scene to go there) |
| Drag | Move around freely |
| Swipe left / right (touch screen) | Next / previous scene (swipe quickly; a slow drag moves around) |
| Wheel, + / − | Zoom in and out (the wheel zooms at the pointer) |
| 0 / Esc after moving freely | Back to the current scene |
| Shift + drag, double-click | Select text |
| Click an image, a diagram or a table | Zoom in on it. Click again or press Esc to return (while the diagram spotlight is on, a click on a diagram selects a block) |
| S | Spotlight on or off: → highlights one paragraph or list item at a time and fades the rest |
| D | Diagram spotlight on or off: → or clicking a block highlights that block of a Mermaid diagram and the arrows into it, and fades the rest of the diagram |
| L | Turn the laser pointer on or off |
| C (while the laser is on) | Change its color: red, green, blue, pink |
| W | Turn the pen on or off. While it is on, drag to draw on the canvas. A pen tablet changes the thickness with pressure |
| T | Write a text: click the canvas and type. Enter starts a new line, Esc finishes. Click a text to edit it |
| C / X / Z (while the pen is on) | Change the color / use the eraser / undo |
| P | Open or close the speaker notes window |
| F | Full screen |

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
- ` ```mermaid ` code blocks are drawn as diagrams. D highlights one block at a time in flowcharts, state, class and ER diagrams, and one message or note at a time in sequence diagrams. Click an arrow to highlight it.
- `$x^2$` is a formula within the line and `$$...$$` a formula on its own line, written in TeX. Wide formulas shrink to the width of the page. If a `$` such as in an amount is taken as a formula, write `\$`.
- `[^1]` becomes a footnote number, with its text written as `[^1]: text`. With a numbered list under a heading such as "References", `[1]`, `[1, 3]` and `[2-4]` in the text are linked to its entries. Click a number to read the entry on the spot.

Example: [examples/demo.md](examples/demo.md)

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
