import { InputRule, Node, wrappingInputRule } from '@tiptap/core';
import { Plugin, TextSelection } from '@tiptap/pm/state';
import { tr } from '@/lib/i18n';
import { htmlBlockEnd } from '@/features/work/components/editor/htmlBlock';
import { flipToggle, toggleKeys } from '@/features/work/components/editor/toggleKeys';
import { foldToggle } from '@/features/work/components/editor/toggleMotion';
import { wasOpen } from '@/features/work/components/editor/toggleState';

const OPENING = /^<details(?: data-level="([1-3])")?>[ \t]*\n<summary>(.*)<\/summary>[ \t]*(?:\n|$)/;
const ARROW = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M5 2.9C5 2.1 5.9 1.6 6.6 2L13 7.1C13.6 7.6 13.6 8.4 13 8.9L6.6 14C5.9 14.4 5 13.9 5 13.1Z"/></svg>';

/** The line a toggle shows while closed. */
export const ToggleSummary = Node.create({
  name: 'toggleSummary',
  content: 'inline*',
  defining: true,
  selectable: false,
  parseHTML: () => [{ tag: 'div[data-toggle-summary]' }],
  renderHTML: () => ['div', { 'data-toggle-summary': '' }, 0],
});

/**
 * Notion's toggle: a line with an arrow that opens what is under it, and the same as a heading (`level` 1 to 3). Written
 * `<details><summary>line</summary>` … `</details>`. Made with "/", or with ">" and a space as Notion does (a quote is then
 * a double quotation mark and a space).
 */
export const Toggle = Node.create({
  name: 'toggle',
  group: 'block',
  content: 'toggleSummary block*',
  defining: true,
  priority: 200,
  addAttributes: () => ({ level: { default: 0 }, open: { default: false, rendered: false } }),
  parseHTML: () => [{ tag: 'div[data-toggle]', getAttrs: (el) => ({ level: Number((el as HTMLElement).dataset.toggle) || 0 }) }],
  renderHTML: ({ node }) => ['div', { 'data-toggle': node.attrs.level }, 0],
  addKeyboardShortcuts() { return toggleKeys(this.editor); },

  addInputRules() {
    const starting = new InputRule({
      find: /^\s*[<>]\s$/,
      handler: ({ state, range }) => {
        const $from = state.doc.resolve(range.from);
        if ($from.parent.type.name !== 'paragraph') return null;
        const line = state.schema.nodes.toggleSummary.create(null, $from.parent.content.cut(range.to - $from.start()));
        const pos = $from.before();
        state.tr.replaceWith(pos, $from.after(), this.type.create({ level: 0, open: true }, line));
        state.tr.setSelection(TextSelection.create(state.tr.doc, pos + 2));
        return undefined;
      },
    });
    return [starting, wrappingInputRule({ find: /^\s*["“”]\s$/, type: this.editor.schema.nodes.blockquote })];
  },

  // A cursor that lands inside a closed toggle (an arrow key, a deleted line) opens it: it is never typing unseen.
  addProseMirrorPlugins() {
    return [new Plugin({
      appendTransaction: (moves, _before, state) => {
        if (!moves.some((move) => move.selectionSet)) return null;
        const { $from } = state.selection;
        for (let depth = $from.depth; depth > 0; depth--) {
          const node = $from.node(depth);
          if (node.type.name !== 'toggle' || node.attrs.open || $from.index(depth) === 0) continue;
          return state.tr.setNodeMarkup($from.before(depth), undefined, { ...node.attrs, open: true }).setMeta('addToHistory', false);
        }
        return null;
      },
    })];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement('div');
      const arrow = document.createElement('button');
      const body = document.createElement('div');
      dom.className = 'toggle';
      arrow.type = 'button';
      arrow.contentEditable = 'false';
      arrow.className = 'toggle-arrow';
      arrow.setAttribute('aria-label', tr('Open or close'));
      arrow.innerHTML = ARROW;
      body.className = 'toggle-body';
      dom.append(arrow, body);
      const show = (level: number, open: boolean) => {
        dom.dataset.level = String(level);
        dom.dataset.open = String(open);
        arrow.setAttribute('aria-expanded', String(open));
      };
      show(node.attrs.level as number, node.attrs.open as boolean);
      arrow.addEventListener('mousedown', (e) => e.preventDefault());
      arrow.addEventListener('click', () => { const pos = getPos(); if (pos !== undefined) flipToggle(editor, pos); });
      return {
        dom,
        contentDOM: body,
        update: (next) => {
          if (next.type.name !== 'toggle') return false;
          const level = next.attrs.level as number;
          const open = next.attrs.open as boolean;
          if (open === (dom.dataset.open === 'true')) show(level, open);
          else foldToggle(dom, body, open, () => show(level, open));
          return true;
        },
        // What is changed for the look of it is not the page being written.
        ignoreMutation: (change) => change.type !== 'selection' && (change.target === dom || arrow.contains(change.target) || (change.type === 'attributes' && change.target === body)),
      };
    };
  },

  markdownTokenName: 'toggle',
  markdownTokenizer: {
    name: 'toggle',
    level: 'block',
    start: (src) => src.search(/^<details\b/m),
    tokenize: (src, _tokens, lexer) => {
      const head = OPENING.exec(src);
      const block = head && htmlBlockEnd(src, 'details', head[0].length);
      if (!head || !block) return undefined;
      return {
        type: 'toggle', raw: block.raw, level: Number(head[1] ?? 0),
        summary: lexer.inlineTokens(head[2]), tokens: block.body ? lexer.blockTokens(block.body) : [],
      };
    },
  },
  parseMarkdown: (token, helpers) => {
    const { level = 0, summary = [] } = token as { level?: number; summary?: Parameters<typeof helpers.parseInline>[0] };
    const line = helpers.createNode('toggleSummary', {}, helpers.parseInline(summary));
    const text = (line.content ?? []).map((part) => part.text ?? '').join('');
    const body = (helpers.parseBlockChildren ?? helpers.parseChildren)(token.tokens || []);
    return helpers.createNode('toggle', { level, open: wasOpen(level, text) }, [line, ...body]);
  },
  renderMarkdown: (node, helpers) => {
    const [line, ...body] = node.content ?? [];
    const level = (node.attrs?.level as number) || 0;
    const head = `<details${level ? ` data-level="${level}"` : ''}>\n<summary>${line?.content ? helpers.renderChildren(line.content) : ''}</summary>`;
    const inside = body.length ? helpers.renderChildren(body, '\n\n') : '';
    return inside ? `${head}\n\n${inside}\n\n</details>` : `${head}\n</details>`;
  },
});
