import type { Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';
import { rememberOpen } from '@/features/work/components/editor/toggleState';

/** The keys inside a toggle, as Notion has them. Each returns false when the key is not its to take. */

/** Opens or closes the toggle at `pos`, taking the cursor out to its line if it was inside what closes. */
export function flipToggle(editor: Editor, pos: number): boolean {
  const { state, view } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node || node.type.name !== 'toggle') return false;
  const open = !node.attrs.open;
  const tr = state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, open }).setMeta('addToHistory', false);
  const lineEnd = pos + node.firstChild!.nodeSize;
  const { from } = state.selection;
  if (!open && from > lineEnd && from < pos + node.nodeSize) tr.setSelection(TextSelection.create(tr.doc, lineEnd));
  rememberOpen(node.attrs.level as number, node.firstChild!.textContent, open);
  view.dispatch(tr);
  return true;
}

/** The toggle whose line the cursor is on, if it is on one. */
function onLine(editor: Editor): { pos: number; node: PMNode; offset: number } | null {
  const { $from, empty } = editor.state.selection;
  if (!empty || $from.parent.type.name !== 'toggleSummary') return null;
  return { pos: $from.before($from.depth - 1), node: $from.node($from.depth - 1), offset: $from.parentOffset };
}

/** Enter on a toggle's line: into it when it is open, a new one under it when closed; an empty one becomes plain text. */
function enterOnLine(editor: Editor): boolean {
  const at = onLine(editor);
  if (!at) return false;
  const { schema, tr } = editor.state;
  const line = at.node.firstChild!;
  const after = at.pos + at.node.nodeSize;
  if (!line.content.size && at.node.childCount === 1) {
    tr.replaceWith(at.pos, after, schema.nodes.paragraph.create());
    tr.setSelection(TextSelection.create(tr.doc, at.pos + 1));
  } else {
    // What stands after the cursor goes down with it.
    const tail = line.content.cut(at.offset);
    const start = at.pos + 2;
    tr.delete(start + at.offset, start + line.content.size);
    const rest = tr.doc.nodeAt(at.pos)!;
    const inside = at.node.attrs.open as boolean;
    const target = inside ? at.pos + 1 + rest.firstChild!.nodeSize : at.pos + rest.nodeSize;
    const next = inside
      ? schema.nodes.paragraph.create(null, tail)
      : schema.nodes.toggle.create({ level: at.node.attrs.level, open: false }, schema.nodes.toggleSummary.create(null, tail));
    tr.insert(target, next);
    tr.setSelection(TextSelection.create(tr.doc, target + (inside ? 1 : 2)));
  }
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/** Enter on an empty last line inside a toggle steps out under it. */
function enterToLeave(editor: Editor): boolean {
  const { $from, empty } = editor.state.selection;
  const depth = $from.depth - 1;
  if (!empty || depth < 0 || $from.parent.type.name !== 'paragraph' || $from.parent.content.size) return false;
  const toggle = $from.node(depth);
  if (toggle.type.name !== 'toggle' || $from.index(depth) !== toggle.childCount - 1) return false;
  const after = $from.after(depth);
  const { tr, schema } = editor.state;
  tr.insert(after, schema.nodes.paragraph.create()).delete($from.before(), $from.after());
  const at = tr.mapping.map(after, -1);
  tr.setSelection(TextSelection.create(tr.doc, at + 1));
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/** Backspace at the start of a toggle's line undoes the toggle: its line and what is inside stay, as ordinary blocks. */
function unwrap(editor: Editor): boolean {
  const at = onLine(editor);
  if (!at || at.offset > 0) return false;
  const { schema, tr } = editor.state;
  const level = at.node.attrs.level as number;
  const line = at.node.firstChild!.content;
  const head = level ? schema.nodes.heading.create({ level }, line) : schema.nodes.paragraph.create(null, line);
  const body: PMNode[] = [];
  at.node.forEach((child, _offset, i) => { if (i > 0) body.push(child); });
  tr.replaceWith(at.pos, at.pos + at.node.nodeSize, [head, ...body]);
  tr.setSelection(TextSelection.create(tr.doc, at.pos + 1));
  editor.view.dispatch(tr);
  return true;
}

export const toggleKeys = (editor: Editor) => ({
  Enter: () => enterOnLine(editor) || enterToLeave(editor),
  Backspace: () => unwrap(editor),
  'Mod-Enter': () => {
    const at = onLine(editor);
    return !!at && flipToggle(editor, at.pos);
  },
});

/** The line the cursor is on becomes a toggle (`level` 0), or a heading that opens and closes (1 to 3). */
export function makeToggle(editor: Editor, level: number): boolean {
  const { $from } = editor.state.selection;
  if (!$from.parent.isTextblock || $from.parent.type.name === 'toggleSummary') return false;
  const { schema, tr } = editor.state;
  const pos = $from.before();
  const line = schema.nodes.toggleSummary.create(null, $from.parent.content);
  const toggle = schema.nodes.toggle.create({ level, open: true }, line);
  if (!$from.node($from.depth - 1).canReplaceWith($from.index($from.depth - 1), $from.index($from.depth - 1) + 1, schema.nodes.toggle)) return false;
  tr.replaceWith(pos, $from.after(), toggle);
  tr.setSelection(TextSelection.create(tr.doc, pos + 2 + line.content.size));
  editor.view.dispatch(tr);
  return true;
}
