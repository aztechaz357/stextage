# Architecture — Stextage

**English** | [日本語](architecture-design.ja.md)

Related documents: [Requirements](../../spec/generated/requirements-spec.md), [Specification](../../spec/generated/specification.md), [Test design](test-design.md), [Traceability matrix](../../spec/generated/traceability-matrix.md), [Glossary](../../GLOSSARY.md)

## 1. Purpose

Turn a Markdown file into a presentation that zooms and moves across one big canvas.

What must hold:

1. Headings alone give a clear arrangement, without writing coordinates
2. The contents of files are never sent anywhere
3. A presentation can be handed over as one file that opens without a network

## 2. Decisions

| # | Topic | Decision | Not chosen |
|---|---|---|---|
| 1 | Where it runs | **Only in the browser. No server** | Convert on a server (files would have to be sent) |
| 2 | Scenes and arrangement | **One scene per heading, arranged automatically** | Ask for coordinates (they would have to be redone after every edit) |
| 3 | Drawing | **Place HTML elements and move the whole canvas with CSS `transform`** | Draw on a canvas element (text selection, links and screen readers would have to be rebuilt) |
| 4 | UI library | **None** | React (the player goes into every exported file, so it should stay small) |
| 5 | Export format | **One HTML file** | PDF or video (zooming and controls would be lost) |
| 6 | Place of the app and the documents | **The app at the top, the documents in `docs/`** | Start with the documents (people should see it working first) |

## 3. Technology

| Role | Choice | Reason |
|---|---|---|
| Language and build | TypeScript 7 / Vite 8 | A standard setup |
| Reading Markdown | marked | Gives data for each block, which is easy to split into scenes |
| Cleaning HTML | DOMPurify | Removes scripts from documents made by others |
| Diagrams | Mermaid 13 | Widely used in documents. Loaded only when there is a diagram |
| Formulas | Temml | Turns TeX into MathML. The browser draws it, so exported files need no large fonts. Loaded only when there is a formula |
| Code colors | highlight.js | Covers the languages needed and is small |
| Camera movement | `interpolateZoom` in d3-interpolate | Calculates a path that zooms out and back in for distant scenes |
| Checks and formatting | Biome 2 | One fast tool for both |
| Tests | Vitest 5 / Playwright 1 | Calculations / use in the browser |

Everything is free and has a license that allows publishing and distribution.

## 4. Architecture

### 4.1 Data flow

```mermaid
flowchart TD
    M["Markdown"] -->|"parseDeck"| D["Tree of scenes"]
    D -->|"renderDeck<br>diagrams, images, cleaning"| R["RenderedDeck<br>(safe HTML)"]
    R -->|"startPlayer"| P["Measure and<br>split into pages"]
    P -->|"layoutDeck"| L["Arrangement on the canvas<br>and order"]
    L --> C["Show with the camera"]
    R -->|"exportHtml"| H["One HTML file"]
    H -->|"the same startPlayer"| P
```

`RenderedDeck` is data that can be written as JSON and already contains the diagrams and local images. From there on, the app and the exported file run the same program.

### 4.2 Layers and direction of dependencies

```mermaid
flowchart TD
    A["app<br>choosing files, converting, exporting"] --> V["viewer<br>player, spotlight, laser, pen"]
    A --> C["core<br>parsing, layout, camera calculations"]
    V --> C
```

| Layer | Role | May use |
|---|---|---|
| `src/core` | Calculations. The same input always gives the same result | Only libraries that do not touch the screen |
| `src/viewer` | Plays the presentation. Also goes into exported files | `core` |
| `src/app` | The browser app. The extension also uses its conversion, export and controls | `core` and `viewer` |
| `src/vscode` | The VS Code extension. `extension.ts` runs in VS Code and `view.ts` in the presentation view | `core`, `viewer` and `app` |
| `src/command` | The `stextage` command. Runs in Node. The browser side is `app` itself | `core`, `viewer` and `app` |

`SA-LAYER` finds violations.

`core/author-map.ts` arranges scenes and arrows using the source and histories from flow validation. `app/author-map.ts` shows findings and content independently of playback. Only VS Code supplies a callback to jump to the heading line.

`core/game-state.ts` records initial values on the first game node and changes on individual nodes. When play advances, `viewer/player.ts` uses `viewer/game-values.ts` to compute the next values and keeps the previous values in the navigation history. Back restores the last entry. Retry restores the entry from just before the choice. Exported HTML starts from the initial values.

