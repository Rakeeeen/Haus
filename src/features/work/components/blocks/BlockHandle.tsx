import React, { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/core';
import { canTurn, kindOf, turnInto, type BlockKind } from '@/features/work/components/editor/turnInto';
import { TURN_KINDS } from '@/features/work/components/editor/turnKinds';
import { deleteBlocks, pickedBlocks } from '@/features/work/components/editor/blockPick';
import { IconButton } from '@/ui/Button';
import { ContextMenu, type MenuItem } from '@/ui/ContextMenu';
import { IconDrag } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/**
 * The top-level block at height `y` on screen, found by halving: they stand one under another, and a long page has hundreds,
 * too many to measure at every move of the mouse.
 */
function blockAtHeight(editor: Editor, y: number): { pos: number; index: number; top: number } | null {
  const starts: number[] = [];
  editor.state.doc.forEach((_node, pos) => starts.push(pos));
  let low = 0;
  let high = starts.length - 1;
  while (low <= high) {
    const index = (low + high) >> 1;
    const dom = editor.view.nodeDOM(starts[index]);
    if (!(dom instanceof HTMLElement)) return null;
    const { top, bottom } = dom.getBoundingClientRect();
    if (y < top) high = index - 1;
    else if (y > bottom) low = index + 1;
    else return { pos: starts[index], index, top };
  }
  return null;
}

/**
 * Notion's handle: beside the block under the pointer, a small grip. Dragged, it carries the block (or all the picked ones,
 * useBlockGestures); pressed, its menu turns the block into something else or deletes it.
 * (A touch screen has no pointer to follow: there the selection menu's "Turn into" does the first.)
 */
export const BlockHandle: React.FC<{ editor: Editor; children: React.ReactNode }> = ({ editor, children }) => {
  const [at, setAt] = useState<{ pos: number; index: number; top: number } | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  // Watched on the window: standing beside a block, in the page's margin, brings its grip too.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const follow = (e: PointerEvent) => {
      const box = root.current?.getBoundingClientRect();
      if (!box || menu || e.buttons || !editor.isEditable || editor.isDestroyed) return;
      // Above or below the page's words there is no block to speak of.
      if (e.clientY < box.top || e.clientY > box.bottom) return setAt(null);
      // Between two blocks the grip stays where it was.
      const found = blockAtHeight(editor, e.clientY);
      if (found) setAt((now) => (now?.pos === found.pos && now.top === found.top - box.top ? now : { ...found, top: found.top - box.top }));
    };
    window.addEventListener('pointermove', follow);
    return () => window.removeEventListener('pointermove', follow);
  }, [editor, menu]);

  const node = at ? editor.state.doc.nodeAt(at.pos) : null;
  // The grip of one of several picked blocks speaks for them all.
  const picked = at && menu ? pickedBlocks(editor.state) : [];
  const several = at && picked.length > 1 && picked.includes(at.index);
  const items: MenuItem[] = !at || !node ? [] : [
    ...(!several && canTurn(node) ? [{
      kind: 'submenu' as const, label: tr('Turn into'), value: TURN_KINDS.find((k) => k.value === kindOf(node))?.label,
      options: TURN_KINDS.map((k) => ({ value: k.value, label: k.label, active: k.value === kindOf(node) })),
      onPick: (value: string) => { turnInto(editor, at.pos, value as BlockKind); setAt(null); },
    }] : []),
    { kind: 'item', label: several ? tr('Delete {n} blocks', { n: picked.length }) : tr('Delete'), danger: true, onSelect: () => { deleteBlocks(editor, several ? picked : [at.index]); setAt(null); } },
  ];

  return (
    <div ref={root} className="relative">
      {children}
      {at && node && editor.isEditable && (
        // Touching the column's edge, so the pointer reaches it without leaving the page's words.
        <IconButton
          tone="ghost" size="sm" aria-label={tr('Drag to move, press for options')} data-tip={tr('Drag to move, press for options')} data-index={at.index}
          className="block-handle !absolute -start-7 max-sm:!hidden" style={{ top: at.top }}
          onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onClick={(e) => {
            // The click that ends a drag by the grip opens nothing.
            if (e.currentTarget.dataset.dragged !== undefined) { delete e.currentTarget.dataset.dragged; return; }
            const box = e.currentTarget.getBoundingClientRect();
            setMenu((open) => (open ? null : { x: document.documentElement.dir === 'rtl' ? box.left : box.right, y: box.bottom + 4 }));
          }}
        ><IconDrag size={16} /></IconButton>
      )}
      <ContextMenu at={menu} items={items} onClose={() => setMenu(null)} />
    </div>
  );
};
