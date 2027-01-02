import React from 'react';
import { locale } from '@/lib/lang';

/** A figure over the last days, a bar to each, the latest last: its number on top, the day under it. */
export const DayBars: React.FC<{ days: ReadonlyArray<{ day: Date; value: number }>; label: string; say?: (value: number) => string }> = ({
  days, label, say = String,
}) => {
  const most = Math.max(1, ...days.map((d) => d.value));
  return (
    <ol aria-label={label} className="flex items-end gap-0.5 sm:gap-2">
      {days.map(({ day, value }) => (
        <li key={day.getTime()} className="flex-1 min-w-0 flex flex-col items-center gap-2" data-tip={`${day.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'short' })}: ${say(value)}`}>
          <span className="font-mono-main text-[12px] text-ink-mute tabular-nums">{value || ''}</span>
          <span className="w-full h-24 flex items-end rounded-[4px] bg-ink/6 overflow-hidden">
            <span className="w-full bg-[var(--sepia-mark)]" style={{ height: `${(value / most) * 100}%` }} />
          </span>
          <span className="font-mono-main text-[12px] text-ink-mute tabular-nums">{day.getDate()}</span>
        </li>
      ))}
    </ol>
  );
};
