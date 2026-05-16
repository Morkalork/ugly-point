import chalk from 'chalk';
import stripAnsi from 'strip-ansi';

/** Clear the screen and move the cursor to the top-left. */
export function clearScreen(): void {
  process.stdout.write('\x1b[2J\x1b[H');
}

/**
 * Wrap a rendered slide line in inverse video, so it stands out as "selected".
 * Re-applies inverse after every embedded `\x1b[0m` reset so styled segments
 * (code highlights, table cells) don't punch a hole in the inversion.
 */
function highlightLine(line: string): string {
  if (stripAnsi(line).trim() === '') {
    // Blank rows have nothing to invert; show a short bar so the cursor is locatable.
    return '\x1b[7m    \x1b[27m';
  }
  const patched = line.replace(/\x1b\[0m/g, '\x1b[0m\x1b[7m');
  return '\x1b[7m' + patched + '\x1b[27m';
}

/**
 * Draw one rendered slide vertically centered, with a dim slide counter
 * pinned to the bottom-right corner. If `highlightRow` is non-null, the row
 * at that 0-based index within the rendered content is shown inverted.
 */
export function showSlide(
  rendered: string,
  current: number,
  total: number,
  highlightRow: number | null = null,
): void {
  const rows = process.stdout.rows || 24; // `|| ` also guards against 0
  const cols = process.stdout.columns || 80;

  const content = rendered.replace(/\n+$/, '');
  const lines = content.split('\n');
  const lineCount = lines.length;
  if (highlightRow !== null && highlightRow >= 0 && highlightRow < lineCount) {
    lines[highlightRow] = highlightLine(lines[highlightRow]);
  }
  const body = lines.join('\n');

  // Reserve the final row for the slide counter.
  const topPad = Math.max(0, Math.floor((rows - lineCount - 1) / 2));
  const bottomPad = Math.max(0, rows - topPad - lineCount - 1);

  const label = chalk.dim(`${current + 1} / ${total}`);
  const labelPad = Math.max(0, cols - stripAnsi(label).length - 2);

  const frame =
    '\x1b[2J\x1b[H' +
    '\n'.repeat(topPad) +
    body +
    '\n'.repeat(bottomPad) +
    ' '.repeat(labelPad) +
    label;

  process.stdout.write(frame);
}
