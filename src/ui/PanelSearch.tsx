import React from 'react';
import { IconSearch } from '@/ui/icons';

/** The search line at the top of a panel: a filled box that has the typing as soon as the panel opens. */
export const PanelSearch: React.FC<{ value: string; onChange: (value: string) => void; label: string }> = ({ value, onChange, label }) => (
  <label className="flex-1 min-w-0 flex items-center gap-2 h-9 px-3 rounded-[10px] bg-ink/6">
    <IconSearch size={16} className="shrink-0 text-ink-mute" />
    <input autoFocus dir="auto" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={label}
      className="min-w-0 flex-1 bg-transparent outline-none font-sans-main text-[16px] text-ink placeholder:text-ink-faint" />
  </label>
);
