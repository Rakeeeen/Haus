import { useMemo } from 'react';
import { usePrayer } from '@/data/usePrayer';
import { useFasting } from '@/data/useWaterTally';
import { foodDay, mealAt } from '@/domain/health/foodDay';

/** The day eating is written on now, and the meal the hour is at. The same object until one of them changes. */
export function useFoodDay(now: Date) {
  const { times } = usePrayer();
  const [fasting] = useFasting();
  const day = foodDay(times, fasting, now);
  const meal = mealAt(times, fasting, now);
  return useMemo(() => ({ ...day, meal }), [day.key, day.fasting, day.beforeFajr, meal]);
}

export type FoodDayNow = ReturnType<typeof useFoodDay>;
