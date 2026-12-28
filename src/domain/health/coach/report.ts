/** The seven days before today, each of four things scored out of 100 against his own goals, beside the seven before. */
import type { Context, DayRecord, Pillar, Records } from '@/domain/health/coach/types';
import { shiftDay } from '@/domain/health/log';

/** A night that began this long after he meant to is a late one, in hours. */
const LATE_BY = 1;
/** Food this far over the calories still counts as within them. */
const NEAR = 1.1;

const mean = (values: number[]): number => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const part = (value: number, of: number): number => (of > 0 ? Math.min(1, value / of) : 0);
/** Hours past `from`, on a clock: 1 at night is 4 past 9 in the evening. */
const after = (hour: number, from: number): number => ((hour - from + 36) % 24) - 12;

export interface PillarReport {
  id: Pillar;
  /** Out of 100; null where nothing was counted. */
  score: number | null;
  /** Against the week before; null where either week is empty. */
  change: number | null;
  /** The week's average: minutes, steps, calories or glasses. */
  average: number;
  /** Nights that began late, days the steps were met, or days within the calories. */
  count: number;
  /** Days that have something counted. */
  days: number;
}

type Read = Omit<PillarReport, 'id' | 'change'>;

const scored = (values: number[], goal: number, count: number): Read => {
  const had = values.filter(Boolean);
  return { score: had.length ? Math.round(mean(had.map((value) => part(value, goal))) * 100) : null, average: Math.round(mean(had)), count, days: had.length };
};

const READ: { [id in Pillar]: (week: DayRecord[], context: Context) => Read } = {
  sleep: (week, { goals, bedAt }) => scored(week.map((d) => d.asleep), goals.sleep, week.filter((d) => d.bed !== null && after(d.bed, bedAt) >= LATE_BY).length),
  move: (week, { goals }) => scored(week.map((d) => d.steps), goals.steps, week.filter((d) => d.steps >= goals.steps).length),
  water: (week, { goals }) => scored(week.map((d) => d.glasses), goals.glasses, week.filter((d) => d.glasses >= goals.glasses).length),
  // Half for writing it, half for keeping within it: a day not written is not a day within.
  food: (week, { goals }) => {
    const written = week.filter((d) => d.eaten > 0);
    const within = written.filter((d) => d.eaten <= goals.budget * NEAR).length;
    return { score: written.length ? Math.round(((written.length + within) / 14) * 100) : null, average: Math.round(mean(written.map((d) => d.eaten))), count: within, days: written.length };
  },
};

export interface Report {
  score: number | null;
  change: number | null;
  pillars: PillarReport[];
  /** The one furthest from where it should be. */
  weakest: Pillar | null;
}

const PILLARS: Pillar[] = ['sleep', 'move', 'food', 'water'];
const weekEnding = (records: Records, today: string): DayRecord[] => Array.from({ length: 7 }, (_, i) => records(shiftDay(today, i - 7)));
const overall = (scores: (number | null)[]): number | null => {
  const had = scores.filter((score): score is number => score !== null);
  return had.length ? Math.round(mean(had)) : null;
};
const difference = (now: number | null, then: number | null): number | null => (now === null || then === null ? null : now - then);

export function weekReport(records: Records, context: Context, today: string): Report {
  const week = weekEnding(records, today);
  const before = weekEnding(records, shiftDay(today, -7));
  const pillars = PILLARS.map((id) => {
    const read = READ[id](week, context);
    return { id, ...read, change: difference(read.score, READ[id](before, context).score) };
  });
  const score = overall(pillars.map((p) => p.score));
  const scoredOnes = pillars.filter((p) => p.score !== null).sort((a, b) => a.score! - b.score!);
  return { score, change: difference(score, overall(PILLARS.map((id) => READ[id](before, context).score))), pillars, weakest: scoredOnes[0]?.score! < 90 ? scoredOnes[0].id : null };
}
