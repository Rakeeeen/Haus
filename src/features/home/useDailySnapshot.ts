import { useEffect } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import { fajrDay } from '@/domain/bodyDay';
import { historyKey, raiseDay, waterHistoryKey, type DaySnapshot } from '@/domain/dailyHistory';

/** Keeps the daily history (water and focus per day): the day's numbers are saved as they change. */
export function useDailySnapshot(water: { dayKey: string; glasses: number }, focusMinutes: number) {
  const [dailyHistory, setDailyHistory, dailyHistoryReady] = useFirebaseSync<Record<string, DaySnapshot>>('daily_history', {});
  // Today's numbers must be the server's too: a phone opening with yesterday's count would file it under today.
  const [, , glassesReady] = useFirebaseSync<number>('hydration_glasses', 0);
  const [, , weekReady] = useFirebaseSync<unknown>('pomodoro_week', null);
  const { times } = usePrayer();
  const todayKey = historyKey(fajrDay(times));
  // Water has a day of its own: the night after a fast is still the fasted day's.
  const waterKey = waterHistoryKey(water.dayKey);

  // IMPORTANT: wait for dailyHistoryReady — if we write before Firestore loads, `prev` is {} and we would overwrite
  // every past day with only today's.
  useEffect(() => {
    if (!dailyHistoryReady || !glassesReady || !weekReady) return;
    if (water.glasses > 0) setDailyHistory((prev) => raiseDay(prev, waterKey, { water: water.glasses }));
    if (focusMinutes > 0) setDailyHistory((prev) => raiseDay(prev, todayKey, { focus: focusMinutes }));
  }, [water.glasses, waterKey, focusMinutes, dailyHistoryReady, glassesReady, weekReady]);

  return { dailyHistory, todayKey };
}
