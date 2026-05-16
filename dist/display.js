import chalk from 'chalk';
import stripAnsi from 'strip-ansi';
/** Clear the screen and move the cursor to the top-left. */
export function clearScreen() {
    process.stdout.write('\x1b[2J\x1b[H');
}
/**
 * Wrap a rendered slide line in inverse video, so it stands out as "selected".
 * Re-applies inverse after every embedded `\x1b[0m` reset so styled segments
 * (code highlights, table cells) don't punch a hole in the inversion.
 */
function highlightLine(line) {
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
export function showSlide(rendered, current, total, highlightRow = null) {
    const rows = process.stdout.rows || 24; // `|| ` also guards against 0
    const cols = process.stdout.columns || 80;
    const content = rendered.replace(/\n+$/, '');
    const lines = content.split('\n');
    const lineCount = lines.length;
    if (highlightRow !== null && highlightRow >= 0 && highlightRow < lineCount) {
        lines[highlightRow] = highlightLine(lines[highlightRow]);
    }
    // Indent every line by one space — the left half of the 1-char margin.
    // Done after the highlight wrap so col 0 stays blank even on highlighted rows.
    const body = lines.map((l) => ' ' + l).join('\n');
    // Layout reserves: 1 top margin row + content + counter row + 1 bottom margin row.
    const inner = Math.max(0, rows - 3);
    const slack = Math.max(0, inner - lineCount);
    const topPad = Math.floor(slack / 2);
    const bottomPad = slack - topPad;
    const label = chalk.dim(`${current + 1} / ${total}`);
    const labelLen = stripAnsi(label).length;
    // Counter ends at col cols-2, so col cols-1 stays blank (the right margin).
    const labelPad = Math.max(0, cols - 1 - labelLen);
    const frame = '\x1b[2J\x1b[H' +
        '\n' + // top margin row
        '\n'.repeat(topPad) +
        body +
        '\n' + // step off the last body line
        '\n'.repeat(bottomPad) +
        ' '.repeat(labelPad) +
        label;
    // Cursor is left on the counter row; the unwritten row below it is the
    // bottom margin (already blank from \x1b[2J).
    process.stdout.write(frame);
}
