import { TextSelection } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

/**
 * Where words are on screen, asked of the browser as a range of text. Not from the editor's `coordsAtPos`: at the end of a
 * right-to-left line WebKit (the Mac app, the iPhone) answers with an empty box at the window's corner, and whatever was
 * placed by it went far from the words.
 */
export function textRects(view: EditorView, from: number, to: number): DOMRect[] {
  const range = document.createRange();
  const start = view.domAtPos(from);
  const end = view.domAtPos(to);
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  return Array.from(range.getClientRects()).filter((rect) => rect.width > 0 && rect.height > 0);
}

/** The one box around them all; null for none. */
export function boxAround(rects: ReadonlyArray<Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>>): DOMRect | null {
  if (!rects.length) return null;
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  return new DOMRect(left, top, Math.max(...rects.map((r) => r.right)) - left, Math.max(...rects.map((r) => r.bottom)) - top);
}

/** The picked words as something a menu can stand by. Null for other picks (a block, table cells): the editor's own way. */
export function pickedWords(view: EditorView) {
  const { selection } = view.state;
  if (!(selection instanceof TextSelection)) return null;
  const box = boxAround(textRects(view, selection.from, selection.to));
  return box && { getBoundingClientRect: () => box, getClientRects: () => [box] };
}
