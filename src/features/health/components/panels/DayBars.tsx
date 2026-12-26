import React from 'react';
import { weekdayShort } from '@/features/health/format';
import { ListRow } from '@/ui/ListRow';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

const HEIGHT = 200;

export interface Bar {
  day: string; value: number;
  /** As it should be: drawn in purple. */
  good: boolean;
}

/**
 * Days as columns against a goal line, time running the way the page is read. With `onPick`, a column is pressed to show
 * that day, and the one shown stands out. A day of `today` is named so.
 */
export const DayBars: React.FC<{
  days: Bar[]; goal: number; goalName: string; today: string; format?: (value: number) => string; picked?: string; onPick?: (day: string) => void;
  /** What today's column is called, and whether the figures are whole phrases (a phone has no room for those). */
  todayName?: string; wordy?: boolean;
}> = ({ days, goal, goalName, today, format = (value) => value.toLocaleString('en-US'), picked, onPick, todayName = tr('Today'), wordy = false }) => {
  const top = Math.max(goal, ...days.map((d) => d.value)) * 1.08;
  const height = (value: number) => (value / top) * HEIGHT;
  // Too many columns (or too many words) to write a figure over each: the one pressed is said in the head above.
  const phone = useMediaQuery('(max-width: 639px)');
  const crowded = days.length > 10 || (wordy && phone);
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-x-0 border-t-2 border-dashed border-sepia-mark/60" style={{ top: 24 + HEIGHT - height(goal) }}>
        <span className="absolute end-0 -top-6 text-[14px] text-sepia-mark whitespace-nowrap">{goalName}</span>
      </div>
      <ol className="relative grid gap-1 sm:gap-3 pt-6" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {days.map(({ day, value, good }) => {
          const chosen = day === picked;
          // A phone's columns are too narrow for the days' names side by side: the date, and today still called today.
          const name = !crowded && day === today ? todayName : crowded || phone ? String(Number(day.slice(8))) : weekdayShort(day);
          return (
            <li key={day}>
              <ListRow onClick={onPick && (() => onPick(day))} aria-pressed={onPick ? chosen : undefined} aria-label={`${weekdayShort(day)} ${Number(day.slice(8))}: ${value ? format(value) : '—'}`}
                className={`!flex-col !gap-2 !px-0 !py-0 !rounded-box ${onPick ? '' : '!cursor-default hover:!bg-transparent'} ${chosen ? 'bg-ink/8' : ''}`}>
                <span className="flex flex-col justify-end items-center gap-1 w-full" style={{ height: HEIGHT }}>
                  {!crowded && <span className={`font-mono-main text-[14px] font-black whitespace-nowrap ${value ? '' : 'text-ink-faint'}`}>{value ? format(value) : '—'}</span>}
                  <span className="w-full max-w-14 rounded-t-[10px] rounded-b-[4px]" style={{ height: Math.max(4, height(value) - 24), background: !value ? 'color-mix(in srgb, var(--ink) 12%, transparent)' : good ? 'var(--sepia-mark)' : 'var(--ink)' }} />
                </span>
                <span className={`text-[14px] whitespace-nowrap ${chosen ? 'font-bold text-ink' : 'text-ink-mute'}`}>{name}</span>
              </ListRow>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
