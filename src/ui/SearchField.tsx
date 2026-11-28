import React, { useRef } from 'react';
import { IconClose, IconSearch } from '@/ui/icons';

/**
 * A search box in the shape of the buttons it sits beside: a round outline with the same small capital label, one size
 * whether it is in use or not. Escape (or its cross) empties it. Pressing it pushes nothing; in a row of buttons it yields
 * to a neighbour's push like any of them.
 */
export const SearchField: React.FC<{ value: string; onChange: (value: string) => void; label: string; placeholder?: string }> = ({
  value, onChange, label, placeholder = 'Search',
}) => {
  const input = useRef<HTMLInputElement>(null);
  const clear = () => { onChange(''); input.current?.focus(); };
  return (
    <div
      onClick={() => input.current?.focus()}
      className="search-field push inline-flex items-center gap-2 h-8 w-44 px-3.5 rounded-full border border-transparent cursor-text [--chrome-border:color-mix(in_srgb,var(--ink)_28%,transparent)] hover:[--chrome-border:color-mix(in_srgb,var(--ink)_55%,transparent)] focus-within:[--chrome-border:var(--ink)]"
    >
      <IconSearch size={13} className="shrink-0 text-ink/40" />
      <input
        ref={input}
        dir="auto"
        type="text"
        value={value}
        aria-label={label}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.stopPropagation(); onChange(''); } }}
        className="min-w-0 flex-1 bg-transparent outline-none font-sans-main text-[13px] font-semibold text-ink placeholder:text-[10px] placeholder:font-bold placeholder:uppercase placeholder:tracking-[0.2em] placeholder:text-ink/40"
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={clear} className="shrink-0 -mr-1 inline-flex text-ink/40 hover:text-ink transition-colors">
          <IconClose size={13} />
        </button>
      )}
    </div>
  );
};
