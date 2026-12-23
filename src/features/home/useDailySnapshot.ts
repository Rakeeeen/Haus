import { useEffect } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { getLogicalDate } from '@/domain/day';
import { historyKey, type DaySnapshot } from '@/domain/dailyHistory';

/** Fitness tracking is switched off (2026-09); the history keeps its `workout` field for older records, and new days record 0. */
const WORKOUT_MINUTES_TODAY = 0;

/** Keeps the daily history (water and focus per day): today's numbers are saved as they change. */
export function useDailySnapshot(glasses: number, focusMinutes: number) {
  const [dailyHistory, setDailyHistory, dailyHistoryReady] = useFirebaseSync<Record<string, DaySnapshot>>('daily_history', {});
  // Today's numbers must be the server's too: a phone opening with yesterday's count would file it under today.
  const [, , glassesReady] = useFirebaseSync<number>('hydration_glasses', 0);
  const [, , weekReady] = useFirebaseSync<unknown>('pomodoro_week', null);
  const todayKey = historyKey(getLogicalDate());

  // IMPORTANT: wait for dailyHistoryReady — if we write before Firestore loads, `prev` is {} and we would overwrite
  // every past day with only today's.
  useEffect(() => {
    if (!dailyHistoryReady || !glassesReady || !weekReady) return;
    if (glasses === 0 && focusMinutes === 0 && WORKOUT_MINUTES_TODAY === 0) return;
    setDailyHistory((prev) => {
      const existing = prev[todayKey] ?? { water: 0, focus: 0, workout: 0 };
      return {
        ...prev,
        [todayKey]: {
          water: Math.max(existing.water, glasses || 0),
          focus: Math.max(existing.focus, focusMinutes),
          workout: Math.max(existing.workout, WORKOUT_MINUTES_TODAY),
        },
      };
    });
  }, [glasses, focusMinutes, dailyHistoryReady, glassesReady, weekReady]);

  return { dailyHistory, todayKey };
}
