import { Mark } from '@tiptap/core';
import { isNoteColor, markerStroke } from '@/features/work/components/editor/colors';

/**
 * A highlight and a colour of the words, each kept in the Markdown as the HTML that means it:
 * `<mark data-color="purple">…</mark>` and `<span data-text-color="blue">…</span>`. They wrap the other marks (their
 * priority), so bold or italic words inside them are still read back.
 */
// audit-disable-line fn-size — one editor mark's declaration
function colorMark({ name, tag, attribute, look, keys }: {
  name: 'highlight' | 'textColor';
  tag: 'mark' | 'span';
  attribute: 'data-color' | 'data-text-color';
  look?: (color: string) => string;
  keys?: string;
}) {
  const written = new RegExp(`^<${tag} ${attribute}="([a-z]+)">([\\s\\S]*?)</${tag}>`);
  return Mark.create({
    name,
    priority: 1100,
    addAttributes: () => ({
      color: {
        default: 'purple',
        parseHTML: (el: HTMLElement) => el.getAttribute(attribute),
        renderHTML: ({ color }: { color?: string }) => {
          const value = isNoteColor(color) ? color : 'purple';
          return { [attribute]: value, ...(look ? { style: look(value) } : {}) };
        },
      },
    }),
    parseHTML: () => [{ tag: `${tag}[${attribute}]` }],
    renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0],
    addKeyboardShortcuts() {
      const none: Record<string, () => boolean> = {};
      return keys ? { [keys]: () => this.editor.commands.toggleMark(this.name) } : none;
    },
    markdownTokenName: name,
    markdownTokenizer: {
      name,
      level: 'inline',
      start: `<${tag} ${attribute}=`,
      tokenize: (src, _tokens, lexer) => {
        const found = written.exec(src);
        return found ? { type: name, raw: found[0], color: found[1], tokens: lexer.inlineTokens(found[2]) } : undefined;
      },
    },
    parseMarkdown: (token, helpers) => helpers.applyMark(name, helpers.parseInline(token.tokens || []), { color: (token as { color?: string }).color }),
    renderMarkdown: (node, helpers) => `<${tag} ${attribute}="${node.attrs?.color ?? 'purple'}">${helpers.renderChildren(node)}</${tag}>`,
  });
}

export const Highlight = colorMark({
  name: 'highlight', tag: 'mark', attribute: 'data-color', keys: 'Mod-Shift-h',
  look: (color) => `background-image:${markerStroke(color)}`,
});
export const TextColor = colorMark({ name: 'textColor', tag: 'span', attribute: 'data-text-color' });
