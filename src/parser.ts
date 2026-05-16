import { readFileSync } from 'node:fs';

/**
 * Read a markdown file and split it into slides on `---` separators.
 * Each returned element is one slide's raw markdown, trimmed.
 * Empty slides (e.g. from leading/trailing separators) are dropped.
 */
export function parseFile(path: string): string[] {
  const raw = readFileSync(path, 'utf8');
  return raw
    .split(/\n---+\n/g)
    .map((slide) => slide.trim())
    .filter((slide) => slide.length > 0);
}
