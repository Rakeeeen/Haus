import { todayKey } from '@/domain/health/log';
import type { Night, Watch } from '@/domain/health/watch';

export const ORGANS = ['food', 'sleep', 'move', 'water'] as const;
export type Organ = (typeof ORGANS)[number];

const share = (value: number, of: number): number => (of > 0 ? Math.max(0, Math.min(1, value / of)) : 0);

/** Food fills up to his calories, and empties again past them. */
export const foodShare = (eaten: number, budget: number): number => (eaten <= budget ? share(eaten, budget) : share(2 * budget - eaten, budget));

/** How much of each thing the day asked for is met, 0 to 1. */
export function dayShares({ eaten, budget, asleep, sleepGoal, steps, stepGoal, glasses, glassGoal }: {
  eaten: number; budget: number; asleep: number; sleepGoal: number; steps: number; stepGoal: number; glasses: number; glassGoal: number;
}): Record<Organ, number> {
  return { food: foodShare(eaten, budget), sleep: share(asleep, sleepGoal), move: share(steps, stepGoal), water: share(glasses, glassGoal) };
}

/** A kilo of body fat holds about 7,700 calories: what a gap between burnt and eaten comes to, in grams. */
/** The waist to stay under: half of his height, the line health services draw. */
export const waistLimit = (heightCm: number): number => Math.round(heightCm / 2);

export const fatGrams = (burnt: number, eaten: number): number => Math.round((burnt - eaten) / 7.7);

/** The whole day as one figure, 0 to 1: the four, weighed alike. */
export const dayFill = (shares: Record<Organ, number>): number => ORGANS.reduce((sum, organ) => sum + shares[organ], 0) / ORGANS.length;

/** The sleep that ended on `day` (the day rolls at 04:00): the night, and any nap after it. */
const nightsOf = (watch: Watch | null, day: string): Night[] => (watch?.nights ?? []).filter((night) => todayKey(new Date(night.end)) === day);
export const asleepOn = (watch: Watch | null, day: string): number => nightsOf(watch, day).reduce((sum, night) => sum + night.asleep, 0);

/** The longest sleep of a day: the one its stages are shown for. */
export const mainNight = (watch: Watch | null, day: string): Night | undefined => [...nightsOf(watch, day)].sort((a, b) => b.asleep - a.asleep)[0];

/** Seconds between two beats; a rate that can't be a heart's is held to one that can. */
export const beatSeconds = (bpm: number): number => 60 / Math.min(180, Math.max(40, bpm));

export const hoursAndMinutes = (minutes: number): { h: number; m: number } => ({ h: Math.floor(minutes / 60), m: Math.round(minutes % 60) });

