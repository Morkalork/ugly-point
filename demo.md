# UGLY POINT

---

A CLI alternative to **PowerPoint** — slides that live in your terminal.

Press `→` to begin.

---

## Features at a glance

* Plain markdown in, ANSI slides out
* Syntax-highlighted code blocks
* Tables, lists, blockquotes
* Emoji shortcodes :tada:
* Re-renders when you resize the terminal

---

## Headings

# Heading 1

## Heading 2

### Heading 3

#### Heading 4

---

## Big titles

A slide containing **only a single `# H1`** is rendered as block-letter ASCII art — like the very first slide.

If `block` is too wide for the terminal, it shrinks to a narrower font; if even that won't fit, it falls back to the regular bold heading.

Any other content next to the H1 also falls back. Try a solo `# Hello` to see it.

---

## Text formatting

**bold**, *italic*, and ***both at once***.

Use `inline code` for short snippets, or ~~strike out~~ what didn't work.

Links: [anthropic.com](https://anthropic.com).

---

## Bullet lists

* Top-level item
* Another item
  * Nested item
  * Another nested item
    * Deeper still
* Back to the top

---

## Numbered lists

1. Parse the markdown file into slides.
2. Render each slide to ANSI.
3. Draw it centered, with a counter in the corner.
4. Wait for the next keypress.

---

## Blockquotes

> "Any sufficiently advanced terminal output is indistinguishable from a slide deck."
>
> — probably someone

---

## Code: TypeScript

```typescript
import { renderSlide } from './renderer.js';

function present(slides: string[], cols: number): void {
  for (const slide of slides) {
    console.log(renderSlide(slide, cols));
  }
}
```

---

## Code: Python

```python
def fizzbuzz(n: int) -> str:
    if n % 15 == 0: return "fizzbuzz"
    if n % 3 == 0:  return "fizz"
    if n % 5 == 0:  return "buzz"
    return str(n)

print([fizzbuzz(i) for i in range(1, 16)])
```

---

## Code: Bash

```bash
# Build and run a deck
npm install
npm start demo.md
```

---

## Tables

| Key         | Action          |
| ----------- | --------------- |
| `→` / space | Next slide      |
| `←`         | Previous slide  |
| `q`         | Quit            |

---

## A note on `---`

Three or more dashes on their own line **separate slides** — so they can't double as a horizontal rule inside a slide.

If you need a visual divider mid-slide, use a blank line or a row of `•••` characters.

---

## Navigation cheatsheet

* `→` or `space` — next slide
* `←` — previous slide
* `↑` / `↓` — highlight a row in the current slide
* `§` — turn the highlight off
* `q` or `ctrl-c` — quit (cursor is restored)

Resize the window any time — the current slide re-renders to fit.

---

## That's all

Go make some **ugly** points :tada:
