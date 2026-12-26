import { shiftDay } from '@/domain/health/log';

/**
 * The seven days before today in five figures, and the one thing to change in the next seven: the furthest from where it
 * should be. Only one, so that it is done.
 */
export type Habit = 'log' | 'food' | 'sleep' | 'steps' | 'water';

export interface DayFacts { eaten: number; asleep: number; steps: number; glasses: number }
export interface Goals { budget: number; sleep: number; steps: number; glasses: number }
export interface HabitWeek {
  habit: Habit;
  /** The average over the days that have it (for `log` and `food`, a count of days). */
  value: number;
  /** How near the week was, 0 to 1. */
  share: number;
  days: number;
}

/** Near enough: a habit this close is left alone. */
const FINE = 0.9;

const average = (values: number[]): number => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const measured = (habit: Habit, values: number[], goal: number): HabitWeek | null => {
  const had = values.filter(Boolean);
  if (!had.length) return null;
  const value = Math.round(average(had));
  return { habit, value, share: Math.min(1, value / goal), days: had.length };
};

export function weekReview(facts: (day: string) => DayFacts, goals: Goals, today: string): { habits: HabitWeek[]; focus: Habit | null } {
  const week = Array.from({ length: 7 }, (_, i) => facts(shiftDay(today, i - 7)));
  const logged = week.filter((day) => day.eaten > 0);
  const within = logged.filter((day) => day.eaten <= goals.budget).length;
  const habits = [
    { habit: 'log' as const, value: logged.length, share: logged.length / 7, days: 7 },
    logged.length ? { habit: 'food' as const, value: within, share: within / logged.length, days: logged.length } : null,
    measured('sleep', week.map((d) => d.asleep), goals.sleep),
    measured('steps', week.map((d) => d.steps), goals.steps),
    measured('water', week.map((d) => d.glasses), goals.glasses),
  ].filter((habit): habit is HabitWeek => habit !== null);
  const worst = [...habits].sort((a, b) => a.share - b.share)[0];
  return { habits, focus: worst && worst.share < FINE ? worst.habit : null };
}