The core resolves conditional destinations when reading the game. The viewer uses the same decision for the forward button and navigation, using the current scene’s values. The core also exposes all conditional and default routes to map layout and flow validation. Flow validation explores scene and question history without enumerating numerical values.

The core reads choice conditions (`<!-- if: ... -->`) with the same comparison syntax and stores them on each choice in `GameNode`. The viewer updates choice availability and empty-choice notices from current values while blocking click, tap and keyboard selection of unavailable items. The author map displays choice conditions alongside choices.

`core/game-review.ts` summarizes the playback trail and retried attempts into the final path, retried paths, starting and final values and per-choice changes. `viewer/game-review.ts` renders that summary in a modal dialog shared across the browser, exported HTML and VS Code.

Event scenes (`event`) are a member of `SCENE_KINDS` in `core/game.ts`, and `core/flow-layout.ts` keeps them on the main central path in all four layouts. `app/render.ts` adds the label and Continue button, and `viewer/journey.ts` applies a subtle arrival animation when motion is allowed.

### 4.3 Arrangement

1. Put `#` in the center and the `##` scenes on an ellipse around it. Widen the ellipse while anything overlaps.
2. If there is room, enlarge the `#` title.
3. Put `###` and deeper inside the frame of the parent, scaled down. Choose the right side or the bottom, whichever fits a 16:9 screen better.

Page heights are measured by actually drawing the page, because they depend on fonts and text widths and cannot be calculated.

In game mode, the viewer measures scene and choice labels in the DOM and passes their sizes to `layoutFlow` in `core`. The core uses the connections between scenes to calculate River, Linear, Snake and Branch from those measurements, with 16:9 as the reference for fitting the overall map. Resizing the window refits the camera to the same scene positions.

The Markdown opening comment supplies the initial layout through `RenderedDeck`, including in exported HTML. The shared viewer control updates the layout and camera during playback while preserving game progress.

### 4.4 Camera and free movement

- The camera is three numbers: the center and the width of what it shows. Moving between scenes, dragging and zooming only change these three.
- The current scene in the order is remembered during free movement. `0` or the arrow keys return to it.
- `will-change` is set only while moving. If it were always set, text would be blurred after zooming in.

### 4.5 Export

The build bundles `src/viewer/exported.ts` into one script, and the app keeps it as a string. Exporting puts that script, the CSS and the JSON of `RenderedDeck` into one HTML file.

### 4.6 VS Code extension

The presentation runs in a webview, which cannot read files. It asks the extension for each image, and the extension reads only images inside the workspace folder. After an edit, the new presentation is prepared out of sight and then replaces the old one, so the screen does not go blank. The current scene is found again by its title.

Each page remembers the line where it starts in the document. Moving between the cursor and a scene uses this line. The lines are left out of exported files.

The speaker notes are a second webview, which the extension moves to its own window. The two views cannot reach each other, so the extension passes the current scene to the notes, and keys and buttons back to the presentation. The notes are drawn by the same code as in the browser.

### 4.7 Command

`stextage talk.md` runs a small server that only this computer can reach, and opens the app in the browser. When the file changes, the server sends the document with Server-Sent Events. The app prepares the new presentation, then swaps it in and keeps the current scene and the features in use. The server notices changes by checking the time of the file every 0.2 seconds, which also works with editors that write another file and then replace the original.

With `--export`, the command opens the same app in Chrome or Edge without a window, and the app posts the HTML back to the server. Diagrams are drawn and sized by a browser, so this gives the same result as the Export button. The browser runs with a temporary profile, which is deleted at the end.

## 5. Safety

| Risk | Protection |
|---|---|
| A script in the document runs | DOMPurify removes scripts and `javascript:` links |
| The contents of the document leave the device | There is no code that sends them. The published page also blocks it with `connect-src 'none'` in its CSP |
| Other people or other pages read from the command's server | It listens only on `127.0.0.1`, puts a key that changes every time in the address, and checks `Host`. It only gives out the document, its ink file and the images in the folder |
| Text of the document becomes a script in the exported file | `<` is replaced with its JSON escape before embedding |

Only images from the web written in the document are loaded from their sites. Those sites can tell that the image was loaded.

## 6. Current limits

- Formulas look different depending on the math font of the device. Without one, some symbols may have the wrong size
- References are linked by number. `[@key]` and (author, year) are not supported
- The browser app does not notice changes to the chosen file. Open it again after editing, or use the command
- Exporting with the command needs Chrome or Edge
