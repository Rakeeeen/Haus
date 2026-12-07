import { useCallback, useMemo } from 'react';
import { LIBRARY, REFILL_AT } from '@/constants/drill/library';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useGoldPrices } from '@/data/useGoldPrices';
import { useWorkOptional } from '@/data/useWork';
import { drillDayKey } from '@/domain/drill/calendar';
import { addForecast, goldIdea, settleForecast, settleGold, settleList, setMiss, worstOfWeek, type GoldReading } from '@/domain/drill/forecast';
import { currentStep, planDay } from '@/domain/drill/plan';
import { drillStreak, isDrillDue } from '@/domain/drill/status';
import { finishStep, skipDay } from '@/domain/drill/session';
import { applyTarget } from '@/domain/drill/target';
import { answerReview, learnTool, newToolsLeft, reviewQuestion, reviewTool, todaysTool } from '@/domain/drill/tools';
import { asDrillState, EMPTY_DRILL, type DrillState, type Forecast, type MissReason, type StepId } from '@/domain/drill/types';

export interface ForecastEntry {
  text: string;
  p: number;
  due: string;
  gold?: Forecast['gold'];
}

/**
 * The morning session's state (`dashboard/morning_drill`) and today's place in it. His tasks and projects come from the work
 * data, read only; the gold price from Finance's stored prices, read only. Gold forecasts whose day has come are settled
 * from that price in what the session shows, and kept with the next write. Every write is `prev => next`, so a step
 * finished on two devices counts once.
 */
export function useMorningDrill(now: Date = new Date()) {
  const [stored, setStored, ready] = useFirebaseSync<DrillState>('morning_drill', EMPTY_DRILL);
  const work = useWorkOptional();
  const prices = useGoldPrices();
  const day = drillDayKey(now);
  const price21 = prices?.price21;
  const fetchedAt = prices?.fetchedAt;
  const gold = useMemo<GoldReading | null>(
    () => (price21 && fetchedAt ? { price21, day: drillDayKey(new Date(fetchedAt)) } : null), [price21, fetchedAt]);
  const state = useMemo(() => settleGold(asDrillState(stored), gold, day), [stored, gold, day]);
  const tasks = useMemo(() => work?.tasks ?? [], [work?.tasks]);
  const projects = useMemo(() => work?.projects ?? [], [work?.projects]);

  const plan = useMemo(() => {
    const today = todaysTool(state, LIBRARY, day);
    const review = reviewTool(state, LIBRARY, day, today?.tool.id);
    return {
      steps: planDay(state, LIBRARY, day),
      step: currentStep(state, LIBRARY, day),
      today,
      review: review ? { tool: review, question: reviewQuestion(review, state, LIBRARY, day) } : null,
      target: today ? applyTarget(today.tool, tasks, projects, day) : null,
      gold: gold ? goldIdea(gold, day) : null,
      toSettle: settleList(state, day),
      worst: worstOfWeek(state, day),
    };
  }, [state, day, tasks, projects, gold]);

  const write = useCallback(
    (change: (s: DrillState) => DrillState) => setStored((prev) => change(settleGold(asDrillState(prev), gold, day))), [setStored, gold, day]);
  /** A step done, with whatever it changes, in one write. */
  const finish = useCallback((step: StepId, change: (s: DrillState) => DrillState = (s) => s) => {
    write((s) => finishStep(change(s), LIBRARY, day, step));
  }, [write, day]);

  const actions = useMemo(() => ({
    learned: (toolId: string) => finish('learn', (s) => learnTool(s, toolId, day)),
    applied: () => finish('apply'),
    reviewed: (toolId: string, right: boolean) => finish('review', (s) => answerReview(s, toolId, right, day)),
    forecast: (f: ForecastEntry) => finish('forecast', (s) => addForecast(s, f, day)),
    passForecast: () => finish('forecast'),
    settle: (id: string, happened: boolean) => write((s) => settleForecast(s, id, happened, day)),
    settled: () => finish('settle'),
    weekly: (id: string | null, miss: MissReason | null) => finish('weekly', (s) => (id && miss ? setMiss(s, id, miss) : s)),
    skip: () => write((s) => skipDay(s, day)),
  }), [finish, write, day]);

  const left = newToolsLeft(state, LIBRARY);
  const reviews = Object.values(state.tools).reduce((n, t) => ({ right: n.right + t.right, all: n.all + t.right + t.wrong }), { right: 0, all: 0 });

  return {
    ready,
    day,
    due: isDrillDue(state, now),
    state,
    ...plan,
    actions,
    summary: {
      streak: drillStreak(state, now),
      learned: LIBRARY.length - left,
      total: LIBRARY.length,
      left,
      refill: left <= REFILL_AT,
      reviewRate: reviews.all ? reviews.right / reviews.all : null,
      settled: state.forecasts.filter((f) => f.outcome !== undefined).length,
    },
  };
}

export type MorningDrill = ReturnType<typeof useMorningDrill>;
