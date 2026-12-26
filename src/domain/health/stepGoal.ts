import { shiftDay } from '@/domain/health/log';

/**
 * A step goal that grows with him: met on most days of a week, it goes up a little; far out of reach, it comes down to a
 * step or two above what he does walk. Only offered: he presses it or he doesn't. Walking only, gently (his back).
 */
const STEP = 500;
const TOP = 10_000;
const BOTTOM = 3000;
/** Days the watch must have counted before the week says anything, and how many of them met make it time to go up. */
const COUNTED = 5;
const MET = 5;
const FAR = 0.6;

export interface StepOffer { goal: number; way: 'up' | 'down' }

export function nextStepGoal(steps: (day: string) => number, goal: number, today: string): StepOffer | null {
  const week = Array.from({ length: 7 }, (_, i) => steps(shiftDay(today, i - 7))).filter((n) => n > 0);
  if (week.length < COUNTED) return null;
  if (week.filter((n) => n >= goal).length >= MET) return goal < TOP ? { goal: Math.min(TOP, goal + STEP), way: 'up' } : null;
  const average = week.reduce((a, b) => a + b, 0) / week.length;
  if (average >= goal * FAR) return null;
  const reachable = Math.max(BOTTOM, Math.round(average / STEP) * STEP + 2 * STEP);
  return reachable < goal ? { goal: reachable, way: 'down' } : null;
}
