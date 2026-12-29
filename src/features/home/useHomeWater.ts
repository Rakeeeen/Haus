import type React from 'react';
import { useFridayGate } from '@/data/useFridayGate';
import { useWaterTally } from '@/data/useWaterTally';
import type { DayRole } from '@/domain/dayRules';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import { waterClosedText } from '@/domain/waterWords';
import { tr } from '@/lib/i18n';

/** Home's water: the day's count, whether it is shut (and why), and logging a glass from the card. */
export function useHomeWater(role: DayRole, times: PrayerTimes | undefined, now: Date) {
  const { phase, shown, goal, drink, full } = useWaterTally(role, times, now);
  const { friday, includedToday } = useFridayGate(now);
  const fridayLocked = friday && !includedToday;
  const addCup = (e: React.MouseEvent) => {
    e.stopPropagation(); // not a click on the card (which would open the page)
    if (phase.open && !fridayLocked) drink(tr('A glass of water'));
  };
  const closedText = !phase.open ? waterClosedText(phase) : fridayLocked ? tr('Include today from the Water page first') : null;
  return { glasses: shown, goal, full, dayKey: phase.dayKey, closedText, fillLevel: Math.min(1, shown / goal), addCup };
}
