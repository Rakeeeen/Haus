// audit-disable-file index-key — a menu's lines stay as they are while it is open
import { dirSign, isRtl } from '@/lib/lang';
import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContextMenu } from '@/ui/useContextMenu';
import { IconChevronRight as ChevronRight } from '@/ui/icons';
import { LIST_RULE, MENU_EXIT, MENU_PANEL, MENU_ROW, MENU_SPRING, MENU_TONE } from '@/ui/menuStyle';

/** What a context menu can hold. */
export type MenuItem =
  | { kind: 'item'; label: string; icon?: React.FC<{ size?: number }>; hint?: string; onSelect: () => void; danger?: boolean; disabled?: boolean }
  /** A line that opens a list to pick one from (a status, a priority); `value` is what is picked now, shown on the line. */
  | { kind: 'submenu'; label: string; value?: string; options: ReadonlyArray<{ value: string; label: string; active?: boolean }>; onPick: (value: string) => void; disabled?: boolean }
  | { kind: 'separator' }
  /** A quiet line that only says something (when the page was last saved). */
  | { kind: 'note'; label: string };

const WIDTH = 264;
const COMPACT_WIDTH = 216;

/** A list beside a line: a long one scrolls inside it, and a long name is cut, so it never covers the page. */
const FLYOUT_BOX = 'flex flex-col gap-1 [&>*]:shrink-0 overflow-y-auto overscroll-contain max-h-[280px] rounded-[16px]';
const FLYOUT_SIZE = { minWidth: 200, maxWidth: 280 };

/** The lines look and measure like the dropdowns' (see FilterSelect), so every list in the system reads the same. */
const ROW = MENU_ROW;
const PANEL = MENU_PANEL;
const ROWS = 'flex flex-col gap-1 overflow-hidden rounded-[16px]';

/**
 * The menu a right click opens, in the system's own dress: lines like a dropdown's, a short list of choices opening beside the
 * line (Status ›, Priority ›), and a quick spring — it drops out of the spot that was clicked, settles in about a fifth of a second, and leaves quicker. It closes
 * on a click elsewhere, Escape, scrolling, or choosing something. Up/Down move between the lines, Right opens a list, Left
 * closes it, Enter chooses. `at` is where it was opened; null keeps it closed.
 */
export const ContextMenu: React.FC<{
  at: { x: number; y: number } | null;
  items: readonly MenuItem[];
  onClose: () => void;
  /** A short menu of short lines (a tab's): narrower, its lines closer. */
  compact?: boolean;
}> = ({ at, items, onClose, compact = false }) => {
  const { root, flyout, measure, measureFly, place, sub, subPlace, setSub, showSub, onKeyDown } = useContextMenu(at, items, onClose);

  const open = sub ? items[sub.index] : null;
  const width = compact ? COMPACT_WIDTH : WIDTH;
  const row = compact ? `${ROW} !py-2 !px-3` : ROW;

  const rows = items.map((item, i) => {
    if (item.kind === 'separator') return <div key={i} className={LIST_RULE} />;
    if (item.kind === 'note') return <p key={i} className="px-3 py-1.5 font-sans-main text-[12px] leading-5 text-ink-mute">{item.label}</p>;
    if (item.kind === 'submenu') {
      return (
        <button
          key={i}
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={sub?.index === i}
          data-line={i}
          disabled={item.disabled}
          onMouseEnter={(e) => { if (!item.disabled) showSub(i, e.currentTarget.getBoundingClientRect().top); }}
          onClick={(e) => showSub(i, e.currentTarget.getBoundingClientRect().top)}
          className={`${ROW} ${sub?.index === i ? 'bg-ink/5 text-ink' : 'text-ink-soft hover:bg-ink/5 hover:text-ink focus-visible:bg-ink/5'}`}
        >
          <span>{item.label}</span>
          <span className="flex items-center gap-2 min-w-0 text-ink-mute font-medium">
            <span className="truncate">{item.value}</span>
            <ChevronRight size={12} className="rtl:-scale-x-100" />
          </span>
        </button>
      );
    }
    return (
      <button
        key={i}
        type="button"
        role="menuitem"
        data-line={i}
        disabled={item.disabled}
        onMouseEnter={() => setSub(null)}
        onClick={() => { item.onSelect(); onClose(); }}
        className={`${row} ${MENU_TONE[item.danger ? 'danger' : 'plain']}`}
      >
        <span className="flex items-center gap-3">
          {item.icon && <span aria-hidden className="grid w-4 shrink-0 place-items-center text-ink-mute"><item.icon size={16} /></span>}
          {item.label}
        </span>
        {item.hint && <bdi dir="ltr" className="text-ink-mute font-medium normal-case tracking-normal">{item.hint}</bdi>}
      </button>
    );
  });

  return createPortal(
    <>
      {at && !place && (
        // Laid out out of sight first, to know its size and where it fits; then the real one drops in.
        <div ref={measure} aria-hidden style={{ position: 'fixed', width, left: at.x, top: at.y, visibility: 'hidden', pointerEvents: 'none' }} className={PANEL}>
          <div className={ROWS}>{rows}</div>
        </div>
      )}
      {at && place && open && open.kind === 'submenu' && !subPlace && (
        <div ref={measureFly} aria-hidden style={{ position: 'fixed', ...FLYOUT_SIZE, left: -9999, top: 0, visibility: 'hidden', pointerEvents: 'none' }} className={PANEL}>
          <div className={FLYOUT_BOX}>
            {open.options.map((o) => <div key={o.value} className={`${ROW} text-ink-mute`}><span className="min-w-0 truncate">{o.active ? '● ' : '○ '}{o.label}</span></div>)}
          </div>
        </div>
      )}
    <AnimatePresence>
      {at && place && (
        <motion.div
          key="menu"
          ref={root}
          role="menu"
          tabIndex={-1}
          onKeyDown={onKeyDown}
          onContextMenu={(e) => e.preventDefault()}
          initial={{ opacity: 0, scale: 0.92, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={MENU_EXIT}
          transition={MENU_SPRING}
          style={{ position: 'fixed', width, left: place.left, top: place.top, transformOrigin: `${place.originX}px ${place.originY}px` }}
          className={`z-[10002] ${PANEL}`}
        >
          <div className={ROWS}>{rows}</div>
        </motion.div>
      )}
      {at && open && open.kind === 'submenu' && subPlace && (
        <motion.div
          key={`sub-${sub!.index}`}
          ref={flyout}
          role="menu"
          onKeyDown={onKeyDown}
          onContextMenu={(e) => e.preventDefault()}
          // The list slides out from the line it belongs to, from the edge that touches it.
          initial={{ opacity: 0, scale: 0.92, x: -10 * dirSign() }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={MENU_SPRING}
          style={{ position: 'fixed', ...FLYOUT_SIZE, left: subPlace.left, top: subPlace.top, transformOrigin: isRtl() ? 'right top' : 'left top' }}
          className={`z-[10003] ${PANEL}`}
        >
          <div className={FLYOUT_BOX}>
            {open.options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="menuitemradio"
                aria-checked={!!o.active}
                disabled={open.disabled}
                onClick={() => { open.onPick(o.value); onClose(); }}
                className={`${ROW} ${o.active ? 'text-ink' : 'text-ink-mute'} hover:bg-ink/5 hover:text-ink focus-visible:bg-ink/5`}
              >
                <span className="min-w-0 truncate">{o.active ? '● ' : '○ '}{o.label}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </>,
    document.body,
  );
};
