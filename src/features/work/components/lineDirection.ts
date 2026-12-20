import { Extension } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { textDirection } from '@/lib/textDirection';

/**
 * Every line of a page reads in the direction of its own first letter, as in Notion, so Arabic and English can follow each
 * other. Unlike `dir="auto"`, a line with no letter yet (an empty one, where the placeholder shows) gets no direction of its
 * own and takes the page's: on an Arabic page it starts on the right. A list item, a to-do and a quote take their first line's
 * direction as a whole, so the bullet, the tick box and the quote's rule stand on the side the line starts from.
 */
const SIDED = new Set(['paragraph', 'heading', 'listItem', 'taskItem', 'blockquote', 'toggle', 'toggleSummary', 'callout', 'codeBlock']);

function decorate(doc: PMNode): DecorationSet {
  const marks: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!SIDED.has(node.type.name)) return true;
    // A list item, a quote, a toggle or a callout goes by its first line; a line by its own text.
    let first = node;
    while (!first.isTextblock && first.firstChild) first = first.firstChild;
    const text = first.textContent;
    const dir = textDirection(text);
    if (dir) marks.push(Decoration.node(pos, pos + node.nodeSize, { dir }));
    return true;
  });
  return DecorationSet.create(doc, marks);
}

const key = new PluginKey<DecorationSet>('lineDirection');

export const LineDirection = Extension.create({
  name: 'lineDirection',
  addProseMirrorPlugins() {
    return [new Plugin<DecorationSet>({
      key,
      state: {
        init: (_, state) => decorate(state.doc),
        apply: (tr, old) => (tr.docChanged ? decorate(tr.doc) : old),
      },
      props: { decorations: (state) => key.getState(state) },
    })];
  },
});
