---
title: zoomd demo
---

# zoomd

Turn Markdown into a journey across one big canvas.

<!-- note: These are speaker notes. Your audience does not see them.
Press → to move on, and the notes change with each scene. -->

## Every heading is a scene

- `#` is the title in the center
- `##` headings are placed around it
- `###` headings sit inside, even smaller

### Zoom in to read

What looked tiny from afar becomes clear as you get closer.

### Follow your own order

Press → to go on and ← to go back, in the order you wrote.

## Code and tables

```ts
const deck = parseDeck(markdown);
startPlayer(document.body, deck);
```

| Key | Action |
| --- | --- |
| → / Space | Next scene |
| ← | Previous scene |
| O / Esc | See everything |

## Mermaid diagrams

```mermaid
flowchart LR
  A[Markdown] --> B[Read headings]
  B --> C[Lay out scenes]
  C --> D[Zoom through]
```

<!-- note: Press L for the laser pointer and point from left to right while talking. -->

## Long content becomes pages

A horizontal rule starts a new page in the same scene.

---

Even without one, content that does not fit on the screen is split for you.

> Present the documents you already have.
