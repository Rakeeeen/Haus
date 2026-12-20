import React, { useRef } from 'react';
import { IconClose, IconSearch } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/**
 * A search box in the shape of the buttons it sits beside: a round outline with the same small capital label, one size
 * whether it is in use or not, as tall as the row it stands in. Escape (or its cross) empties it. Pressing it pushes nothing; in a row of buttons it yields
 * to a neighbour's push like any of them.
 */
export const SearchField: React.FC<{
  value: string; onChange: (value: string) => void; label: string; placeholder?: string;
  /** The search a whole list is about (the pages'): it takes the row's room, a button's height, and a plain placeholder. */
  wide?: boolean;
}> = ({ value, onChange, label, placeholder = tr('Search'), wide = false }) => {
  const input = useRef<HTMLInputElement>(null);
  const clear = () => { onChange(''); input.current?.focus(); };
  return (
    <div
      onClick={() => input.current?.focus()}
      className={`search-field push self-stretch inline-flex items-center gap-2 rounded-full ${wide ? 'min-h-10 flex-1 min-w-0 px-4' : 'min-h-8 w-44 px-3.5'} border border-transparent cursor-text [--chrome-border:color-mix(in_srgb,var(--ink)_28%,transparent)] hover:[--chrome-border:color-mix(in_srgb,var(--ink)_55%,transparent)] focus-within:[--chrome-border:var(--ink)]`}
    >
      <IconSearch size={wide ? 16 : 13} className="shrink-0 text-ink-mute" />
      <input
        ref={input}
        dir="auto"
        type="text"
        value={value}
        aria-label={label}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.stopPropagation(); onChange(''); } }}
        className={`min-w-0 flex-1 bg-transparent outline-none font-sans-main text-ink placeholder:text-ink-faint ${wide
          ? 'text-[16px] placeholder:text-[16px]'
          : 'text-[14px] font-semibold placeholder:text-[10px] placeholder:font-bold placeholder:uppercase placeholder:tracking-[0.2em]'}`}
      />
      {value && (
        <button type="button" aria-label={tr('Clear search')} onClick={clear} className="shrink-0 -me-1 inline-flex text-ink-mute hover:text-ink transition-colors">
          <IconClose size={13} />
        </button>
      )}
    </div>
  );
};
