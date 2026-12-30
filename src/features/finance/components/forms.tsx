// audit-disable-file raw-element — Finance's own field primitives: this file is where they are made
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

/**
 * Money entry: a big number with the currency after it, quiet, where it is read (at the end in both languages). Small corners,
 * not a pill: a field this tall with round ends becomes a capsule, the same reason two-line choices have small corners.
 */
export const AmountInput: React.FC<Omit<InputProps, 'look' | 'type'>> = (props) => (
  <div>
    <label className="flex items-baseline gap-3 rounded-2xl px-5 py-3 bg-ink/5 border border-ink/12 focus-within:border-ink transition-colors cursor-text">
      <input
        {...props}
        onChange={cleaned(props.onChange)}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent outline-none font-mono-main font-bold text-ink text-[28px] leading-10"
      />
      <span className="shrink-0 font-sans-main text-[14px] text-ink-mute select-none">{tr('EGP')}</span>
    </label>
    <Result value={props.value} large />
  </div>
);

export interface Choice<T> { value: T; label: string; sub?: string }

/** The tiles of one row, or of the next. */
const inRows = <T,>(items: readonly T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/**
 * Tiles of one line are pills, like any button. Where any tile has a second line (a bank and its balance), every tile in the
 * grid has small corners instead: a pill's round ends would squeeze two lines into its middle, and a one-line tile stretched
 * to their height would become a tall capsule.
 */
const TILE_ONE_LINE = 'rounded-full py-2.5 text-center whitespace-nowrap';
const TILE_TWO_LINES = 'rounded-2xl py-2.5 px-4 text-start flex flex-col justify-center gap-0.5 min-w-0';
const TILE_CHOSEN = 'text-paper [--chrome-bg:var(--ink)] [--chrome-border:var(--ink)]';
const TILE_OTHER = 'text-ink-mute hover:text-ink [--chrome-border:color-mix(in_srgb,var(--ink)_16%,transparent)] hover:[--chrome-bg:color-mix(in_srgb,var(--ink)_5%,transparent)]';

/**
 * Pick one from a grid of tiles. Each row is a row of buttons like any in the system, so a held tile pushes the ones beside
 * it (`.spring-group`; no `transition-*` class on a tile, which would take the push's own spring away).
 */
export function ChoiceGrid<T extends string | number>({ options, value, onChange, columns = 2 }: {
  options: ReadonlyArray<Choice<T>>;
  /** The chosen one, or several where more than one may be (`onChange` is then told which was pressed). */
  value: T | readonly T[] | null;
  onChange: (value: T) => void;
  /** How many to a row; the last, shorter row keeps the same widths. */
  columns?: number;
}) {
  const twoLines = options.some((o) => o.sub);
  const chosen = (one: T) => (Array.isArray(value) ? value.includes(one) : value === one);
  return (
    <div className="flex flex-col gap-2">
      {inRows(options, columns).map((row) => (
        <div key={String(row[0].value)} className="spring-group grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {row.map((o) => (
            <button
              key={String(o.value)}
              type="button"
              aria-pressed={chosen(o.value)}
              onClick={() => onChange(o.value)}
              className={`push cursor-pointer font-sans-main font-bold uppercase tracking-wide border border-transparent ${twoLines ? TILE_TWO_LINES : `${TILE_ONE_LINE} ${columns >= 4 ? 'px-1.5' : 'px-4'}`} ${chosen(o.value) ? TILE_CHOSEN : TILE_OTHER}`}
            >
              <span className="block text-[10px] truncate">{o.label}</span>
              {o.sub && <span className="block text-[10px] font-medium opacity-60 normal-case tracking-normal font-mono-main truncate">{o.sub}</span>}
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
