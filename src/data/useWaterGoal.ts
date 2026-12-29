import { useCallback } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { DEFAULT_WATER_GOAL, WATER_GOAL_KEY, waterGoalOf } from '@/domain/water';

/** This person's glasses a day, the same on every device of theirs. */
export function useWaterGoal(): [number, (goal: number) => void] {
  const [saved, setSaved] = useFirebaseSync<number>(WATER_GOAL_KEY, DEFAULT_WATER_GOAL);
  const set = useCallback((goal: number) => { void setSaved(waterGoalOf(goal)); }, [setSaved]);
  return [waterGoalOf(saved), set];
}
