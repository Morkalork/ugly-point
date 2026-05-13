# ugly-point — CLI Markdown Presentation Tool

## What it does

Reads a `.md` file, splits it into slides on `---` separators, and renders each slide full-screen in the terminal. Navigate with arrow keys or space. Slide counter shown bottom-right. Code blocks get syntax highlighting.

**Usage:**
```bash
npm start my-presentation.md
```

---

## Markdown format

```markdown
# PRESENTATION TITLE

## Sub title

---

## Slide 2

Some text
* a list item
* another item

---

## Slide 3

\`\`\`tsx
console.log('hello');
\`\`\`
```

Slides are separated by `---` on its own line.

---

## Stack

- **Runtime:** Node.js 24 + TypeScript
- **Run without compile:** `tsx` (dev dependency)

### Dependencies

| Package | Purpose |
|---|---|
| `marked` | Markdown AST parser |
| `marked-terminal` | Renders markdown as ANSI terminal output |
| `cli-highlight` | Syntax highlighting for code blocks |
| `chalk` | Colors for slide counter |
| `wrap-ansi` | Word-wrap while preserving ANSI escape codes |
| `strip-ansi` | Measure visible string length for alignment |

---

## File structure

```
ugly-point/
├── .planning/
│   └── PLAN.md          ← this file
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts         CLI entry point, keyboard loop
    ├── parser.ts        Split markdown on --- into string[]
    ├── renderer.ts      Convert one slide's markdown → ANSI string
    └── display.ts       Clear screen, center content, draw counter
```

---

## Module responsibilities

### `parser.ts`
- `parseFile(path: string): string[]`
- Read file, split on `/\n---+\n/g`, trim, filter empty
- Each element is one slide's raw markdown

### `renderer.ts`
- `renderSlide(markdown: string, cols: number): string`
- Use `marked` + `marked-terminal` for headings, lists, bold, etc.
- Override code block handler → run `cli-highlight` for syntax colors
- Wrap text at `cols - 6` for side margins

### `display.ts`
- `clearScreen(): void` — writes `\x1b[2J\x1b[H`
- `showSlide(rendered: string, current: number, total: number): void`
  1. Count lines in rendered output
  2. Top padding = `Math.floor((rows - lineCount) / 2)`
  3. Print padding + content
  4. Print slide counter `2 / 5` right-aligned in dim gray

### `index.ts`
- Read `process.argv[2]` as file path; show usage error if missing
- Parse all slides, pre-render into array
- Set stdin to raw mode, listen for keypresses:
  - `→` or `space` → next slide (clamped at last)
  - `←` → previous slide (clamped at first)
  - `q` or `ctrl-c` → restore terminal state + exit cleanly
- On `SIGWINCH` (terminal resize) → re-render current slide at new size

---

## Key patterns

**Raw keyboard input**
```typescript
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.on('data', (buf: Buffer) => {
  const isRight = buf[0] === 0x1b && buf[1] === 0x5b && buf[2] === 0x43;
  const isLeft  = buf[0] === 0x1b && buf[1] === 0x5b && buf[2] === 0x44;
  if (isRight || buf[0] === 0x20) goTo(idx + 1);
  else if (isLeft)                goTo(idx - 1);
  else if (buf[0] === 0x71 || buf[0] === 0x03) quit();
});
```

**Vertical centering**
```typescript
const rows = process.stdout.rows ?? 24;
const topPad = Math.max(0, Math.floor((rows - lineCount) / 2));
process.stdout.write('\n'.repeat(topPad) + rendered);
```

**Slide counter (bottom-right)**
```typescript
const label = chalk.dim(`${current + 1} / ${total}`);
const cols = process.stdout.columns ?? 80;
process.stdout.write('\n' + ' '.repeat(cols - stripAnsi(label).length - 2) + label + '\n');
```

---

## Verification checklist

- [ ] `npm install` completes without errors
- [ ] `npm start test.md` renders first slide full-screen (no shell prompt visible)
- [ ] `→` / `space` advances slides; `←` goes back; `q` exits cleanly
- [ ] Slide counter increments correctly and is right-aligned
- [ ] Code block in a slide shows syntax-highlighted colors
- [ ] Resizing the terminal window re-renders current slide at new dimensions
- [ ] Pressing `→` on last slide does nothing (no crash, no wrap-around)
- [ ] Running with no file argument prints a usage message and exits
