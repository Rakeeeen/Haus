import React from 'react';
import { IconArrowLeft, IconChevronRight, IconPlus } from '@/ui/icons';
import { TabPill, type StripTab } from '@/ui/TabPill';
import { useTabDrag } from '@/ui/useTabDrag';
import { tr } from '@/lib/i18n';

const ICON_BUTTON = 'grid place-items-center w-7 h-7 shrink-0 rounded-md text-ink-mute hover:text-ink hover:bg-ink/[0.07] disabled:opacity-30 disabled:pointer-events-none transition-colors';

/** The strip across the top of the window: back and forward, the open tabs, and one more. */
export const TabStrip: React.FC<{
  tabs: readonly StripTab[];
  active: string;
  canBack: boolean;
  canForward: boolean;
  onSelect: (id: string) => void;
  /** A tab was dragged to `index` among the others. */
  onMove: (id: string, index: number) => void;
  /** A tab was dragged off the strip and let go at `at` on the screen (only where a window of its own can be opened). */
  onTear?: (id: string, at: { x: number; y: number }) => void;
  onClose: (id: string) => void;
  onNew: () => void;
  onStep: (by: -1 | 1) => void;
  onMenu: (id: string, x: number, y: number) => void;
  /** What sits at the far end of the strip. */
  trailing?: React.ReactNode;
  /** The strip is the window's title bar (the Mac app): it keeps clear of the window's buttons and drags the window. */
  titleBar?: boolean;
}> = ({ tabs, active, canBack, canForward, onSelect, onMove, onTear, onClose, onNew, onStep, onMenu, trailing, titleBar = false }) => {
  const startDrag = useTabDrag(onMove, onTear);
  return (
  // The same room at the sides as the page under it, so both stand in one column. As a title bar it never takes less than
  // the window's buttons need: they are at the left whatever the language (they end 66 px in), and in Arabic the picture
  // stands at that end, so the left keeps more (`pl`, not `ps`) for a page read across the whole width.
  <div data-tauri-drag-region className={`pt-3 pb-2 ${titleBar ? 'pl-28 pr-20' : 'px-6 md:px-12 lg:px-20'}`}>
    <div data-tauri-drag-region className="max-w-page mx-auto flex items-center gap-1 h-8">
      <button type="button" className={`${ICON_BUTTON} -ms-2`} disabled={!canBack} onClick={() => onStep(-1)} aria-label={tr('Back')} data-tip={tr('Back')}>
        <IconArrowLeft size={14} className="rtl:-scale-x-100" />
      </button>
      <button type="button" className={ICON_BUTTON} disabled={!canForward} onClick={() => onStep(1)} aria-label={tr('Forward')} data-tip={tr('Forward')}>
        <IconChevronRight size={14} className="rtl:-scale-x-100" />
      </button>
      <div role="tablist" data-tauri-drag-region aria-label={tr('Open tabs')} className="relative flex items-center gap-1 flex-1 min-w-0 ms-2">
        {tabs.map((tab) => (
          <TabPill key={tab.id} tab={tab} active={tab.id === active} onSelect={() => onSelect(tab.id)} onDragStart={(e) => startDrag(e, tab.id)}
            onClose={tabs.length > 1 ? () => onClose(tab.id) : undefined} onMenu={(x, y) => onMenu(tab.id, x, y)} />
        ))}
        <button type="button" className={ICON_BUTTON} onClick={onNew} aria-label={tr('New tab')} data-tip={tr('New tab')}>
          <IconPlus size={14} />
        </button>
      </div>
      {trailing}
    </div>
  </div>
);
};
