# SAD SLIDES

## A CLI alternative to PowerPoint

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

A slide that is **just `# H1`** — optionally followed by **`## H2`** — gets rendered as block-letter ASCII art.

With an H2, a thin line is drawn beneath the title and the H2 text appears as a centered subtitle (like slide 1).

If the rendered title is too wide for the terminal, a narrower font is used; if neither fits, the slide falls back to a regular heading. Anything else next to the H1 falls back too.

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

Go make some **sad** slides :tada:
