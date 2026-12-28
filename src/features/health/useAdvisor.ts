import { useBlocks } from '@/data/useBlocks';
import { useBodyRecords, useFocusHistory, useGoals, useHealthDay, useLogMonth, useWatch, useWaterHistory } from '@/data/useHealth';
import { usePrayer } from '@/data/usePrayer';
import { useWaterTally } from '@/data/useWaterTally';
import { sleepPatterns } from '@/domain/health/coach/patterns';
import { isKept, planFor, yesterdayKept } from '@/domain/health/coach/plan';
import { recordsOf } from '@/domain/health/coach/records';
import { weekReport } from '@/domain/health/coach/report';
import type { Context } from '@/domain/health/coach/types';
import { dayContext } from '@/domain/health/context';
import { daysBetween } from '@/domain/health/days';
import { realBurn } from '@/domain/health/energy';
import { shiftDay } from '@/domain/health/log';
import { nightOf } from '@/domain/health/reading';
import { recoveryOf } from '@/domain/health/recovery';
import { nextStepGoal } from '@/domain/health/stepGoal';
import { WATER_GOAL } from '@/domain/water';
import { useNow } from '@/ui/useNow';

/** Everything Haus knows about him, made into how the week went, what to do today and whether yesterday's was done. */
export function useAdvisor(today: string) {
  const now = useNow();
  const health = useHealthDay(today, today);
  // The patterns and the burn reach further back than the two months a day is read with.
  const earlier = useLogMonth(shiftDay(`${shiftDay(`${today.slice(0, 7)}-01`, -1).slice(0, 7)}-01`, -1));
  const watch = useWatch();
  const goals = useGoals();
  const water = useWaterHistory();
  const focus = useFocusHistory();
  const { times } = usePrayer();
  const tally = useWaterTally('owner', times, now);
  const { weights } = useBodyRecords();
  const { calendar } = useBlocks(true);
  const records = recordsOf({ months: [...health.months, earlier], watch, water, focus, today, glasses: tally.shown });
  const recovery = recoveryOf(watch, today);
  const lastWeighed = weights[weights.length - 1]?.date;
  const { coming, studyUntil, examDays } = dayContext(calendar.blocks, now);
  const context: Context = {
    goals: { budget: health.budget, sleep: goals.sleep, steps: goals.steps, glasses: WATER_GOAL },
    bedAt: nightOf(calendar.blocks, shiftDay(today, 1), undefined).start,
    tired: recovery?.level === 'tired',
    examDays,
    exam: coming,
    studyUntil,
    weighedAgo: lastWeighed ? daysBetween(lastWeighed, today) : null,
  };
  const report = weekReport(records, context, today);
  return {
    exam: examDays ? coming : undefined,
    report,
    recovery,
    plan: planFor(report, records(today), context).map((action) => ({ action, kept: isKept(action, records(today), null, context) })),
    yesterday: yesterdayKept(records, context, today),
    patterns: sleepPatterns(records, goals.sleep, today),
    burn: realBurn((day) => (health.done[day] ? records(day).eaten || undefined : undefined), weights, today),
    budget: health.budget,
    setBudget: health.setBudget,
    stepOffer: nextStepGoal((day) => records(day).steps, goals.steps, today),
    setSteps: goals.setSteps,
  };
}

