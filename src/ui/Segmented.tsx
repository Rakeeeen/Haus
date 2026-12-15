import { isRtl } from '@/lib/lang';

const ROW = 'grid grid-flow-col auto-cols-fr p-1';
const LABEL = 'font-sans-main font-bold uppercase tracking-wide py-2.5 text-[12px] text-center whitespace-nowrap';

/** The filled pill: the part of the filled copy that is left showing. */
const pillClip = (index: number, count: number) => {
  const edge = (parts: number) => `calc((100% - 0.5rem) * ${parts / count} + 0.25rem)`;
  return `inset(0.25rem ${edge(count - 1 - index)} 0.25rem ${edge(index)} round 9999px)`;
};

/**
 * A few joined options; a filled pill slides to the chosen one, and nothing else moves. The pill is a second, filled copy of
 * the row clipped to the choice, so a label changes colour exactly where the pill is. It eases to a stop without the system's
 * spring: a spring's overshoot carried the pill past the row's own edge on a long jump.
 */
export function Segmented<T extends string | number>({ options, value, onChange }: {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  const index = options.findIndex((o) => o.value === value);
  const rtl = isRtl();
  return (
    <div role="group" className="relative bg-ink/5 border border-ink/12 rounded-full">
      <div className={ROW}>
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`${LABEL} cursor-pointer rounded-full text-ink-mute hover:text-ink transition-colors`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {index >= 0 && (
        <div
          aria-hidden
          className={`${ROW} absolute inset-0 bg-ink text-paper pointer-events-none motion-reduce:!transition-none`}
          style={{ clipPath: pillClip(rtl ? options.length - 1 - index : index, options.length), transition: 'clip-path 0.35s cubic-bezier(0.23, 1, 0.32, 1)' }}
        >
          {options.map((o) => <span key={String(o.value)} className={LABEL}>{o.label}</span>)}
        </div>
      )}
    </div>
  );
}
