# Glossary

**English** | [日本語](GLOSSARY.ja.md)

The terms used in the documents of this repository. When you use a new term, add it here in the same change.

## Presentations

| Term | Meaning |
|---|---|
| Normal mode | Shows every scene in source order |
| Game mode | Follows the path determined by the choices you make |
| Current values | Numbers that show the consequences of choices in a game. Set starting values such as a budget or score with `state` and changes on entry to a scene with `effect`. |
| Map layout | How scenes are arranged on the game overview. Choose River, Linear, Snake or Branch |
| Author map | A map of all paths and flow findings, including endings the player has yet to see |
| Flow check | Following choices and next actions to find unreachable scenes and loops |
| `next-if` | Sets the next scene when a condition on a declared current value matches |
| `if` | Enables a choice only when a condition on a declared current value matches |
| Play review | A summary opened at the end of a game showing the reached ending, final path, retried paths and value changes |
| Event scene | A scene marked with `<!-- scene: event -->` that announces time passing or external changes |
| `@retry` | A destination for `next` or `next-if` that returns to the last question you answered |
| Markdown | A way to write documents where marks such as `#` and `-` show headings and lists |
| Canvas | The one big plane on which all scenes are arranged |
| Scene | The content of one heading. The unit shown at one time in a presentation |
| Page | Each part of a scene that was split because it is long |
| Frame | The box around a scene. Smaller scenes can be placed inside it |
| Camera | Which part of the canvas is shown, and at what size |
| Overview | Zoomed out until the whole canvas is visible |
| Free movement | Moving by dragging and zooming, away from the order |
| Spotlight | Showing only the current item normally and fading the rest |
| Diagram spotlight | Showing only the current block of a diagram and the arrows into it normally |
| Box | The rectangle drawn during a presentation around what `<!-- box -->` marks |
| Choice | An item of a list that moves to the scene of its result when chosen |
| Block | One element of a diagram, such as a box or a circle. In a sequence diagram, one message or note |
| Laser pointer | A point of light at the mouse position. The trail is the line it leaves when moved |
| Pen | Lines drawn on the canvas by dragging. Each line belongs to the scene where it was drawn |
| Memo | A short text written on the canvas. The code calls lines and memos together marks |
| Ink file | The file that keeps the marks of a document (`talk.ink.json` for `talk.md`) |
| Card | The small panel that appears beside the number of a footnote or a reference when you click it |
| Speaker notes | Reminders of what to say, shown in a separate window that only the presenter sees |
| Export | Saving a presentation as one HTML file that opens on its own |
| front matter | Settings written between `---` lines at the top of a document |
| Mermaid | A tool that draws diagrams from definitions written as text |
| TeX | A way to write formulas as text, such as `\frac{a}{b}` |
| MathML | HTML elements for formulas, which browsers draw directly |

## Design and development

| Term | Meaning |
|---|---|
| Layer | A part of the code with one role. There are three: `core`, `viewer` and `app` |
| RenderedDeck | The data of a presentation ready to show, with diagrams and images embedded |
| Cleaning | Removing scripts and other dangerous things from HTML |
| CSP | A browser feature that limits which programs may run and where they may connect |
| OIDC | A way to receive a short-lived permission without storing a key |
| Issue / PR | A unit of work / a request on GitHub to review a change before merging it |
| CI | Running checks and tests automatically for every change |
| GitHub Pages | A GitHub service that publishes the pages of a repository |

## Requirements and tests

| Term | Meaning |
|---|---|
| USDM | A way to write requirements as a hierarchy of requirement → reason → notes → specifications |
| Requirement (`REQ-`) | Something a user can do |
| Specification (`SPEC-`) | A behavior small enough to check in the code and with tests |
| Constraint | A rule about structure or quality. A specification without one fixed place in the code |
| XDDP | A way of developing with a table of the specifications and files to change |
| Traceability | Being able to follow the links between requirements, specifications, code and tests |
| Component test (`UT-`) | A test of calculations only, without a screen |
| System test (`ST-`) | A test that uses the app in the real Chrome |
| Static check (`SA-`) | A check that examines the code without running it |
| Coverage | How much of the code the tests run through |
