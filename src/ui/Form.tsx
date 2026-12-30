import { toNumberText } from '@/lib/digits';
import React, { useLayoutEffect, useRef } from 'react';
import { Button } from '@/ui/Button';
import { FIELD_BOX } from '@/ui/fieldStyle';

/** The form pieces the work screens share: a labelled field, a text input, a text area and a row of choices (the dropdowns: ui/SelectMenu). */

export const Field: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className = '' }) => (
  // A div, not a label: a label hands its :hover and clicks to the first control inside, which lit "To do" when
  // "Done" was hovered in a row of buttons.
  <div role="group" aria-label={label} className={`block ${className}`}>
    <span className="font-sans-main uppercase tracking-widest block mb-2 text-[12px] font-semibold text-ink-mute">{label}</span>
    {children}
  </div>
);

/**
 * `font="sans"` is for words someone reads as a sentence (a task's title): the mono face gives every space a full
 * character's width, which pulls the words of a title far apart.
 */
export const TextInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { font?: 'mono' | 'sans' }>(({ font = 'mono', className = '', ...props }, ref) => (
  <input ref={ref} {...props} className={`${FIELD_BOX} rounded-full ${font === 'sans' ? 'font-sans-main' : 'font-mono-main'} px-5 py-3 text-[16px] ${className}`} />
));
TextInput.displayName = 'TextInput';

type FieldProps = React.ComponentProps<typeof TextInput>;

/** A short code typed to get in: large, centred, spaced out. The screens say the box around it. */
export const CodeInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className = '', ...props }, ref) => (
  <input ref={ref} {...props} className={`w-full text-center font-mono-main text-3xl font-black outline-none rounded-box focus:border-ink ${className}`} />
));
CodeInput.displayName = 'CodeInput';

/**
 * A number typed on any keyboard: Arabic and Persian digits are taken as they are typed and turned into plain ones. Not
 * `type="number"`, which empties itself at an Arabic digit.
 */
export const NumberInput = React.forwardRef<HTMLInputElement, Omit<FieldProps, 'type' | 'inputMode'>>(({ onChange, ...props }, ref) => (
  <TextInput
    ref={ref} {...props} type="text" inputMode="decimal" autoComplete="off"
    onChange={(e) => { const plain = toNumberText(e.target.value); if (plain !== e.target.value) e.target.value = plain; onChange?.(e); }}
  />
));
NumberInput.displayName = 'NumberInput';

/**
 * A title that is written on one line but shown whole: it grows downwards as far as it needs. Enter is `onEnter`,
 * not a new line.
 */
export const TitleInput: React.FC<Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & { value: string; onChange: (value: string) => void; onEnter?: () => void }> = ({ value, onChange, onEnter, className = '', ...props }) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    // The border is outside scrollHeight.
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [value]);
  return (
    <textarea
      {...props}
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\n+/g, ' '))}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter?.(); } }}
      className={`${FIELD_BOX} rounded-[26px] block font-sans-main px-5 py-3 text-[16px] leading-relaxed resize-none overflow-hidden ${className}`}
    />
  );
};

export const TextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement> & { font?: 'mono' | 'sans' }> = ({ font = 'mono', className = '', ...props }) => (
  <textarea {...props} className={`${FIELD_BOX} ${font === 'sans' ? 'font-sans-main' : 'font-mono-main'} rounded-[22px] px-5 py-3 text-[16px] leading-relaxed resize-y min-h-[120px] ${className}`} />
);

/** A row of buttons to pick one value from; they share space like every button row. `colors` dresses a chosen one. */
export function ChooseRow<T extends string>({ options, value, onChange, disabled = false, colors }: {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  colors?: Partial<Record<T, string>>;
}) {
  return (
    <div className="spring-group flex flex-wrap gap-2">
      {options.map((o) => (
        <Button key={o.value} size="sm" tone={o.value === value ? 'ink' : 'outline'} disabled={disabled} onClick={() => onChange(o.value)}
          className={o.value === value ? colors?.[o.value] ?? '' : ''}>{o.label}</Button>
      ))}
    </div>
  );
}
