# Changelog

**English** | [日本語](https://github.com/aztechaz357/stextage/blob/main/vscode/CHANGELOG.ja.md)

## 0.30.0

- Added event scenes (`<!-- scene: event -->`) to announce time passing or external changes. They show a Continue button without Choose again, use a dedicated frame, `◆` symbol and label, and sit on the main central path in all four map layouts.

## 0.29.0

- Open **Review path** from a game ending (or final scene) or the overview map after finishing to inspect the reached ending, final path, retried paths and value changes. Undone choices are never double counted and unseen endings stay hidden.

## 0.28.0

- Attach `<!-- if: Budget >= 48000 -->` to a choice item to enable or disable it from current values. Unavailable choices stay in place with their condition and locked status while blocking selection, and a notice with Go back and Open map buttons appears when no choice is available. Check flow also displays choice conditions.

## 0.27.0

- Use `<!-- next-if: Customer satisfaction >= 70 #busy-shop -->` before a scene heading to set its next scene using current values. The map and Check flow show the conditional routes and the default route.

## 0.26.0

- Declare game values such as a budget with `<!-- state: Budget=100000 -->` and change them on arrival with `<!-- effect: Budget-=48000 -->` before a scene heading. Current values stay visible during play and are restored when you go back or retry.

## 0.25.0

- The game map opens in the River layout by default. Use **Map layout** on the overview (O) to switch among River, Linear, Snake and Branch while keeping your progress. Set an initial layout with a comment such as `<!-- game-layout: linear -->` in the Markdown.

## 0.24.0

- Check flow now maps all paths and unseen endings. Select a finding to highlight its route and use Go to source to jump to a scene heading.

## 0.23.0

- In game mode, **Check flow** lists unreachable scenes and loops with headings and line numbers. The list updates as you edit.

## 0.22.0

- Game mode now follows a valid `next` on an `alert` scene. Earlier versions showed a warning and ignored it. Remove `next` from existing failure scenes to keep the default return to the question.
- Use `<!-- next: @retry -->` to return from a shared hint to the last question answered. The map shows retry paths as dashed lines.

## 0.21.0

- In game mode, set the next scene with `<!-- next: #target -->` before a heading.

## 0.20.0

- Switch between game and normal modes for the same Markdown. Exported HTML opens in the selected mode.

## 0.19.1

- Fixed quotes that could not be read in a dark color theme. Code and keys also keep their colors in any theme

## 0.19.0

- Presentations you play: points out a question whose choices all lead to the same scene, and a failure with nothing but its heading. Write `<!-- same -->` before the list if the same scene is what you mean

## 0.18.0

- Presentations you play: links in a list of choices that lead to no heading are pointed out above the list, with the right link when only marks or capital letters differ

## 0.17.0

- Presentations you play: `<!-- scene: ending -->` ends the story, so that each way can have its own ending. A button returns to the question chosen last, and the map shows an ending not seen yet only as `?`

## 0.16.0

- Presentations you play: `<!-- scene: warn -->` marks a result that works at a cost. You can go on from it or choose again. Results carry a mark for their kind (✕, !, ✓), and a mistyped kind is pointed out in the scene

## 0.15.0

- Presentations you play: write choices as a list of links to headings, and put `<!-- scene: alert -->` or `<!-- scene: clear -->` before the headings of the results. The scenes are placed like a flowchart, and the overview becomes a map of the way taken. Also works in exported HTML files

## 0.14.0

- Write `<!-- box -->` before a paragraph, a formula, an image or another block, and → draws a box around it. With several, they are boxed one at a time in order. Also works in exported HTML files

## 0.13.0

- Sync with the editor: press H in the presentation to highlight the lines you are presenting. It follows the current scene, the item in the spotlight, and the selected block or arrow of a Mermaid diagram

## 0.12.0

- Click an image, a diagram or a table to zoom in on it, and click again to return to the scene, also in exported HTML files

## 0.11.0

- Click a footnote (`[^1]`) or the number of a reference (`[1]`, `[1, 3]`, `[2-4]`) to read it on the spot, also in exported HTML files

## 0.10.0

- Formulas written in TeX: `$...$` within a line and `$$...$$` on its own line. They also work in exported HTML files without a network

## 0.9.0

- The name changed from zoomd to Stextage. If you used zoomd, remove it after installing Stextage. Your Markdown and `talk.ink.json` files work as before
- Exported HTML files now include the full license text of the library inside them

## 0.8.0

- Long tables, lists and code are split into pages instead of shrinking to fit one screen. The header row, the numbers and the colors continue on the next page

## 0.7.0

- Save what you wrote on the canvas: **Save** in the pen toolbar keeps lines and texts in `talk.ink.json` next to `talk.md`, and they come back the next time you open the presentation
- When you export as HTML, you can choose whether to include what you wrote

## 0.6.0

- Texts on the canvas: press T, click and type. Colors, sizes, the eraser and undo work as they do for the pen

## 0.5.0

- The button at the top right of the editor that opens the presentation now has its own color icon
- If you export while highlighting is on, the exported HTML also starts with highlighting on
- The exported HTML shows a guide to the main controls for 8 seconds after it opens
- On a touch screen, swipe left in the exported HTML for the next scene and right for the previous one

## 0.4.0

- Pen: press W in the presentation and drag to draw on the canvas, with a mouse or a pen tablet. Four colors, three widths, an eraser and undo
- Fixed: the speaker notes sometimes stayed in the editor instead of opening in a separate window
- Fixed: the presentation could freeze when moving to another scene and showing everything in quick succession
- Fixed: clicking the editor right after opening the presentation could move you back to the presentation

## 0.3.0

- Speaker notes: press P in the presentation to open the notes, the next scene and the elapsed time in a separate window. You can also move between scenes from there

## 0.2.1

First release on the Marketplace.

- Shows the Markdown you are editing as a zooming presentation beside the editor, and follows your edits without saving
- Opens the scene at your cursor. Press E in the presentation to go to the line where the scene is written
- Draws Mermaid diagrams and the images in your workspace
- Highlights one paragraph, list item or diagram block at a time, and has a laser pointer
- Exports the presentation as one HTML file
