/**
 * The ways Notion (its export and its own Markdown), Obsidian and GitHub write what Haus's pages have — a toggle, a callout,
 * a highlight, a colour, a table — said the way the pages' editor reads them, when Markdown is pasted into a page or a note.
 * Code (fenced or inline) is left exactly as it is.
 */

/** Notion's colour names → Haus's (there is no yellow: orange stands in). */
const COLORS: Record<string, string> = {
  gray: 'gray', brown: 'brown', orange: 'orange', yellow: 'orange', green: 'green', blue: 'blue', purple: 'purple', pink: 'pink', red: 'red',
};

/** The icon of a GitHub / Obsidian callout, by its kind. */
const KIND_ICONS: Record<string, string> = { warning: '⚠️', caution: '⚠️', danger: '⚠️', important: '❗', tip: '💡', info: 'ℹ️', note: '📝' };
const DEFAULT_ICON = 'ph:lightbulb';
const EMOJI = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator})*)[ \t]*/u;

/** Takes out the common leading blank space of a block's inside (Notion indents what is under a toggle). */
function dedent(body: string): string {
  const lines = body.split('\n');
  const indents = lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length);
  const cut = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(cut)).join('\n').trim();
}

const toggle = (summary: string, body: string, level = 0): string => {
  const head = `<details${level ? ` data-level="${level}"` : ''}>\n<summary>${summary.trim()}</summary>`;
  return body ? `${head}\n\n${body}\n\n</details>` : `${head}\n</details>`;
};

const callout = (icon: string, body: string): string => `<aside data-icon="${icon}">\n\n${body}\n\n</aside>`;

/** An emoji opening the box's text is its icon (Notion's export writes it so). */
function withIcon(named: string | undefined, inside: string): string {
  const body = dedent(inside);
  const emoji = named ? null : EMOJI.exec(body);
  return callout(named || emoji?.[1] || DEFAULT_ICON, emoji ? body.slice(emoji[0].length).trim() : body);
}

/** The inside of the tag opened just before `from`, and where its closing tag ends (tags of the same name nest). */
function closing(src: string, tag: string, from: number): { inside: string; end: number } | null {
  const edges = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  edges.lastIndex = from;
  let depth = 1;
  for (let found = edges.exec(src); found; found = edges.exec(src)) {
    depth += found[1] ? -1 : 1;
    if (depth === 0) return { inside: src.slice(from, found.index), end: found.index + found[0].length };
  }
  return null;
}

const attribute = (attrs: string, name: string): string | undefined => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1];

/** `<details>`, `<aside>` and Notion's `<callout>`, however they are spaced, each inside read the same way. */
function htmlBlocks(src: string): string {
  const opening = /^[ \t]*<(details|aside|callout)\b([^>]*)>/m.exec(src);
  if (!opening) return src;
  const [whole, tag, attrs] = opening;
  const block = closing(src, tag, opening.index + whole.length);
  if (!block) return src;
  let written: string;
  if (tag === 'details') {
    const summary = /^\s*<summary\b[^>]*>([\s\S]*?)<\/summary>/.exec(block.inside);
    const body = summary ? block.inside.slice(summary[0].length) : block.inside;
    written = toggle(summary?.[1].replace(/\n/g, ' ') ?? '', htmlBlocks(dedent(body)), Number(attribute(attrs, 'data-level') ?? 0));
  } else {
    written = withIcon(attribute(attrs, 'data-icon') ?? attribute(attrs, 'icon'), htmlBlocks(dedent(block.inside)));
  }
  return `${src.slice(0, opening.index)}\n${written}\n${htmlBlocks(src.slice(block.end))}`;
}

/** `> [!note] Title` and the quoted lines under it: a callout, or a toggle when Obsidian folds it (`[!note]-`). */
function quoteCallouts(src: string): string {
  return src.replace(/^>[ \t]*\[!(\w+)\]([+-]?)[ \t]*(.*)((?:\n>.*)*)/gm, (_all, kind: string, fold: string, title: string, rest: string) => {
    const body = rest.replace(/^\n/, '').replace(/^>[ \t]?/gm, '').trim();
    if (fold) return toggle(title || kind, quoteCallouts(body));
    return callout(KIND_ICONS[kind.toLowerCase()] ?? DEFAULT_ICON, [title && `**${title}**`, quoteCallouts(body)].filter(Boolean).join('\n\n'));
  });
}

