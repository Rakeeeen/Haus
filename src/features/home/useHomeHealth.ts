import { useMemo } from 'react';
import { dayFill } from '@/domain/health/body';
import { rhythmOf } from '@/domain/health/pulse';
import { useDayShares } from '@/shared/health/useDayShares';

const RESTING_BPM = 70;

/** Home's health card: what is left of today's calories, and the heart as the Health page draws it. A guest has none. */
export function useHomeHealth(isOwner: boolean, now: Date, glasses: number) {
  const { health, watch, eaten, shares, advice } = useDayShares(now, glasses, isOwner);
  // Once a minute: the same array between, so the beat isn't restarted.
  const minute = Math.floor(now.getTime() / 60_000);
  const rates = useMemo(() => rhythmOf(watch, now)?.rates ?? [RESTING_BPM], [watch, minute]);
  return { rates, tip: advice.state, fill: dayFill(shares), shares, left: health.budget - eaten };
}

export type HomeHealth = ReturnType<typeof useHomeHealth>;
