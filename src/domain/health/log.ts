import { getLogicalDate } from '@/domain/day';
import { MEALS, type DayLog, type DoneDays, type Entry, type Meal, type MonthLog } from '@/domain/health/types';

const two = (n: number): string => String(n).padStart(2, '0');

export const dateKey = (date: Date): string => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
/** The day food eaten now belongs to. */
export const todayKey = (now: Date = new Date()): string => dateKey(getLogicalDate(now));

export function shiftDay(day: string, by: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return dateKey(new Date(year, month - 1, date + by, 12));
}

/** Where a day is saved: `dashboard/health_month_YYYY_MM`. */
export const monthKeyOf = (day: string): string => `health_month_${day.slice(0, 4)}_${day.slice(5, 7)}`;

const EMPTY_DAY: DayLog = { items: [] };
export const dayOf = (month: MonthLog, day: string): DayLog => month[day] ?? EMPTY_DAY;

export const kcalOf = (items: readonly Entry[]): number => Math.round(items.reduce((sum, item) => sum + item.kcal, 0));
/** What a day came to, wherever among the saved months it is. */
export const kcalOn = (months: readonly MonthLog[], day: string): number => kcalOf(dayOf(months.find((month) => month[day]) ?? {}, day).items);
export const mealItems = (day: DayLog, meal: Meal): Entry[] => day.items.filter((item) => item.meal === meal);
export const mealTotals = (day: DayLog): Record<Meal, number> =>
  Object.fromEntries(MEALS.map((meal) => [meal, kcalOf(mealItems(day, meal))])) as Record<Meal, number>;

/** The meal the hour is most likely at: what adding food starts on. */
export function mealAt(now: Date = new Date()): Meal {
  const hour = now.getHours();
  if (hour >= 4 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 19) return 'snacks';
  return 'dinner';
}

/** How much of it was eaten: grams, or pieces; null where neither was kept. */
export const amountOf = (entry: Entry): number | null => entry.grams ?? entry.servings ?? null;

/** The same food in another amount: its calories follow. An entry with no amount stays as it is. */
export function resized(entry: Entry, amount: number): Entry {
  const was = amountOf(entry);
  if (!was) return entry;
  const kcal = Math.round((entry.kcal * amount) / was);
  return entry.grams !== null ? { ...entry, grams: amount, kcal } : { ...entry, servings: amount, kcal };
}

const withDay = (month: MonthLog, day: string, change: (log: DayLog) => DayLog): MonthLog => ({ ...month, [day]: change(dayOf(month, day)) });

export const addEntries = (month: MonthLog, day: string, entries: readonly Entry[]): MonthLog =>
  withDay(month, day, (log) => ({ ...log, items: [...log.items, ...entries] }));

export const removeEntry = (month: MonthLog, day: string, id: string): MonthLog =>
  withDay(month, day, (log) => ({ ...log, items: log.items.filter((item) => item.id !== id) }));

export const replaceEntry = (month: MonthLog, day: string, entry: Entry): MonthLog =>
  withDay(month, day, (log) => ({ ...log, items: log.items.map((item) => (item.id === entry.id ? entry : item)) }));

/** One meal of another day, as new entries for this one. */
export const copiedMeal = (from: DayLog, meal: Meal, newId: () => string): Entry[] =>
  mealItems(from, meal).map((item) => ({ ...item, id: newId() }));

/**
 * Days in a row closed with "done logging", up to today. Today still open doesn't break it: the run is counted up to
 * yesterday until today is closed too.
 */
export function streakOf(done: DoneDays, today: string): number {
  let day = done[today] ? today : shiftDay(today, -1);
  let run = 0;
  while (done[day]) {
    run += 1;
    day = shiftDay(day, -1);
  }
  return run;
}