/** Notion's `## Title {toggle="true"}`, holding the indented lines under it. */
function headingToggles(src: string): string {
  return src.replace(/^(#{1,3}) (.*?)[ \t]*\{toggle="true"[^}]*\}[ \t]*((?:\n(?:[ \t]+.*|(?=\n)))*)/gm,
    (_all, marks: string, title: string, rest: string) => toggle(title, headingToggles(dedent(rest)), marks.length));
}

const painted = (color: string, words: string): string => {
  const marker = color.endsWith('_bg') || color.endsWith('_background');
  const name = COLORS[color.replace(/_(bg|background)$/, '')];
  if (!name) return words;
  return marker ? `<mark data-color="${name}">${words}</mark>` : `<span data-text-color="${name}">${words}</span>`;
};

/** Highlights and colours; bold and italic written as HTML. */
function words(src: string): string {
  return src
    .replace(/<(b|strong)>([\s\S]*?)<\/\1>/g, '**$2**')
    .replace(/<(i|em)>([\s\S]*?)<\/\1>/g, '*$2*')
    .replace(/==(?=\S)([^\n]*?\S)==/g, '<mark data-color="purple">$1</mark>')
    .replace(/<mark(?![^>]*data-color)[^>]*>([\s\S]*?)<\/mark>/g, '<mark data-color="purple">$1</mark>')
    .replace(/<span color="([a-z_]+)">([\s\S]*?)<\/span>/g, (_all, color: string, inside: string) => painted(color, inside))
    .replace(/<span underline="true">([\s\S]*?)<\/span>/g, '$1')
    // A whole line's colour, as Notion's own Markdown says it: `words {color="blue_bg"}`.
    .replace(/^([ \t]*(?:[-*+] (?:\[[ x]\] )?|\d+\. |#{1,6} |> )?)(.*?)[ \t]*\{color="([a-z_]+)"\}[ \t]*$/gm,
      (_all, lead: string, inside: string, color: string) => lead + painted(color, inside));
}

const cell = (html: string): string => html.replace(/<br\s*\/?>/g, ' ').replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|').trim();

/** Notion's `<table>` as a Markdown table (its first row is the heading row). */
function tables(src: string): string {
  return src.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/g, (all, inside: string) => {
    const rows = [...inside.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((row) => [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => cell(c[1])));
    const width = Math.max(0, ...rows.map((r) => r.length));
    if (!width) return all;
    const line = (r: string[]) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`;
    return `\n${[line(rows[0]), line(Array.from({ length: width }, () => '---')), ...rows.slice(1).map(line)].join('\n')}\n`;
  });
}

const fileName = (path: string): string => decodeURI(path).split('/').pop() ?? path;

/** What points at files that did not come along: a picture becomes its name (or a link, when it is on the web), a link to
 *  another file or a wiki link becomes its words. */
function references(src: string): string {
  return src
    .replace(/!\[([^\]]*)\]\((https?:[^)\s]+)[^)]*\)/g, (_all, alt: string, url: string) => `[${alt || fileName(url)}](${url})`)
    .replace(/!\[([^\]]*)\]\(([^)]*)\)/g, (_all, alt: string, path: string) => `(🖼 ${alt || fileName(path)})`)
    .replace(/(?<!!)\[([^\]]*)\]\((?!https?:|mailto:|haus-page:|#)[^)]*\.(?:md|csv)\)/g, '$1')
    .replace(/!?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/<(page|mention-[\w-]+)\b[^>]*>([\s\S]*?)<\/\1>/g, '$2')
    .replace(/<(?:empty-block|unknown|mention-[\w-]+)\b[^>]*\/>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

/** Does this pasted text carry Markdown's marks (or another tool's blocks)? Plain writing is left to paste as it is. */
export const looksLikeMarkdown = (text: string): boolean =>
  /^[ \t]*(#{1,6} |[-*+] |\d+\. |> |```|~~~|<(aside|details|callout|table)\b)|^\|.*\|[ \t]*\r?\n\|[ \t:|-]+\||\*\*[^*\n]+\*\*|==[^=\s][^=\n]*==|\[[^\]\n]+\]\([^)\s]+\)/m.test(text);

export function fromOtherDialects(markdown: string): string {
  const code: string[] = [];
  const keep = (all: string) => `\u0000${code.push(all) - 1}\u0000`;
  const text = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    // The settings block some tools put first is about the file, not part of the writing.
    .replace(/^---\n[\w-]+:[\s\S]*?\n---[ \t]*(\n|$)/, '');
  const held = text
    .replace(/^([ \t]*)(`{3,}|~{3,})[\s\S]*?^[ \t]*\2[ \t]*$/gm, keep)
    .replace(/`[^`\n]+`/g, keep);
  const read = [references, tables, words, headingToggles, quoteCallouts, htmlBlocks].reduce((done, step) => step(done), held);
  return read.replace(/\n{3,}/g, '\n\n').replace(/\u0000(\d+)\u0000/g, (_all, i: string) => code[Number(i)]).trim();
}
