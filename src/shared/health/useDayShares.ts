import { useMemo } from 'react';
import { useBlocks } from '@/data/useBlocks';
import { useGoals, useHealthDay, useWatch } from '@/data/useHealth';
import { usePrayer } from '@/data/usePrayer';
import { useFoodDay } from '@/data/useFoodDay';
import { useFasting } from '@/data/useWaterTally';
import { asleepOn, dayShares } from '@/domain/health/body';
import { stateFor } from '@/domain/health/advice';
import { dayContext } from '@/domain/health/context';
import { recoveryOf } from '@/domain/health/recovery';
import { fajrDay } from '@/domain/bodyDay';
import { dateKey, kcalOf, shiftDay } from '@/domain/health/log';
import { nightOf } from '@/domain/health/reading';
import { useWaterGoal } from '@/data/useWaterGoal';
import { waterPhase } from '@/domain/waterDay';

/**
 * How much of what today asks for is met, with the figures behind it. `glasses` is today's water, which the screen already
 * holds. `enabled: false` (a guest) neither listens nor reads.
 */
export function useDayShares(now: Date, glasses: number, enabled = true) {
  const [glassGoal] = useWaterGoal();
  // Sleep and steps turn at Fajr (domain/bodyDay); food has a day of its own, turning there too (domain/health/foodDay).
  const { times } = usePrayer();
  const today = dateKey(fajrDay(times, now));
  const food = useFoodDay(now);
  const health = useHealthDay(food.key, food.key, enabled);
  const watch = useWatch(enabled);
  const goals = useGoals(enabled);
  const eaten = kcalOf(health.log.items);
  const asleep = asleepOn(watch, today);
  const steps = watch?.days[today]?.steps ?? 0;
  // The same figures give the same picture, so a turn of the clock redraws none of it.
  const figures = [eaten, health.budget, asleep, steps, glasses, goals.steps, goals.sleep, glassGoal] as const;
  const shares = useMemo(() => dayShares({ eaten, budget: health.budget, asleep, sleepGoal: goals.sleep, steps, stepGoal: goals.steps, glasses, glassGoal }), figures);
  const { calendar } = useBlocks(enabled);
  // The water day already knows a fast: shut for it by day, open and counted on the fasted day through the night.
  const [fasting] = useFasting();
  const phase = waterPhase('owner', times, fasting, now);
  const fast = phase.fasting ? 'day' as const : phase.open && phase.late ? 'night' as const : undefined;
  const tip = stateFor({
    asleep, sleepGoal: goals.sleep, steps, stepGoal: goals.steps, glasses, glassGoal,
    night: nightOf(watch, calendar.blocks, shiftDay(today, 1), undefined), ...dayContext(calendar.blocks, now), worn: recoveryOf(watch, today)?.level === 'tired', fast,
  }, now);
  return { today, food, health, watch, goals, eaten, asleep, steps, shares, figures, tip };
}
