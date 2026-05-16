#!/usr/bin/env node
import { parseFile } from './parser.js';
import { renderSlide } from './renderer.js';
import { showSlide, clearScreen } from './display.js';
const path = process.argv[2];
if (!path) {
    console.error('Usage: npm start <presentation.md>');
    process.exit(1);
}
let slides;
try {
    slides = parseFile(path);
}
catch {
    console.error(`Could not read file: ${path}`);
    process.exit(1);
}
if (slides.length === 0) {
    console.error(`No slides found in ${path} (expected markdown separated by '---').`);
    process.exit(1);
}
let idx = 0;
let highlight = null; // currently highlighted row within the slide, or null
function currentSlide() {
    const cols = process.stdout.columns || 80; // `|| ` also guards against 0
    const rendered = renderSlide(slides[idx], cols);
    const lineCount = rendered.replace(/\n+$/, '').split('\n').length;
    return { rendered, lineCount };
}
function render() {
    const { rendered, lineCount } = currentSlide();
    // Re-clamp the highlight in case the slide (or resize) made it out of range.
    const hl = highlight === null ? null : Math.max(0, Math.min(lineCount - 1, highlight));
    showSlide(rendered, idx, slides.length, hl);
}
function goTo(next) {
    const clamped = Math.max(0, Math.min(slides.length - 1, next));
    if (clamped !== idx) {
        idx = clamped;
        highlight = null; // reset row highlight when changing slides
        render();
    }
}
function moveHighlight(delta) {
    const { lineCount } = currentSlide();
    if (lineCount <= 0)
        return;
    if (highlight === null) {
        // First press: Down starts at the top, Up starts at the bottom (menu convention).
        highlight = delta > 0 ? 0 : lineCount - 1;
    }
    else {
        highlight = Math.max(0, Math.min(lineCount - 1, highlight + delta));
    }
    render();
}
function clearHighlight() {
    if (highlight === null)
        return;
    highlight = null;
    render();
}
function quit() {
    if (process.stdin.isTTY)
        process.stdin.setRawMode(false);
    process.stdin.pause();
    process.stdout.write('\x1b[?25h'); // restore cursor
    clearScreen();
    process.exit(0);
}
// Take over the terminal: raw key input, hidden cursor.
if (process.stdin.isTTY)
    process.stdin.setRawMode(true);
process.stdin.resume();
process.stdout.write('\x1b[?25l'); // hide cursor
process.stdin.on('data', (buf) => {
    const isRight = buf[0] === 0x1b && buf[1] === 0x5b && buf[2] === 0x43;
    const isLeft = buf[0] === 0x1b && buf[1] === 0x5b && buf[2] === 0x44;
    const isUp = buf[0] === 0x1b && buf[1] === 0x5b && buf[2] === 0x41;
    const isDown = buf[0] === 0x1b && buf[1] === 0x5b && buf[2] === 0x42;
    // `§` (U+00A7) arrives as UTF-8 bytes 0xC2 0xA7 in raw mode.
    const isSection = buf[0] === 0xc2 && buf[1] === 0xa7;
    if (isRight || buf[0] === 0x20)
        goTo(idx + 1); // → or space
    else if (isLeft)
        goTo(idx - 1); // ←
    else if (isUp)
        moveHighlight(-1); // ↑
    else if (isDown)
        moveHighlight(+1); // ↓
    else if (isSection)
        clearHighlight(); // §
    else if (buf[0] === 0x71 || buf[0] === 0x03)
        quit(); // q or ctrl-c
});
// Re-render the current slide when the terminal is resized.
process.stdout.on('resize', render);
render();
