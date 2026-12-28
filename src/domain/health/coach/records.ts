/** Each day put together from where its figures are kept. */
import type { Records } from '@/domain/health/coach/types';
import { asleepOn, mainNight } from '@/domain/health/body';
import { dayOf, kcalOf } from '@/domain/health/log';
import type { MonthLog } from '@/domain/health/types';
import type { Watch } from '@/domain/health/watch';

export interface Sources {
  months: readonly MonthLog[];
  watch: Watch | null;
  /** By `toDateString()`, as Water and Focus keep their days. */
  water: Readonly<Record<string, number>>;
  focus: Readonly<Record<string, { minutes: number }>>;
  today: string;
  /** Today's glasses, which are not in the history yet. */
  glasses: number;
}

const stored = (day: string): string => new Date(`${day}T12:00:00`).toDateString();

export function recordsOf({ months, watch, water, focus, today, glasses }: Sources): Records {
  return (day) => {
    const { items } = dayOf(months.find((month) => month[day]) ?? {}, day);
    const night = mainNight(watch, day);
    const start = night ? new Date(night.start) : null;
    return {
      day,
      eaten: kcalOf(items),
      meals: new Set(items.map((item) => item.meal)).size,
      asleep: asleepOn(watch, day),
      bed: start ? start.getHours() + start.getMinutes() / 60 : null,
      steps: watch?.days[day]?.steps ?? 0,
      glasses: day === today ? glasses : water[stored(day)] ?? 0,
      focus: focus[stored(day)]?.minutes ?? 0,
    };
  };
}
