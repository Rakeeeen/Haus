/** What a short night has cost him, from his own days: told only where there are enough of each and the gap is real. */
import type { DayRecord, Records } from '@/domain/health/coach/types';
import { shiftDay } from '@/domain/health/log';

const DAYS = 45;
const NEEDED = 4;
const SHORT_BY = 60;
/** A gap smaller than this share is chance. */
const REAL = 0.15;

type Measure = 'eaten' | 'steps' | 'focus';
export interface Pattern { measure: Measure; afterShort: number; afterFull: number }

const mean = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length;

export function sleepPatterns(records: Records, sleepGoal: number, today: string): Pattern[] {
  const days = Array.from({ length: DAYS }, (_, i) => records(shiftDay(today, -i - 1))).filter((d) => d.asleep > 0);
  const short = days.filter((d) => d.asleep < sleepGoal - SHORT_BY);
  const full = days.filter((d) => d.asleep >= sleepGoal - SHORT_BY);
  const of = (list: DayRecord[], measure: Measure) => list.map((d) => d[measure]).filter(Boolean);
  return (['eaten', 'focus', 'steps'] as const).flatMap((measure): Pattern[] => {
    const [a, b] = [of(short, measure), of(full, measure)];
    if (a.length < NEEDED || b.length < NEEDED) return [];
    const [afterShort, afterFull] = [Math.round(mean(a)), Math.round(mean(b))];
    return Math.abs(afterShort - afterFull) >= afterFull * REAL ? [{ measure, afterShort, afterFull }] : [];
  }).slice(0, 2);
}
