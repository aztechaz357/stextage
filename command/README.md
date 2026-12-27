# zoomd

**English** | [日本語](https://github.com/aztechaz357/zoomd/blob/main/command/README.ja.md)

Turn a Markdown file into a presentation that zooms across one big canvas. Write in your usual editor, and the presentation in your browser follows each time you save.

![A view zooms into a scene, highlights list items one by one, jumps to a diagram, and zooms back out](https://raw.githubusercontent.com/aztechaz357/zoomd/main/docs/images/demo.gif)

## Get started

You need [Node.js](https://nodejs.org/) 22 or later.

```sh
npx zoomd talk.md
```

Your browser opens the presentation. Press → to move to the next scene, and O to see everything at once. Press Ctrl+C in the terminal to stop.

To use it often, install it with `npm install --global zoomd` and run `zoomd talk.md`.

## What it does

- **Zooms instead of flipping slides.** Each heading becomes a scene, and deeper headings sit inside their parent.
- **Follows your saves.** The scene you are looking at stays on screen.
- **Draws Mermaid diagrams and shows your images.** Images in the folder where you run the command appear as they are.
- **Helps you talk.** Use the spotlight, the laser pointer, the pen and the speaker notes.
- **Exports one HTML file.** It opens in any browser, without zoomd.

## Export to HTML

```sh
npx zoomd talk.md --export talk.html
```

No window opens. This uses the Chrome or Edge on your computer. If `talk.html` already exists, it is replaced.

## Options

| Option | What it does |
| --- | --- |
| `--port <number>` | Port to use. Without it, any free one |
| `--no-open` | Print the address without opening the browser |
| `--export <file.html>` | Write the presentation to one HTML file and end |
| `--with-ink` | With `--export`, include what you wrote on the canvas and saved in `talk.ink.json` |
| `--help` | Show the help |
| `--version` | Show the version |

To export with another browser, set its path in the environment variable `ZOOMD_BROWSER`.

## Your files never leave your device

Everything happens on your computer, and only your computer can open the address. Only when your document uses images from the web are those images loaded from their sites.

## More

- [Keys and how to write Markdown](https://github.com/aztechaz357/zoomd#readme)
- [Extension for VS Code](https://marketplace.visualstudio.com/items?itemName=aztechaz357.zoomd)
- [Changelog](https://github.com/aztechaz357/zoomd/blob/main/command/CHANGELOG.md)
- [Report a problem](https://github.com/aztechaz357/zoomd/issues)
