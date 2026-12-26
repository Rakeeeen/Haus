import React from 'react';
import { FIELD_BOX } from '@/ui/fieldStyle';
import { toNumberText } from '@/lib/digits';

/** A number with its name over it and its unit inside the box, typed on any keyboard. */
export const UnitField: React.FC<{ label: string; unit: string; value: string; onChange: (value: string) => void }> = ({ label, unit, value, onChange }) => (
  <div className="flex flex-col gap-2 text-center">
    <span className="text-[14px] text-ink-mute">{label}</span>
    <label className={`${FIELD_BOX} focus-within:border-ink rounded-box h-20 flex flex-col items-center justify-center cursor-text`}>
      <input
        type="text" inputMode="decimal" autoComplete="off" aria-label={label} value={value} placeholder="0"
        onFocus={(e) => e.target.select()} onChange={(e) => onChange(toNumberText(e.target.value))}
        className="w-full bg-transparent outline-none text-center font-mono-main text-3xl font-black leading-none placeholder:text-ink-faint"
      />
      {unit && <span className="text-[14px] text-ink-mute">{unit}</span>}
    </label>
  </div>
);
