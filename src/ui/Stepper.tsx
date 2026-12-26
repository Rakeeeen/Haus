import React, { useEffect, useRef } from 'react';
import { IconButton } from '@/ui/Button';
import { IconMinus, IconPlus } from '@/ui/icons';
import { FIELD_BOX } from '@/ui/fieldStyle';
import { toNumberText } from '@/lib/digits';
import { tr } from '@/lib/i18n';

/**
 * An amount changed a step at a time or typed over, on a line of its own: the box takes what the two buttons leave, with
 * its unit inside it. `value` is the text in the box, so it can be emptied while typing; Enter is `onEnter`.
 */
export const Stepper: React.FC<{
  value: string; onChange: (value: string) => void; step: number; unit: string; label: string; onEnter?: () => void; autoFocus?: boolean;
}> = ({ value, onChange, step, unit, label, onEnter, autoFocus }) => {
  const field = useRef<HTMLInputElement>(null);
  // Not the `autoFocus` attribute: it scrolls the page to the field, a jump in the middle of the row opening.
  useEffect(() => { if (autoFocus) field.current?.focus({ preventScroll: true }); }, [autoFocus]);
  const move = (by: number) => onChange(String(Math.max(0, Math.round(((Number(value) || 0) + by) * 10) / 10)));
  return (
    <div className="flex items-center gap-2">
      <IconButton aria-label={tr('Less')} onClick={() => move(-step)} className="shrink-0"><IconMinus size={14} /></IconButton>
      <label className={`${FIELD_BOX} focus-within:border-ink flex-1 min-w-0 h-11 rounded-full flex items-center justify-center gap-1 px-4 cursor-text`}>
        <input
          ref={field} type="text" inputMode="decimal" autoComplete="off" aria-label={label} value={value}
          // As wide as what is in it, so the unit stands next to the number.
          style={{ width: `${Math.max(1, value.length) + 0.5}ch` }}
          onFocus={(e) => e.target.select()} onChange={(e) => onChange(toNumberText(e.target.value))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter?.(); } }}
          className="bg-transparent outline-none text-center font-mono-main text-[20px] font-black"
        />
        {unit && <span className="text-[14px] text-ink-mute">{unit}</span>}
      </label>
      <IconButton aria-label={tr('More')} onClick={() => move(step)} className="shrink-0"><IconPlus size={14} /></IconButton>
    </div>
  );
};
