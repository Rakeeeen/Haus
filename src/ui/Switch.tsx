import React from 'react';

/** On or off, for a setting. The thumb slides; `label` says what it switches. */
export const Switch: React.FC<{ on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }> = ({ on, onChange, label, disabled }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
    className={`relative shrink-0 w-12 h-7 rounded-full border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default ${on ? 'bg-sepia border-sepia' : 'bg-ink/10 border-ink/15'}`}>
    <span aria-hidden className={`absolute top-0.5 start-0.5 w-[22px] h-[22px] rounded-full bg-white shadow-sm transition-transform duration-200 ${on ? 'translate-x-5 rtl:-translate-x-5' : ''}`} />
  </button>
);
