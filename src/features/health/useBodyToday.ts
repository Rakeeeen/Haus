import { createElement, useMemo } from 'react';
import { usePrayer } from '@/data/usePrayer';
import { useWaterTally } from '@/data/useWaterTally';
import { dayFill, type Organ } from '@/domain/health/body';
import { rhythmOf } from '@/domain/health/pulse';
import { WATER_GOAL } from '@/domain/water';
import type { OrganReading } from '@/features/health/components/stage/OrganNode';
import { Duration } from '@/features/health/Duration';
import { count, spoken } from '@/domain/health/words';
import { useDayShares } from '@/shared/health/useDayShares';
import { tr } from '@/lib/i18n';

const RESTING_BPM = 70;

/** Today as the picture draws it: how much of each thing is met, what each organ says, and what to do now. */
export function useBodyToday(now: Date) {
  const { times } = usePrayer();
  const water = useWaterTally('owner', times, now);
  const { today, health, watch, goals, eaten, asleep, shares, figures, steps, advice } = useDayShares(now, water.shown);
  const readings = useMemo((): Record<Organ, OrganReading> => ({
    food: { name: tr('Food'), figure: count(Math.abs(health.budget - eaten)), line: tr(eaten > health.budget ? 'calories over' : 'calories left') },
    sleep: { name: tr('Sleep'), figure: asleep ? createElement(Duration, { minutes: asleep, word: 'text-[14px]' }) : '—', line: tr('of {time}', { time: spoken(goals.sleep) }) },
    move: { name: tr('Movement'), figure: steps ? count(steps) : '—', line: tr('of {n} steps', { n: count(goals.steps) }) },
    water: { name: tr('Water'), figure: String(water.shown), line: tr('of {goal} glasses', { goal: WATER_GOAL }) },
  }), figures);
  // Worked out once a minute: the same array between, so the picture and the trace are not restarted.
  const minute = Math.floor(now.getTime() / 60_000);
  const rhythm = useMemo(() => rhythmOf(watch, now), [watch, minute]);
  const rates = useMemo(() => rhythm?.rates ?? [watch?.resting ?? RESTING_BPM], [rhythm, watch?.resting]);
  return {
    today, watch, shares, readings, rhythm, rates, advice,
    percent: Math.round(dayFill(shares) * 100),
  };
}
