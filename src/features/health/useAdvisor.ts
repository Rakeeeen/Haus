import { useBodyRecords, useGoals, useHealthDay, useLogMonth, useWatch, useWaterHistory } from '@/data/useHealth';
import { asleepOn } from '@/domain/health/body';
import { realBurn } from '@/domain/health/energy';
import { kcalOn, shiftDay } from '@/domain/health/log';
import { recoveryOf } from '@/domain/health/recovery';
import { nextStepGoal } from '@/domain/health/stepGoal';
import { weekReview } from '@/domain/health/week';
import { WATER_GOAL } from '@/domain/water';
import { toStored } from '@/features/health/format';

/** What the figures add up to over days and weeks: how he has recovered, what he really burns, and the week. */
export function useAdvisor(today: string) {
  const health = useHealthDay(today, today);
  const watch = useWatch();
  const goals = useGoals();
  const water = useWaterHistory();
  const { weights } = useBodyRecords();
  // Two weighings a month apart can reach into the month before last.
  const earlier = useLogMonth(shiftDay(`${shiftDay(`${today.slice(0, 7)}-01`, -1).slice(0, 7)}-01`, -1));
  const eaten = (day: string) => kcalOn([...health.months, earlier], day);
  return {
    recovery: recoveryOf(watch, today),
    burn: realBurn((day) => (health.done[day] ? eaten(day) : undefined), weights, today),
    week: weekReview(
      (day) => ({ eaten: eaten(day), asleep: asleepOn(watch, day), steps: watch?.days[day]?.steps ?? 0, glasses: water[toStored(day)] ?? 0 }),
      { budget: health.budget, sleep: goals.sleep, steps: goals.steps, glasses: WATER_GOAL },
      today,
    ),
    budget: health.budget,
    setBudget: health.setBudget,
    stepOffer: nextStepGoal((day) => watch?.days[day]?.steps ?? 0, goals.steps, today),
    setSteps: goals.setSteps,
  };
}
