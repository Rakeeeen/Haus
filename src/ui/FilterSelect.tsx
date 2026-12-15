import { tr } from '@/lib/i18n';
import { useRef, useState } from 'react';
import { Button } from '@/ui/Button';
import { useDismiss } from '@/ui/useDismiss';
import { PhoneBackdrop } from '@/ui/PhoneBackdrop';
import { LIST_ROW } from '@/ui/menuStyle';
import { IconChevronDown as ChevronDown } from '@/ui/icons';

/** The Week / Month / Year choice the chart screens share. */
export const PERIOD_OPTIONS = [
  { value: 'week', label: tr('Week') },
  { value: 'month', label: tr('Month') },
  { value: 'year', label: tr('Year') },
] as const;

/** A list longer than this gets a box to type in, to find a line by its name. */
const SEARCH_FROM = 8;

const FilterSearch = ({ typed, onType }: { typed: string; onType: (value: string) => void }) => (
  <li className="sticky -top-1.5 bg-paper-dark border-b border-ink/10 p-1.5 pt-2">
    <input
      autoFocus
      dir="auto"
      value={typed}
      onChange={(e) => onType(e.target.value)}
      placeholder={tr('Type to find…')}
      aria-label={tr('Find in the list')}
      className="w-full bg-ink/5 rounded-full px-3.5 py-2 text-[14px] outline-none font-mono-main placeholder:text-ink-faint"
    />
  </li>
);

/**
 * A real filter: a small button naming what's being shown, opening a short list to pick
 * from. For narrowing a list or a chart (a period, a range) — page-level navigation uses
 * Tabs instead.
 */
export function FilterSelect<T extends string>({ label, options, value, onChange, className = '', triggerClassName }: {
  /** What is being filtered, shown dimmed before the current choice. */
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** Given where the trigger stands in a row of full-size buttons: it is drawn as one of them, with these classes. */
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value);
  const found = options.filter((o) => !typed.trim() || o.label.toLowerCase().includes(typed.trim().toLowerCase()));

  useDismiss(open, () => setOpen(false), [rootRef]);

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <Button tone="outline" size={triggerClassName ? 'md' : 'sm'} className={triggerClassName} aria-haspopup="listbox" aria-expanded={open} onClick={() => { setTyped(''); setOpen((o) => !o); }}>
        <span className="text-ink-mute">{label}</span>
        <span>{current?.label}</span>
        <ChevronDown size={12} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </Button>

      {open && <PhoneBackdrop onClose={() => setOpen(false)} />}
      {open && (
        <ul
          role="listbox"
          className="phone-sheet absolute end-0 top-full mt-1 z-30 min-w-full max-h-64 overflow-y-auto bg-paper-dark border border-ink/14 rounded-[22px] p-1.5"
        >
          {options.length > SEARCH_FROM && <FilterSearch typed={typed} onType={setTyped} />}
          {found.length === 0 && <li className="px-3.5 py-2.5 font-mono-main text-[12px] text-ink-mute">{tr('Nothing matches.')}</li>}
          {found.map((o) => {
            const selected = o.value === value;
            return (
              <li key={o.value} role="none">
                <button role="option" aria-selected={selected}
                  type="button"
                  onClick={() => { onChange(o.value); setOpen(false); }}
                  className={`${LIST_ROW} cursor-pointer whitespace-nowrap font-mono-main text-[12px] uppercase tracking-[0.2em] font-bold ${selected ? 'text-ink' : 'text-ink-mute'}`}
                >
                  {selected ? '● ' : '○ '}{o.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * A filter that keeps several choices at once (any mix of statuses, say): the button names what is picked, and each
 * line in the list switches on or off. Nothing picked means everything.
 */
export function FilterMulti<T extends string>({ label, options, values, onChange, allLabel = tr('All'), className = '' }: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  values: readonly T[];
  onChange: (values: T[]) => void;
  allLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const chosen = options.filter((o) => values.includes(o.value));
  const found = options.filter((o) => !typed.trim() || o.label.toLowerCase().includes(typed.trim().toLowerCase()));
  const summary = chosen.length === 0 ? allLabel : chosen.length <= 2 ? chosen.map((o) => o.label).join(', ') : tr('{n} chosen', { n: chosen.length });

  useDismiss(open, () => setOpen(false), [rootRef]);

  const toggle = (value: T) => onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <Button tone="outline" size="sm" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="text-ink-mute">{label}</span>
        <span>{summary}</span>
        <ChevronDown size={12} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </Button>

      {open && <PhoneBackdrop onClose={() => setOpen(false)} />}
      {open && (
        <ul role="listbox" aria-multiselectable className="phone-sheet absolute end-0 top-full mt-1 z-30 min-w-full max-h-64 overflow-y-auto bg-paper-dark border border-ink/14 rounded-[22px] p-1.5">
          {options.length > SEARCH_FROM && <FilterSearch typed={typed} onType={setTyped} />}
          {found.map((o) => {
            const selected = values.includes(o.value);
            return (
              <li key={o.value} role="none">
                <button role="option" aria-selected={selected}
                  type="button"
                  onClick={() => toggle(o.value)}
                  className={`${LIST_ROW} cursor-pointer whitespace-nowrap font-mono-main text-[12px] uppercase tracking-[0.2em] font-bold ${selected ? 'text-ink' : 'text-ink-mute'}`}
                >
                  {selected ? '■ ' : '□ '}{o.label}
                </button>
              </li>
            );
          })}
          {values.length > 0 && (
            <li>
              <button type="button" onClick={() => onChange([])} className="w-full text-start px-3.5 py-2.5 rounded-full border-t border-ink/10 font-mono-main text-[12px] uppercase tracking-[0.2em] text-ink-mute hover:bg-ink/5 transition-colors">
                {tr('Clear')}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
