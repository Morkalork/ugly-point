import { Marked } from 'marked';
import { markedTerminal } from 'marked-terminal';
import { highlight } from 'cli-highlight';
// cfonts is CommonJS; under ESM only the default is reachable, so we destructure.
import cfonts from 'cfonts';
const { render: cfontsRender } = cfonts;
import wrapAnsi from 'wrap-ansi';
import stripAnsi from 'strip-ansi';

/** Walk inline tokens and concatenate their text, dropping markdown syntax. */
function plainText(tokens: readonly unknown[]): string {
  let out = '';
  for (const t of tokens as Array<{ text?: string; tokens?: unknown[] }>) {
    if (Array.isArray(t.tokens)) out += plainText(t.tokens);
    else if (typeof t.text === 'string') out += t.text;
  }
  return out;
}

/**
 * If a slide consists solely of a single H1, render the heading as block-letter
 * ASCII art via `cfonts` and return it horizontally centered. Returns null when
 * the slide has any other content or the title is too wide to fit.
 */
function tryBigHeading(markdown: string, cols: number): string | null {
  const tokens = new Marked().lexer(markdown);
  const content = tokens.filter((t) => t.type !== 'space');
  if (content.length !== 1) return null;
  const tok = content[0] as { type: string; depth?: number; text?: string; tokens?: unknown[] };
  if (tok.type !== 'heading' || tok.depth !== 1) return null;

  const text = (Array.isArray(tok.tokens) ? plainText(tok.tokens) : tok.text ?? '').trim();
  if (!text) return null;

  // Try chunky `block` first; fall back to the narrower `simple` if the title
  // is too long, then to a normal heading if neither fits. cfonts is handed a
  // huge canvas so it never wraps internally — we measure the result ourselves.
  for (const font of ['block', 'simple'] as const) {
    const result = cfontsRender(
      text,
      {
        font,
        colors: ['magenta'],
        background: 'transparent',
        space: false,
        align: 'left',
        env: 'node',
        letterSpacing: 1,
        lineHeight: 1,
      },
      false,
      0,
      { width: 10_000, height: 1000 },
    );
    if (!result) continue;

    const lines = result.string.replace(/^\n+|\n+$/g, '').split('\n');
    const widest = Math.max(...lines.map((l) => stripAnsi(l).length));
    if (widest > cols) continue;

    return lines
      .map((l) => ' '.repeat(Math.max(0, Math.floor((cols - stripAnsi(l).length) / 2))) + l)
      .join('\n');
  }
  return null;
}

/**
 * Render a fenced code block with syntax highlighting via `cli-highlight`,
 * indented two spaces so it reads as a block. Used to override
 * marked-terminal's default code handling.
 */
function renderCode(token: { text?: string; lang?: string } | string, maybeLang?: string): string {
  let code: string;
  let lang: string | undefined;

  if (typeof token === 'object' && token !== null) {
    code = token.text ?? '';
    lang = token.lang || undefined;
  } else {
    code = String(token ?? '');
    lang = maybeLang || undefined;
  }

  // Info strings can carry extras (e.g. "tsx {1,3}"); keep only the language.
  if (lang) lang = lang.split(/\s+/)[0];

  let highlighted: string;
  try {
    highlighted = highlight(code, { language: lang, ignoreIllegals: true });
  } catch {
    highlighted = code;
  }

  const indented = highlighted
    .split('\n')
    .map((line) => '  ' + line)
    .join('\n');

  return '\n' + indented + '\n\n';
}

/**
 * Convert one slide's raw markdown into a centered-ready ANSI string.
 * `cols` is the terminal width; text is wrapped at `cols - 6` for side margins.
 */
export function renderSlide(markdown: string, cols: number): string {
  // Title-only slides (a lone `# H1`) get block-letter treatment.
  const big = tryBigHeading(markdown, cols);
  if (big !== null) return big;

  const width = Math.max(20, cols - 6);

  // A fresh Marked instance each call so extensions never stack up
  // across re-renders (e.g. on terminal resize).
  const md = new Marked();
  md.use(
    markedTerminal({
      width,
      reflowText: true,
      showSectionPrefix: false, // headings are styled, not prefixed with '#'
    }) as Parameters<Marked['use']>[0],
  );
  md.use({ renderer: { code: renderCode } });

  const rendered = md.parse(markdown, { async: false }) as string;

  return wrapAnsi(rendered, width, { hard: true, trim: false });
}
