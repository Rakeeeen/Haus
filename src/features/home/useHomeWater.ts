import type React from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { pushUndo, valueStep } from '@/lib/undoStack';
import { closedWaterDayKey, isWaterClosedFor, type DayRole } from '@/domain/dayRules';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import { WATER_GOAL } from '@/domain/water';
import { tr } from '@/lib/i18n';

/**
 * Home's water: the count, whether the day is closed, and logging a glass from the card. `dayGlasses` is the water day's
 * own count: after Maghrib the live count starts again, and the day just closed sits in the history.
 */
export function useHomeWater(role: DayRole, times: PrayerTimes | undefined, now: Date) {
  const [glasses, setGlasses] = useFirebaseSync<number>('hydration_glasses', 0);
  const [history] = useFirebaseSync<Record<string, number>>('hydration_history', {});
  const locked = isWaterClosedFor(role, times, now);
  const dayGlasses = locked ? glasses + (history[closedWaterDayKey(role, times, now)] || 0) : glasses;
  const addCup = (e: React.MouseEvent) => {
    e.stopPropagation(); // not a click on the card (which would open the page)
    if (locked || glasses >= WATER_GOAL) return;
    const before = glasses;
    setGlasses((g) => g + 1);
    pushUndo({ label: tr('A glass of water'), undo: valueStep(setGlasses, before + 1, before) });
  };
  return { glasses, dayGlasses, locked, fillLevel: Math.min(1, (glasses || 0) / WATER_GOAL), addCup };
}
