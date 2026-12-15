import { locale } from '@/lib/lang';
import { isRtl } from '@/lib/lang';
import { PhoneBackdrop } from '@/ui/PhoneBackdrop';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/ui/Button';
import { useDismiss } from '@/ui/useDismiss';
import { IconChevronDown as ChevronDown, IconChevronRight as ChevronRight } from '@/ui/icons';
import { addDays, dayKey, monthGrid, parseDayKey } from '@/domain/work/tasks';
import { tr } from '@/lib/i18n';

const WEEK = ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'] as const;
/** The calendar's width: wide enough for Today, Tomorrow and Clear on one line. */
const PANEL_WIDTH = 304;
const label = (key: string | null, now: Date = new Date()) => {
  if (!key) return null;
  const date = parseDayKey(key);
  return date.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
};

/**
 * Picks a day from a small calendar that floats over the page (never pushing it), with Today and Tomorrow a click away.
 * It stays open while you pick — Today and Tomorrow are worked out as it draws, so they follow the real date — and
 * closes when you click outside it, press Escape, or press the button again.
 * `flow` makes the button fill its row (in a form).
 */
export function DatePicker({ value, onChange, allowClear = true, disabled = false, flow = false, ariaLabel, label: prefix, className = '' }: {
  value: string | null;
  onChange: (day: string | null) => void;
  allowClear?: boolean;
  disabled?: boolean;
  flow?: boolean;
  ariaLabel: string;
  /** Shown dimmed before the date, like FilterSelect's label. */
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(() => parseDayKey(value ?? dayKey(new Date())));
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);

  useDismiss(open, () => setOpen(false), [rootRef, panelRef]);

  const today = dayKey(new Date());
  const pick = (day: string | null) => { onChange(day); if (day) setShown(parseDayKey(day)); };

  // Placed from the button each time it opens or the page moves, below it (above, if there is no room).
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = rootRef.current?.getBoundingClientRect();
      if (!r) return;
      const height = panelRef.current?.offsetHeight ?? 340;
      const below = r.bottom + 6 + height <= window.innerHeight || r.top - 6 - height < 0;
      setAt({ left: Math.max(8, Math.min(isRtl() ? r.right - PANEL_WIDTH : r.left, window.innerWidth - PANEL_WIDTH - 8)), top: below ? r.bottom + 6 : r.top - 6 - height });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open, shown]);
  const step = (by: number) => setShown((d) => new Date(d.getFullYear(), d.getMonth() + by, 1));
  const toggle = () => {
    if (!open) setShown(parseDayKey(value ?? today));
    setOpen((o) => !o);
  };

  const panel = (
    <div ref={panelRef} style={{ position: 'fixed', width: PANEL_WIDTH, left: at?.left ?? 0, top: at?.top ?? 0, visibility: at ? 'visible' : 'hidden' }} className="phone-sheet z-[10000] bg-paper-dark border border-ink/14 rounded-[22px] p-3 flex flex-col gap-2 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
      <div className="flex items-center justify-between">
        <Button tone="ghost" size="sm" aria-label={tr('Previous month')} onClick={() => step(-1)} className="!px-2"><ChevronRight size={12} className="rotate-180 rtl:-scale-x-100" /></Button>
        <span className="font-mono-main text-[12px] uppercase tracking-[0.2em] font-bold">{shown.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</span>
        <Button tone="ghost" size="sm" aria-label={tr('Next month')} onClick={() => step(1)} className="!px-2"><ChevronRight size={12} className="rtl:-scale-x-100" /></Button>
      </div>
      <div className="grid grid-cols-7 text-center font-mono-main text-[12px] uppercase text-ink-mute">{WEEK.map((d) => <span key={d} className="py-1">{tr(d)}</span>)}</div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {monthGrid(shown.getFullYear(), shown.getMonth()).flat().map(({ key, inMonth }) => {
          const chosen = key === value;
          return (
            <button
              key={key}
              type="button"
              onClick={() => pick(key)}
              className={`h-10 sm:h-8 rounded-full font-mono-main text-[14px] tabular-nums transition-colors ${chosen ? 'bg-ink text-paper font-bold' : key === today ? 'text-sepia font-bold hover:bg-ink/8' : inMonth ? 'hover:bg-ink/8' : 'text-ink-mute hover:bg-ink/8'}`}
            >{Number(key.slice(8))}</button>
          );
        })}
      </div>
      <div className="spring-group flex gap-1.5 pt-1 border-t border-ink/10 mt-1">
        <Button size="sm" tone="outline" onClick={() => pick(today)}>{tr('Today')}</Button>
        <Button size="sm" tone="outline" onClick={() => pick(addDays(today, 1))}>{tr('Tomorrow')}</Button>
        {allowClear && value && <Button size="sm" tone="ghost" onClick={() => pick(null)} className="ms-auto !px-2">{tr('Clear')}</Button>}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={`${flow ? 'block' : 'inline-block'} ${className}`}>
      <Button tone="outline" size="sm" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-label={ariaLabel} onClick={toggle} className={flow ? 'w-full !justify-between !py-3' : ''}>
        {prefix && <span className="text-ink-mute">{prefix}</span>}
        <span>{label(value) ?? tr('No date')}</span>
        <ChevronDown size={12} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </Button>
      {open && createPortal(<><PhoneBackdrop onClose={() => setOpen(false)} />{panel}</>, document.body)}
    </div>
  );
}
