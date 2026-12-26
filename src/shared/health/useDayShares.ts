import { useMemo } from 'react';
import { useBlocks } from '@/data/useBlocks';
import { useGoals, useHealthDay, useWatch } from '@/data/useHealth';
import { asleepOn, dayShares } from '@/domain/health/body';
import { adviceFor } from '@/domain/health/advice';
import { recoveryOf } from '@/domain/health/recovery';
import { kcalOf, shiftDay, todayKey } from '@/domain/health/log';
import { nightOf } from '@/domain/health/reading';
import { WATER_GOAL } from '@/domain/water';

/**
 * How much of what today asks for is met, with the figures behind it. `glasses` is today's water, which the screen already
 * holds. `enabled: false` (a guest) neither listens nor reads.
 */
export function useDayShares(now: Date, glasses: number, enabled = true) {
  const today = todayKey(now);
  const health = useHealthDay(today, today, enabled);
  const watch = useWatch(enabled);
  const goals = useGoals(enabled);
  const eaten = kcalOf(health.log.items);
  const asleep = asleepOn(watch, today);
  const steps = watch?.days[today]?.steps ?? 0;
  // The same figures give the same picture, so a turn of the clock redraws none of it.
  const figures = [eaten, health.budget, asleep, steps, glasses, goals.steps, goals.sleep] as const;
  const shares = useMemo(() => dayShares({ eaten, budget: health.budget, asleep, sleepGoal: goals.sleep, steps, stepGoal: goals.steps, glasses, glassGoal: WATER_GOAL }), figures);
  const { calendar } = useBlocks(enabled);
  const exam = calendar.blocks.find((block) => /امتحان|\bexam\b/i.test(block.title) && Date.parse(block.start) > now.getTime() && Date.parse(block.start) - now.getTime() < 36 * 3_600_000);
  const advice = adviceFor({
    eaten, budget: health.budget, asleep, sleepGoal: goals.sleep, steps, stepGoal: goals.steps, glasses, glassGoal: WATER_GOAL,
    night: nightOf(calendar.blocks, shiftDay(today, 1), undefined), exam: exam?.start, worn: recoveryOf(watch, today)?.level === 'tired',
  }, now);
  return { today, health, watch, goals, eaten, asleep, steps, shares, figures, advice };
}
