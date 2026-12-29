import rules from '@/constants/dayRules.json';
import { startOfWeek } from '@/domain/day';
import { getDayMoments, type PrayerTimes } from '@/domain/devotion/prayer';

/** Glasses a day, until a person sets their own (`water_goal`). Claude's reading of Haus takes both the same way (mcp/src/report.js). */
export const DEFAULT_WATER_GOAL: number = rules.waterGoal;
export const WATER_GOAL_KEY = 'water_goal';
export const WATER_GOAL_RANGE = { min: 4, max: 24 };

/** `saved` as a goal: a whole number of glasses in range, else the default. */
export const waterGoalOf = (saved: unknown): number =>
  (Number.isInteger(saved) && (saved as number) >= WATER_GOAL_RANGE.min && (saved as number) <= WATER_GOAL_RANGE.max ? (saved as number) : DEFAULT_WATER_GOAL);

/**
 * Water closes at Maghrib: the day's tally is archived into `hydration_history` and the live
 * counter is zeroed (see DailyResetManager). A glass drunk after that still belongs to the day
 * that just closed — these two functions put it there.
 */

/**
 * The `hydration_history` key of the day the Maghrib reset closes out: today's date from Maghrib
 * until midnight, yesterday's from midnight until the next Maghrib. Same rule as DailyResetManager.
 */
export function archivedDayKey(times: PrayerTimes | undefined, now: Date = new Date()): string {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getTime() < getDayMoments(times, now).maghrib) day.setDate(day.getDate() - 1);
  return day.toDateString();
}

export interface WaterTally {
  glasses: number;
  history: Record<string, number>;
}

/** The history with `glasses` more (or fewer) on the day `dayKey`. */
export const addToDay = (history: Readonly<Record<string, number>>, dayKey: string, glasses: number): Record<string, number> =>
  ({ ...history, [dayKey]: Math.max(0, (history[dayKey] || 0) + glasses) });

/**
 * Adds one glass to the closed day `dayKey`. If the Maghrib reset hasn't run for that day yet
 * (`lastResetDate` is behind), the glass goes on the live counter instead — the reset archives
 * that counter by overwriting the day's history entry, so a glass written there first would be lost.
 */
export function applyLateGlass(tally: WaterTally, lastResetDate: string, dayKey: string): WaterTally {
  if (lastResetDate !== dayKey) return { ...tally, glasses: tally.glasses + 1 };
  return { ...tally, history: addToDay(tally.history, dayKey, 1) };
}

export interface WaterDay {
  /** The day's key in the water history (`toDateString()`). */
  key: string;
  date: Date;
  glasses: number;
  /** The day still being drunk (or just closed). */
  current: boolean;
  /** A day of this week not reached yet. */
  ahead: boolean;
}

/**
 * The current water day's week, Saturday to Friday (the same week the analytics chart shows): each day keeps its place, the
 * days ahead are empty, and a new Saturday starts a bare week. The current day's count is the live one.
 */
export function waterWeek(history: Readonly<Record<string, number>>, currentKey: string, currentGlasses: number): WaterDay[] {
  const today = new Date(currentKey);
  const saturday = startOfWeek(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() + i);
    const key = date.toDateString();
    const current = key === currentKey;
    const ahead = date.getTime() > today.getTime();
    return { key, date, current, ahead, glasses: current ? currentGlasses : ahead ? 0 : history[key] || 0 };
  });
}
