import { Marked } from 'marked';
import { markedTerminal } from 'marked-terminal';
import { highlight } from 'cli-highlight';
// cfonts is CommonJS; under ESM only the default is reachable, so we destructure.
import cfonts from 'cfonts';
const { render: cfontsRender } = cfonts;
import wrapAnsi from 'wrap-ansi';
import stripAnsi from 'strip-ansi';
import chalk from 'chalk';

/**
 * The display surrounds rendered content with a 1-char margin on each side, so
 * the renderer aims for an effective content width of `cols - 2`. Centralized
 * here so the constant doesn't drift between functions.
 */
function innerWidth(cols: number): number {
  return Math.max(20, cols - 2);
}

/** Walk inline tokens and concatenate their text, dropping markdown syntax. */
function plainText(tokens: readonly unknown[]): string {
  let out = '';
  for (const t of tokens as Array<{ text?: string; tokens?: unknown[] }>) {
    if (Array.isArray(t.tokens)) out += plainText(t.tokens);
    else if (typeof t.text === 'string') out += t.text;
  }
  return out;
}

type HeadingTok = { type: string; depth?: number; text?: string; tokens?: unknown[] };

/** Extract plain text from a heading token, walking inline tokens if present. */
function headingText(tok: HeadingTok): string {
  return (Array.isArray(tok.tokens) ? plainText(tok.tokens) : tok.text ?? '').trim();
}

/**
 * If a slide is just `# H1` — or `# H1` followed by `## H2` — render the H1 as
 * block-letter ASCII art via `cfonts`. When a sub-header is present, a thin
 * line as wide as the rendered title is drawn beneath it, and the H2 text
 * appears as plain centered text below. Returns null on any other shape.
 */
function tryBigHeading(markdown: string, cols: number): string | null {
  const tokens = new Marked().lexer(markdown);
  const content = tokens.filter((t) => t.type !== 'space');
  if (content.length === 0 || content.length > 2) return null;

  const h1 = content[0] as HeadingTok;
  if (h1.type !== 'heading' || h1.depth !== 1) return null;

  let sub: string | null = null;
  if (content.length === 2) {
    const h2 = content[1] as HeadingTok;
    if (h2.type !== 'heading' || h2.depth !== 2) return null;
    sub = headingText(h2);
    if (!sub) return null;
  }

  const title = headingText(h1);
  if (!title) return null;

  const inner = innerWidth(cols);

  // Try chunky `block` first; fall back to the narrower `simple` if the title
  // is too long, then to a normal heading if neither fits. cfonts is handed a
  // huge canvas so it never wraps internally — we measure the result ourselves.
  for (const font of ['block', 'simple'] as const) {
    const result = cfontsRender(
      title,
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

    const titleLines = result.string.replace(/^\n+|\n+$/g, '').split('\n');
    const widest = Math.max(...titleLines.map((l) => stripAnsi(l).length));
    if (widest > inner) continue;

    const pad = (visibleLen: number) =>
      ' '.repeat(Math.max(0, Math.floor((inner - visibleLen) / 2)));

    const centeredTitle = titleLines.map((l) => pad(stripAnsi(l).length) + l).join('\n');
    if (sub === null) return centeredTitle;

    // Separator line spans the widest title row, aligned underneath it.
    const separator = pad(widest) + chalk.magenta('─'.repeat(widest));
    const subtitle = pad(sub.length) + sub;
    return centeredTitle + '\n' + separator + '\n' + subtitle;
  }
  return null;
}

/**
 * marked v15 represents tight list items as a block-level `text` token whose
 * `.tokens` array holds the parsed inline tree (strong/em/codespan/etc).
 * marked-terminal's default `text` renderer ignores that array and returns the
 * raw source, which is why `* **foo**` shows the asterisks. We override it to
 * recurse — the same pattern `paragraph` already uses upstream.
 */
// `this` is the marked renderer instance; typing it precisely would force us
// to import marked's `Token` type, so we accept `any` and guard at runtime.
function renderText(this: any, token: unknown): string {
  if (typeof token === 'object' && token !== null) {
    const t = token as { text?: string; tokens?: unknown[] };
    if (Array.isArray(t.tokens) && t.tokens.length > 0 && this?.parser?.parseInline) {
      return this.parser.parseInline(t.tokens);
    }
    return t.text ?? '';
  }
  return String(token ?? '');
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
 * `cols` is the terminal width; content is wrapped at `cols - 2` to leave room
 * for the 1-char margin the display draws on each side.
 */
export function renderSlide(markdown: string, cols: number): string {
  // Title-only or title+subtitle slides get block-letter treatment.
  const big = tryBigHeading(markdown, cols);
  if (big !== null) return big;

  const width = innerWidth(cols);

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
  md.use({ renderer: { code: renderCode, text: renderText } });

  const rendered = md.parse(markdown, { async: false }) as string;

  return wrapAnsi(rendered, width, { hard: true, trim: false });
}
