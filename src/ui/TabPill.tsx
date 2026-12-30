import React, { useState } from 'react';
import { IconClose } from '@/ui/icons';
import { tr } from '@/lib/i18n';

export interface StripTab { id: string; title: string; icon: React.FC<{ size?: number }>; pinned: boolean }

/** `onClose` is left out for the only tab: it stays. */
type PillProps = {
  tab: StripTab; active: boolean; onSelect: () => void; onClose?: () => void; onMenu: (x: number, y: number) => void;
  onDragStart: (e: React.PointerEvent<HTMLElement>) => void;
};

/**
 * One tab: its mark and name, and a × under the pointer. A pinned one is its mark alone; the open one's mark turns into the ×
 * when the pointer comes to it (not under the press that opened it, which would then close it).
 */
export const TabPill: React.FC<PillProps> = ({ tab, active, onSelect, onClose, onMenu, onDragStart }) => {
  const [came, setCame] = useState(false);
  const closing = tab.pinned && active && came && !!onClose;
  return (
  <div data-tab={tab.id}
    onPointerEnter={() => setCame(active)}
    onPointerLeave={() => setCame(false)}
    // As in a browser, a tab comes to the front on the press, so what is being dragged is what is on show.
    onPointerDown={(e) => { if (e.button === 0 && !(e.target as Element).closest('[data-close]')) { onSelect(); onDragStart(e); } }}
    // Held, it is solid and raised, so what passes under it can't be mistaken for part of it.
    className={`group relative touch-none select-none data-[dragging]:z-10 data-[dragging]:!bg-paper-dark data-[dragging]:ring-1 data-[dragging]:ring-ink/25 data-[dragging]:shadow-[0_8px_22px_rgba(0,0,0,0.5)] flex items-center h-8 rounded-lg transition-colors ${tab.pinned ? 'w-9 shrink-0' : 'min-w-0 shrink max-w-44'} ${active ? 'bg-ink/[0.09] text-ink' : `text-ink-mute hover:bg-ink/[0.07] ${tab.pinned ? 'bg-ink/[0.04]' : ''}`}`}
    onMouseDown={(e) => { if (e.button === 1) { e.preventDefault(); onClose?.(); } }}
    onContextMenu={(e) => { e.preventDefault(); onMenu(e.clientX, e.clientY); }}
  >
    <button type="button" role="tab" aria-selected={active} aria-label={tab.title} data-tip={tab.pinned ? tab.title : undefined} onClick={onSelect}
      className={`flex items-center gap-2 h-full min-w-0 text-start ${tab.pinned ? 'w-full justify-center !pe-0' : onClose ? 'flex-1 ps-2.5' : 'flex-1 px-3'}`}>
      {/* Up a pixel beside a name: Arabic letters sit above their dots, so a centred mark reads low. A pinned mark is alone
          and stands in the very middle (`!pe-0` above: Arabic tabs keep room at the end for words). */}
      <span aria-hidden className={`shrink-0 ${tab.pinned ? '' : '-translate-y-px'} ${closing ? 'opacity-0' : ''}`}><tab.icon size={20} /></span>
      {!tab.pinned && <span dir="auto" className="truncate text-[13px] font-medium">{tab.title}</span>}
    </button>
    {closing && (
      <button type="button" data-close onClick={onClose} aria-label={tr('Close tab')} data-tip={tr('Close tab')} className="absolute inset-0 grid place-items-center rounded-lg hover:bg-ink/10">
        <IconClose size={12} />
      </button>
    )}
    {onClose && !tab.pinned && (
      <button type="button" data-close onClick={onClose} aria-label={tr('Close tab')} className={`grid place-items-center w-5 h-5 mx-1 shrink-0 rounded-[4px] hover:bg-ink/10 transition-opacity ${active ? 'opacity-60' : 'opacity-0 group-hover:opacity-60 focus-visible:opacity-100'}`}>
        <IconClose size={10} />
      </button>
    )}
  </div>
  );
};
