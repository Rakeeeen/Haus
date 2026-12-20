/**
 * The blocks Markdown has no mark of its own for (a toggle, a callout) are written as the HTML elements that mean them, with
 * the Markdown inside left as Markdown, so any reader still shows their text. This finds where such a block ends.
 */
export function htmlBlockEnd(src: string, tag: 'details' | 'aside', from: number): { body: string; raw: string } | null {
  const edges = new RegExp(`^(<${tag}\\b|</${tag}>)`, 'gm');
  edges.lastIndex = from;
  let depth = 1;
  for (let found = edges.exec(src); found; found = edges.exec(src)) {
    depth += found[1].startsWith('</') ? -1 : 1;
    if (depth > 0) continue;
    const end = found.index + found[1].length;
    const after = /^[ \t]*\n?/.exec(src.slice(end))![0];
    return { body: src.slice(from, found.index).trim(), raw: src.slice(0, end + after.length) };
  }
  return null;
}
