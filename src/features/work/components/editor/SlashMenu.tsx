import React from 'react';
import { Pressable } from '@/ui/Pressable';
import { LIST_PANEL } from '@/ui/menuStyle';
import type { NoteBlock } from '@/features/work/components/noteBlocks';

/** The "/" menu as it stands: what it offers, which one is picked, where it opens and what picking does. */
export interface SlashMenuState { items: NoteBlock[]; selected: number; left: number; top: number; command: (item: NoteBlock) => void }

/** The "/" menu's list, at the cursor, kept inside the window. */
export const SlashMenu = React.forwardRef<HTMLUListElement, { menu: SlashMenuState; width: number }>(({ menu, width }, ref) => (
  <ul
    ref={ref}
    role="listbox"
    className={`fixed z-[10000] w-72 max-h-80 overflow-y-auto ${LIST_PANEL}`}
    style={{ left: Math.max(8, Math.min(menu.left, window.innerWidth - width - 8)), top: menu.top }}
  >
    {menu.items.map((item, i) => (
      <li key={item.title} role="option" aria-selected={i === menu.selected}>
        <Pressable
          onMouseDown={(e) => { e.preventDefault(); menu.command(item); }}
          className={`w-full text-start px-3 py-2 rounded-[14px] transition-colors ${i === menu.selected ? 'bg-ink/10' : 'hover:bg-ink/6'}`}
        >
          <span className="flex items-center gap-3">
            <span className="shrink-0 grid place-items-center w-9 h-9 rounded-[10px] border border-ink/12 bg-paper"><item.Icon size={18} /></span>
            <span className="min-w-0">
              <span className="block font-sans-main text-[16px] font-semibold leading-6">{item.title}</span>
              <span className="block font-sans-main text-[14px] leading-5 text-ink-mute">{item.hint}</span>
            </span>
          </span>
        </Pressable>
      </li>
    ))}
  </ul>
));
SlashMenu.displayName = 'SlashMenu';
