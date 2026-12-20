import { Extension, type Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { reorder } from '@/domain/work/blockDrag';

/** Blocks picked whole (a finder's way), and what is done to them together. Blocks are counted from the page's first. */

const pickKey = new PluginKey<DecorationSet>('blockPick');

const starts = (doc: PMNode): number[] => {
  const found: number[] = [];
  doc.forEach((_node, offset) => found.push(offset));
  return found;
};

const marks = (doc: PMNode, positions: number[]) =>
  DecorationSet.create(doc, positions.map((pos) => Decoration.node(pos, pos + doc.nodeAt(pos)!.nodeSize, { class: 'block-picked' })));

export const BlockPick = Extension.create({
  name: 'blockPick',
  addProseMirrorPlugins: () => [new Plugin<DecorationSet>({
    key: pickKey,
    state: {
      init: () => DecorationSet.empty,
      apply: (tr, set) => {
        const positions = tr.getMeta(pickKey) as number[] | undefined;
        if (positions) return marks(tr.doc, positions);
        // Putting the cursor somewhere lets the pick go; other changes (the editor's own tidying) are followed.
        if (tr.selectionSet) return DecorationSet.empty;
        return tr.docChanged ? set.map(tr.mapping, tr.doc) : set;
      },
    },
    props: { decorations: (state) => pickKey.getState(state) },
  })],
});

export function pickedBlocks(state: EditorState): number[] {
  const found = new Set((pickKey.getState(state)?.find() ?? []).map((d) => d.from));
  return starts(state.doc).flatMap((pos, i) => (found.has(pos) ? [i] : []));
}

export function pickBlocks(editor: Editor, indexes: readonly number[]): void {
  const at = starts(editor.state.doc);
  editor.view.dispatch(editor.state.tr.setMeta(pickKey, indexes.map((i) => at[i])).setMeta('addToHistory', false));
}

/**
 * Moves the blocks together to the gap `gap`, and keeps them picked. Returns where each block now comes from (new place →
 * old), or null when nothing would move.
 */
export function moveBlocks(editor: Editor, indexes: readonly number[], gap: number): number[] | null {
  const { doc } = editor.state;
  const blocks = doc.content.content;
  const picked = new Set(indexes);
  const order = reorder([...blocks.keys()], picked, gap);
  const first = order.findIndex((from, i) => from !== i);
  if (first === -1) return null;
  let last = order.length - 1;
  while (order[last] === last) last -= 1;
  const at = starts(doc);
  // Only the stretch that changes is rewritten, so the rest of the page isn't drawn again.
  const tr = editor.state.tr.replaceWith(at[first], at[last] + blocks[last].nodeSize, order.slice(first, last + 1).map((i) => blocks[i]));
  const now = starts(tr.doc);
  editor.view.dispatch(tr.setMeta(pickKey, order.flatMap((from, i) => (picked.has(from) ? [now[i]] : []))));
  return order;
}

export function deleteBlocks(editor: Editor, indexes: readonly number[]): void {
  const { doc, tr } = editor.state;
  const at = starts(doc);
  [...indexes].sort((a, b) => b - a).forEach((i) => tr.delete(at[i], at[i] + doc.child(i).nodeSize));
  editor.view.dispatch(tr);
}
