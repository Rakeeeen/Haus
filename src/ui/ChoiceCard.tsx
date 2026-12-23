import React from 'react';

/** One of a few choices shown as cards: a picture of it, its name under, ringed when it is the chosen one. */
export const ChoiceCard: React.FC<{ chosen: boolean; label: string; onChoose: () => void; children: React.ReactNode }> = ({ chosen, label, onChoose, children }) => (
  <button type="button" aria-pressed={chosen} onClick={onChoose} className="flex flex-1 min-w-0 flex-col gap-2 cursor-pointer outline-none group">
    <span className={`block h-24 w-full overflow-hidden rounded-2xl border-2 transition-colors ${chosen ? 'border-sepia' : 'border-ink/10 group-hover:border-ink/30 group-focus-visible:border-ink/30'}`}>{children}</span>
    <span className={`text-center text-[14px] ${chosen ? 'font-bold text-ink' : 'text-ink-mute'}`}>{label}</span>
  </button>
);
