import { useEffect, type RefObject } from 'react';
import type { Editor } from '@tiptap/core';
import { followPointer, type Overlay } from '@/features/work/components/blocks/blockSession';
import { glideBlocks } from '@/features/work/components/blocks/blockGlide';
import { deleteBlocks, pickBlocks, pickedBlocks } from '@/features/work/components/editor/blockPick';

/** Things a press belongs to: it is never the start of a rectangle there. */
const BUSY = 'button, a, input, textarea, select, label, h1, [role="listbox"], [data-no-marquee]';

/** The page's empty space: around the column, between blocks, under the last one. */
const isEmptySpace = (at: Element, words: Element): boolean =>
  at === document.body || at === document.documentElement || (!!at.closest('.page-frame') && !at.closest(BUSY) && (at === words || !words.contains(at)));

/**
 * A page's blocks handled as a finder's files: press on empty space and drag a rectangle over blocks to pick them (Shift or
 * ⌘ adds), drag the picked ones — or one by its grip — up or down, delete them, or move them with ⌘⇧↑ ↓. A mouse or a
 * trackpad only: a finger on a screen scrolls.
 */
export function useBlockGestures(editor: Editor, overlay: RefObject<Overlay | null>): void {
  useEffect(() => {
    const press = (e: PointerEvent) => {
      const at = e.target;
      if (e.button !== 0 || e.pointerType === 'touch' || !editor.isEditable || !overlay.current || !(at instanceof Element)) return;
      if (document.querySelector('[role="menu"], [role="dialog"]')) return;
      const grip = at.closest<HTMLElement>('.block-handle');
      const words = editor.view.dom;
      const now = pickedBlocks(editor.state);

      if (grip) {
        const index = Number(grip.dataset.index);
        const carried = now.includes(index) ? now : [index];
        followPointer(editor, overlay.current, e, { mode: 'drag', picked: carried }, (moved) => { if (moved) grip.dataset.dragged = ''; });
      } else if (words.contains(at) && at.closest('.block-picked')) {
        e.preventDefault();
        followPointer(editor, overlay.current, e, { mode: 'drag', picked: now }, (moved) => {
          // A click on a picked block is a click in its words again.
          if (moved) return;
          pickBlocks(editor, []);
          const pos = editor.view.posAtCoords({ left: e.clientX, top: e.clientY });
          if (pos) editor.commands.focus(pos.pos);
        });
      } else if (isEmptySpace(at, words)) {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
        const kept = e.shiftKey || e.metaKey ? now : [];
        followPointer(editor, overlay.current, e, { mode: 'marquee', picked: kept }, (moved) => { if (!moved) pickBlocks(editor, kept); });
      } else if (now.length && !at.closest('[data-no-marquee]')) {
        pickBlocks(editor, []);
      }
    };

    const key = (e: KeyboardEvent) => {
      const picked = editor.isDestroyed ? [] : pickedBlocks(editor.state);
      if (!picked.length || (e.target as Element).closest?.('input, textarea, [role="menu"], [role="dialog"]')) return;
      const command = e.metaKey || e.ctrlKey;
      if (e.key === 'Escape') pickBlocks(editor, []);
      else if (e.key === 'Backspace' || e.key === 'Delete') deleteBlocks(editor, picked);
      else if (command && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        glideBlocks(editor, picked, e.key === 'ArrowUp' ? Math.max(0, picked[0] - 1) : Math.min(editor.state.doc.childCount, picked[picked.length - 1] + 2));
      } else if (command && e.key.toLowerCase() === 'z') {
        // The editor was let go of while picking: undo and redo still reach it.
        if (e.shiftKey) editor.commands.redo(); else editor.commands.undo();
      } else return;
      e.preventDefault();
    };

    document.addEventListener('pointerdown', press);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', press);
      window.removeEventListener('keydown', key);
    };
  }, [editor, overlay]);
}
