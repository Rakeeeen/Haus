import React, { useState } from 'react';
import type { Editor } from '@tiptap/core';
import { canTurn, kindOf, turnInto, type BlockKind } from '@/features/work/components/editor/turnInto';
import { TURN_KINDS } from '@/features/work/components/editor/turnKinds';
import { IconButton } from '@/ui/Button';
import { ContextMenu, type MenuItem } from '@/ui/ContextMenu';
import { IconDrag } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/**
 * Notion's handle: beside the block under the pointer, a small grip whose menu turns it into something else or deletes it.
 * (A touch screen has no pointer to follow: there the selection menu's "Turn into" does the first.)
 */
export const BlockHandle: React.FC<{ editor: Editor; children: React.ReactNode }> = ({ editor, children }) => {
  const [at, setAt] = useState<{ pos: number; top: number } | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  const follow = (e: React.MouseEvent<HTMLDivElement>) => {
    if (menu || !editor.isEditable) return;
    const box = e.currentTarget.getBoundingClientRect();
    let found: typeof at = null;
    editor.state.doc.forEach((_node, pos) => {
      const dom = editor.view.nodeDOM(pos);
      if (!(dom instanceof HTMLElement)) return;
      const { top, bottom } = dom.getBoundingClientRect();
      if (e.clientY >= top && e.clientY <= bottom) found = { pos, top: top - box.top };
    });
    // Between two blocks (or on the grip itself) the grip stays where it was.
    if (found) setAt(found);
  };

  const node = at ? editor.state.doc.nodeAt(at.pos) : null;
  const items: MenuItem[] = !at || !node ? [] : [
    ...(canTurn(node) ? [{
      kind: 'submenu' as const, label: tr('Turn into'), value: TURN_KINDS.find((k) => k.value === kindOf(node))?.label,
      options: TURN_KINDS.map((k) => ({ value: k.value, label: k.label, active: k.value === kindOf(node) })),
      onPick: (value: string) => { turnInto(editor, at.pos, value as BlockKind); setAt(null); },
    }] : []),
    { kind: 'item', label: tr('Delete'), danger: true, onSelect: () => { editor.chain().focus().deleteRange({ from: at.pos, to: at.pos + node.nodeSize }).run(); setAt(null); } },
  ];

  return (
    <div className="relative" onMouseMove={follow} onMouseLeave={() => { if (!menu) setAt(null); }}>
      {children}
      {at && node && editor.isEditable && (
        // Touching the column's edge, so the pointer reaches it without leaving the page's words.
        <IconButton
          tone="ghost" size="sm" aria-label={tr('Block options')} data-tip={tr('Block options')}
          className="block-handle !absolute -start-7 max-sm:!hidden" style={{ top: at.top }}
          onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            setMenu((open) => (open ? null : { x: document.documentElement.dir === 'rtl' ? box.left : box.right, y: box.bottom + 4 }));
          }}
        ><IconDrag size={16} /></IconButton>
      )}
      <ContextMenu at={menu} items={items} onClose={() => setMenu(null)} />
    </div>
  );
};
