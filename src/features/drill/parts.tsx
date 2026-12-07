import React from 'react';
import { isolateMath } from '@/domain/drill/bidi';
import { Button } from '@/ui/Button';
import { TextArea } from '@/ui/Form';
import { IconCheck } from '@/ui/icons';

/**
 * The few pieces every step of the session is built from: a box to write in, a row of choices, the list he ticks his own
 * answer against, and the step's way on.
 */

/** A few words aren't an answer: a box asks for at least this much before the step goes on. */
export const MIN_CHARS = 12;

export const isWritten = (text: string, min = MIN_CHARS) => text.trim().length >= min;

/**
 * Text from the library: math and dates inside it keep their left-to-right order. `auto` is for his own words (a task's
 * title may be English): the paragraph takes the direction of its first letter.
 */
export const Words: React.FC<{ text: string; className?: string; auto?: boolean }> = ({ text, className = '', auto = false }) => (
  <p dir={auto ? 'auto' : undefined} className={`text-[18px] leading-8 text-ink whitespace-pre-line text-start ${className}`}>{isolateMath(text)}</p>
);

/** A quiet label over a block. */
export const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-[16px] text-ink/50">{children}</h2>
);

export const WriteBox: React.FC<{ label: string; value: string; onChange: (v: string) => void; rows?: number }> = ({
  label, value, onChange, rows = 3,
}) => (
  <label className="flex flex-col gap-2">
    <span className="text-[16px] text-ink/60">{label}</span>
    <TextArea font="sans" value={value} rows={rows} onChange={(e) => onChange(e.target.value)} className="ar min-h-[96px] text-[16px]" />
  </label>
);

/** A row of options, one of which may be chosen. */
export function Choices<T extends string | number>({ label, options, value, onChange, disabled = false }: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button key={String(o.value)} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onChange(o.value)}
            className={`rounded-full border px-4 py-2 text-[16px] text-start transition-colors disabled:cursor-default ${on ? 'bg-ink text-paper-dark border-ink' : 'border-ink/20 text-ink enabled:hover:bg-ink/5'}`}>
            <bdi>{o.label}</bdi>
          </button>
        );
      })}
    </div>
  );
}

/** What his answer should have caught, each ticked only if it really did. */
export const PointsCheck: React.FC<{ legend: string; points: readonly string[]; ticked: boolean[]; onToggle: (i: number) => void }> = ({
  legend, points, ticked, onToggle,
}) => (
  <fieldset className="flex flex-col gap-2">
    <legend className="text-[16px] text-ink/50 mb-2">{legend}</legend>
    {points.map((point, i) => (
      <button key={point} type="button" role="checkbox" aria-checked={ticked[i]} onClick={() => onToggle(i)}
        className="flex items-start gap-2 text-start text-[16px] text-ink rounded-box px-2 py-1 hover:bg-ink/5 transition-colors">
        <span aria-hidden className={`mt-1.5 grid place-items-center size-5 shrink-0 rounded-[6px] border transition-colors ${ticked[i] ? 'bg-ink border-ink text-paper-dark' : 'border-ink/30'}`}>
          {ticked[i] && <IconCheck size={14} />}
        </span>
        <span>{isolateMath(point)}</span>
      </button>
    ))}
  </fieldset>
);

/** The step's main action: purple, once. */
export const Next: React.FC<{ disabled?: boolean; onClick?: () => void; submit?: boolean; children: React.ReactNode }> = ({ disabled = false, onClick, submit = false, children }) => (
  <Button type={submit ? 'submit' : 'button'} disabled={disabled} onClick={onClick} className="self-start">{children}</Button>
);

/** A percentage inside Arabic text. */
export const Pct: React.FC<{ value: number }> = ({ value }) => <bdi className="font-mono-main">{Math.round(value)}%</bdi>;
