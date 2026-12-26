import { plainName } from '@/domain/health/foods';
import { mealItems } from '@/domain/health/log';
import type { Entry, Meal, MonthLog } from '@/domain/health/types';

/** A meal is told from at least this many days of it, and a thing belongs to it if it was there on half of them. */
const DAYS_TO_TELL = 3;

/**
 * What this meal usually is: the things eaten at it on at least half of the days it was written, each as it was last eaten.
 * Today is left out. Empty until there are enough days to tell.
 */
export function usualMeal(months: readonly MonthLog[], meal: Meal, today: string): Entry[] {
  const days = months.flatMap((month) => Object.entries(month))
    .filter(([day, log]) => day < today && mealItems(log, meal).length > 0)
    .sort(([a], [b]) => b.localeCompare(a));
  if (days.length < DAYS_TO_TELL) return [];
  const seen = new Map<string, { latest: Entry; days: number }>();
  for (const [, log] of days) {
    const once = new Map(mealItems(log, meal).map((item) => [plainName(item.name), item]));
    for (const [name, item] of once) {
      const had = seen.get(name);
      seen.set(name, had ? { ...had, days: had.days + 1 } : { latest: item, days: 1 });
    }
  }
  return [...seen.values()].filter((thing) => thing.days * 2 >= days.length).map((thing) => thing.latest);
}
