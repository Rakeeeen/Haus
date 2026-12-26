import { stillMotion } from '@/lib/performanceMode';
import type { Editor } from '@tiptap/core';
import { moveBlocks } from '@/features/work/components/editor/blockPick';

/** Where each of the page's blocks is drawn. */
export function blockElements(editor: Editor): HTMLElement[] {
  const found: HTMLElement[] = [];
  editor.state.doc.forEach((_node, pos) => found.push(editor.view.nodeDOM(pos) as HTMLElement));
  return found;
}

/** Moves the blocks, and lets every block slide from where it was to where it now is, instead of jumping. */
export function glideBlocks(editor: Editor, indexes: readonly number[], gap: number): void {
  const before = blockElements(editor).map((el) => el.getBoundingClientRect().top);
  const order = moveBlocks(editor, indexes, gap);
  if (!order || stillMotion()) return;
  blockElements(editor).forEach((el, i) => {
    const from = before[order[i]] - el.getBoundingClientRect().top;
    if (from) el.animate?.([{ transform: `translateY(${from}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  });
}
