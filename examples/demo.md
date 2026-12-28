---
title: Stextage demo
---

# Stextage

Turn Markdown into a journey across one big canvas.

<!-- note: These are speaker notes. Your audience does not see them.
Press → to move on, and the notes change with each scene. -->

## Every heading is a scene

- `#` is the title in the center
- `##` headings are placed around it
- `###` headings sit inside, even smaller

<!-- note: Press O to show the whole canvas and explain how headings become scenes. Press O again to come back. -->

### Zoom in to read

What looked tiny from afar becomes clear as you get closer.

<!-- note: Let the zoom finish before you start talking. -->

### Follow your own order

Press → to go on and ← to go back, in the order you wrote.

<!-- note: The ← and → buttons in the notes window work too. -->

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

<!-- note: Do not read the table aloud. Just say: "→ is the only key you need." -->

## Mermaid diagrams

```mermaid
flowchart LR
  A[Markdown] --> B[Read headings]
  B --> C[Lay out scenes]
  C --> D[Zoom through]
```

<!-- note: Press L for the laser pointer and point from left to right while talking. -->

## Speaker notes

Write what you want to say as a comment.

```md
## Sales report

Sales grew 20% from last year.

<!-- note: Start with why they grew. -->
```

It appears only in the window opened with P.

<!-- note: Press P to open or close this window.

Notes can have as many lines as you like:
- the order of your points
- numbers you must not forget
- timing (3 minutes up to here) -->

## Formulas

Formulas written in TeX, such as $e^{i\pi} + 1 = 0$, appear as they should.

<!-- box -->
$$
f(x) = \frac{1}{\sqrt{2\pi\sigma^2}} \exp\left(-\frac{(x-\mu)^2}{2\sigma^2}\right)
$$

## Long content becomes pages

A horizontal rule starts a new page in the same scene.

<!-- note: Each page can have its own note. This one is for page 1. -->

---

Even without one, content that does not fit on the screen is split for you.

> Present the documents you already have.

<!-- note: The note for page 2. Finish by asking for questions. -->
