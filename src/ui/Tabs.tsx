import { motion } from 'framer-motion';
import { SPRING } from '@/ui/springPose';

/**
 * The system's tab / period switcher: plain mono labels, the current one in full ink with a
 * line under it that slides to the next. No boxes. `layoutId` must be unique per switcher
 * on screen so the line only travels within its own.
 */
export function Tabs<T extends string>({ options, value, onChange, layoutId, ruled = false, className = '' }: {
  /** `badge`: how many things wait behind that tab; nothing is drawn for 0. */
  options: ReadonlyArray<{ value: T; label?: string; badge?: number }>;
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  /** A hairline runs along the bottom, with the sliding line sitting on it. */
  ruled?: boolean;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      // Sideways only: a box that scrolls one way scrolls the other too as soon as anything sticks out of it, so the
      // hairline is drawn inside the row and the sliding line stands on it, not below.
      className={`flex items-center gap-6 sm:gap-8 overflow-x-auto overflow-y-hidden ${ruled ? 'shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--ink)_12%,transparent)]' : ''} ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`relative shrink-0 pb-2.5 font-mono-main text-[10px] uppercase tracking-[0.2em] font-bold cursor-pointer transition-colors duration-200 hover:text-ink ${active ? 'text-ink' : 'text-ink-mute'}`}
          >
            {o.label ?? o.value}
            {!!o.badge && (
              <span className="ms-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-sepia px-1 text-[10px] tracking-normal tabular-nums text-white">
                {o.badge}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute start-0 end-0 bottom-0 h-0.5 bg-ink"
                transition={SPRING}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
