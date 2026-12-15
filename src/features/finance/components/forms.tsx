import React from 'react';
import { Button } from '@/ui/Button';
import { evalAmount, normalizeAmountText } from '@/domain/finance/money';
import { tr } from '@/lib/i18n';

/**
 * The finance modals' form pieces. Every add/edit modal is built from these, so a field,
 * a choice grid or a submit bar looks and behaves the same everywhere.
 */

const inputBase = 'w-full font-mono-main outline-none transition-colors bg-ink/5 border border-ink/12 focus:border-ink text-ink rounded-full';

export const Field: React.FC<{ label: string; optional?: boolean; hint?: string; children: React.ReactNode }> = ({ label, optional, hint, children }) => (
  <div>
    <label className="font-sans-main uppercase tracking-widest block mb-3 text-[10px] font-semibold text-ink-mute">
      {label}{optional && <span className="opacity-50"> {tr('(optional)')}</span>}
    </label>
    {children}
    {hint && <p className="font-mono-main text-[10px] text-ink-mute mt-2">{hint}</p>}
  </div>
);

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  /** `amount` is the big money entry; `text` the regular one. */
  look?: 'text' | 'amount';
};

/** The answer to what is typed, while it is being typed — only once it is a sum ("1500+250" → "1,750"), never for a plain number. */
const liveResult = (value: unknown): string | null => {
  const text = String(value ?? '');
  if (!/[0-9.)][+\-*/×÷x−–]/i.test(text.replace(/[,\s]/g, ''))) return null;
  const result = evalAmount(text);
  return Number.isFinite(result) ? result.toLocaleString('en-US', { maximumFractionDigits: 2 }) : null;
};

const Result: React.FC<{ value: unknown; large?: boolean }> = ({ value, large }) => {
  const result = liveResult(value);
  // Always there, so the field below doesn't jump when the first operator is typed: only its text fades in.
  return (
    <p
      aria-live="polite"
      className={`font-mono-main font-black text-ink text-end mt-2 truncate transition-opacity duration-150 ease-out ${large ? 'h-8 text-[24px] leading-8' : 'h-5 text-[14px] leading-5'} ${result === null ? 'opacity-0' : 'opacity-100'}`}
    >
      {result === null ? '\u00a0' : `= ${result}`}
    </p>
  );
};

/** An onChange that hands over the text with Arabic digits turned into English ones, and nothing but a sum left in it. */
const cleaned = (onChange: React.ChangeEventHandler<HTMLInputElement> | undefined): React.ChangeEventHandler<HTMLInputElement> => (e) => {
  const text = normalizeAmountText(e.target.value);
  if (text !== e.target.value) e.target.value = text;
  onChange?.(e);
};

/** A sum is fine here too: "1+1" is read as 2 (see `evalAmount`), and the answer shows at the end of the field as it is typed. */
export const SumInput: React.FC<Omit<InputProps, 'type' | 'inputMode'>> = ({ className = '', ...props }) => (
  <div>
    <TextInput {...props} onChange={cleaned(props.onChange)} type="text" inputMode="decimal" autoComplete="off" className={className} />
    <Result value={props.value} large={props.look === 'amount'} />
  </div>
);

export const TextInput: React.FC<InputProps> = ({ look = 'text', className = '', ...props }) => (
  <input
    {...props}
    className={`${inputBase} ${look === 'amount' ? 'px-4 py-3.5 text-[24px] font-bold' : 'px-4 py-3 text-[16px]'} ${className}`}
  />
);

/** Money entry: the currency stands where it is read, before the number in English and after it in Arabic. */
export const AmountInput: React.FC<Omit<InputProps, 'look' | 'type'>> = (props) => (
  <div>
    <div className="relative">
    <span className="absolute start-4 rtl:start-auto rtl:end-4 top-1/2 -translate-y-1/2 font-mono-main select-none text-[12px] text-ink-mute">{tr('EGP')}</span>
    <input
      {...props}
      onChange={cleaned(props.onChange)}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0.00"
      className={`${inputBase} ps-[50px] pe-4 rtl:ps-4 rtl:pe-[50px] py-4 text-[28px] font-bold`}
    />
    </div>
    <Result value={props.value} large />
  </div>
);

export interface Choice<T> { value: T; label: string; sub?: string }

/** The tiles of one row, or of the next. */
const inRows = <T,>(items: readonly T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

const TILE_CHOSEN = 'text-paper [--chrome-bg:var(--ink)] [--chrome-border:var(--ink)]';
const TILE_OTHER = 'text-ink-mute hover:text-ink [--chrome-border:color-mix(in_srgb,var(--ink)_16%,transparent)] hover:[--chrome-bg:color-mix(in_srgb,var(--ink)_5%,transparent)]';

/**
 * Pick one from a grid of tiles. Each row is a row of buttons like any in the system, so a held tile pushes the ones beside
 * it (`.spring-group`; no `transition-*` class on a tile, which would take the push's own spring away).
 */
export function ChoiceGrid<T extends string | number>({ options, value, onChange, columns = 2 }: {
  options: ReadonlyArray<Choice<T>>;
  value: T | null;
  onChange: (value: T) => void;
  columns?: 2 | 3 | 4;
}) {
  const cols = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }[columns];
  return (
    <div className="flex flex-col gap-2">
      {inRows(options, columns).map((row) => (
        <div key={String(row[0].value)} className={`spring-group grid ${cols} gap-2`}>
          {row.map((o) => (
            <button
              key={String(o.value)}
              type="button"
              aria-pressed={value === o.value}
              onClick={() => onChange(o.value)}
              className={`push cursor-pointer font-sans-main font-bold uppercase tracking-wide py-3 border border-transparent rounded-full ${o.sub ? 'text-start px-5' : `text-center whitespace-nowrap ${columns === 4 ? 'px-1.5' : 'px-4'}`} ${value === o.value ? TILE_CHOSEN : TILE_OTHER}`}
            >
              <span className="block text-[10px]">{o.label}</span>
              {o.sub && <span className="block text-[10px] opacity-60 normal-case tracking-normal font-mono-main mt-0.5">{o.sub}</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** The form body plus its full-width submit bar. */
export const ModalForm: React.FC<{
  onSubmit: (e: React.FormEvent) => void;
  submitLabel: string;
  disabled?: boolean;
  /** `danger` is for taking money out. */
  tone?: 'primary' | 'danger';
  /** Let a long form scroll inside the modal instead of growing past the screen. */
  scrollable?: boolean;
  /**
   * A switch between kinds of the same form, held above the fields, which scroll under it on a short screen. Give the
   * dialog `tallest` too, so a change of height never moves the switch under the pointer.
   */
  tabs?: React.ReactNode;
  children: React.ReactNode;
}> = ({ onSubmit, submitLabel, disabled = false, tone = 'primary', scrollable = false, tabs, children }) => (
  <form onSubmit={onSubmit}>
    {tabs && <div className="px-5 pt-5 sm:px-8 sm:pt-7">{tabs}</div>}
    <div className={`px-5 pb-6 sm:px-8 sm:pb-7 flex flex-col gap-6 ${tabs ? 'pt-6 max-h-[calc(100dvh-20rem)] overflow-y-auto' : 'pt-7'} ${scrollable ? 'max-h-[68vh] overflow-y-auto' : ''}`}>{children}</div>
    <div className="border-t border-ink/12 px-5 py-5 sm:px-8 sm:py-6">
      <Button type="submit" tone={tone} disabled={disabled} className="w-full">
        {submitLabel}
      </Button>
    </div>
  </form>
);
