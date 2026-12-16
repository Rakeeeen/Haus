/**
 * Growth: how a daily habit (water's glasses, focus's minutes) has been going, and where tomorrow should take it.
 *
 * The chart runs over the calendar's own period: this week Saturday to Friday, this month from its first, this year from
 * January. Each finished day (or month) shows faintly, and over them the trend: a short running average that smooths a day's
 * ups and downs into the line of where it is heading. The line ends at "tomorrow": an aim a step past the better of today and
 * the last few days, so the arrow keeps climbing until the goal. Pure: `now` is a parameter.
 */
import { byLang, tr } from '@/lib/i18n';

export type GrowthView = 'week' | 'month' | 'year';
/** Where a point stands against today: done, today, tomorrow (the aim), or still to come after it. */
export type GrowthWhen = 'past' | 'today' | 'tomorrow' | 'later';

export interface GrowthPoint {
  label: string;
  /** A day's one-letter name, where a phone has no room for the names (Arabic only). */
  letter?: string;
  /** What was done (none yet for tomorrow and later), and the trend's height there (tomorrow's: its aim). */
  value: number;
  trend: number;
  when: GrowthWhen;
}

export interface Growth {
  points: GrowthPoint[];
  yesterday: number;
  today: number;
  /** The aim for tomorrow. */
  tomorrow: number;
}

const WEEK_DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;
/** Saturday to Friday, each as one letter: where a phone has no room for the names. */
export const WEEK_DAY_LETTERS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] as const;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
/** How many points the trend averages over, by view. */
const SMOOTHING: Record<GrowthView, number> = { week: 3, month: 7, year: 3 };

const mean = (values: readonly number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const startOfDay = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate());
const addDays = (day: Date, n: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + n);
/** Saturday is 0, as the week runs here. */
const weekIndex = (day: Date) => (day.getDay() + 1) % 7;

/**
 * The aim after `recent` (oldest first, the last being the latest): the whole `step` at least half a step above the better of
 * the latest and the recent average (so it never reads the same as today once rounded), and never past the goal.
 */
export function nextAim(recent: readonly number[], goal: number, step: number): number {
  const latest = recent[recent.length - 1] ?? 0;
  const best = Math.max(latest, mean(recent.slice(-3)));
  return Math.min(goal, Math.ceil((best + step / 2) / step - 1e-9) * step);
}

const whenOf = (order: number): GrowthWhen => (order < 0 ? 'past' : order === 0 ? 'today' : order === 1 ? 'tomorrow' : 'later');

/**
 * The growth to chart for `view`, over the calendar's period (this week, month or year, by day or by month), with one more
 * point when today ends it, so tomorrow always has its place. `history` holds finished days by `toDateString()`; `todayValue` is
 * today's live value, added to whatever today already has in it. `step` is one step up (a glass, half an hour), `goal` the
 * day's goal. A year's months are each one's daily average.
 */
export function buildGrowth(
  history: Readonly<Record<string, number>>,
  todayValue: number,
  view: GrowthView,
  { goal, step }: { goal: number; step: number },
  now: Date = new Date(),
): Growth {
  const today = startOfDay(now);
  const valueOn = (day: Date) => (history[day.toDateString()] || 0) + (day.getTime() === today.getTime() ? todayValue : 0);
  const lastDays = (day: Date, count: number) => Array.from({ length: count }, (_, k) => valueOn(addDays(day, k - count + 1)));
  const summary = { yesterday: valueOn(addDays(today, -1)), today: valueOn(today), tomorrow: nextAim(lastDays(today, 7), goal, step) };
  return { points: view === 'year' ? yearPoints(today, valueOn, goal, step) : dayPoints(view, today, valueOn, summary.tomorrow), ...summary };
}

/** This week or month day by day: what each finished day held and its trend, then tomorrow's aim, then the days still to come. */
function dayPoints(view: 'week' | 'month', today: Date, valueOn: (day: Date) => number, aim: number): GrowthPoint[] {
  const first = view === 'week' ? addDays(today, -weekIndex(today)) : new Date(today.getFullYear(), today.getMonth(), 1);
  const length = view === 'week' ? 7 : new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const todayAt = Math.round((today.getTime() - first.getTime()) / 86_400_000);
  const span = SMOOTHING[view];
  return Array.from({ length: Math.max(length, todayAt + 2) }, (_, i) => {
    const day = addDays(first, i);
    const when = whenOf(i - todayAt);
    const done = when === 'past' || when === 'today';
    const trend = done ? mean(Array.from({ length: span }, (_, k) => valueOn(addDays(day, -k)))) : when === 'tomorrow' ? aim : 0;
    return {
      label: view === 'week' ? tr(WEEK_DAYS[weekIndex(day)]) : String(day.getDate()),
      letter: view === 'week' ? byLang<string | undefined>(undefined, WEEK_DAY_LETTERS[weekIndex(day)]) : undefined,
      value: done ? valueOn(day) : 0,
      trend,
      when,
    };
  });
}

/** This year month by month (each one's daily average so far), then next month's aim, then the months still to come. */
function yearPoints(today: Date, valueOn: (day: Date) => number, goal: number, step: number): GrowthPoint[] {
  const average = (year: number, month: number) => {
    const days = year === today.getFullYear() && month === today.getMonth() ? today.getDate() : new Date(year, month + 1, 0).getDate();
    return mean(Array.from({ length: days }, (_, d) => valueOn(new Date(year, month, d + 1))));
  };
  const monthsSoFar = (end: number, count: number) => Array.from({ length: count }, (_, k) => {
    const m = new Date(today.getFullYear(), end - k, 1);
    return average(m.getFullYear(), m.getMonth());
  }).reverse();
  const todayAt = today.getMonth();
  return Array.from({ length: Math.max(12, todayAt + 2) }, (_, i) => {
    const when = whenOf(i - todayAt);
    const done = when === 'past' || when === 'today';
    return {
      label: tr(MONTH_NAMES[i % 12]),
      value: done ? average(today.getFullYear(), i) : 0,
      trend: done ? mean(monthsSoFar(i, SMOOTHING.year)) : when === 'tomorrow' ? nextAim(monthsSoFar(todayAt, 3), goal, step / 2) : 0,
      when,
    };
  });
}
