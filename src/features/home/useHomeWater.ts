import type React from 'react';
import { useWaterTally } from '@/data/useWaterTally';
import type { DayRole } from '@/domain/dayRules';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import { WATER_GOAL } from '@/domain/water';
import { waterClosedText } from '@/domain/waterDay';
import { tr } from '@/lib/i18n';

/** Home's water: the day's count, whether it is shut (and why), and logging a glass from the card. */
export function useHomeWater(role: DayRole, times: PrayerTimes | undefined, now: Date) {
  const { phase, shown, drink } = useWaterTally(role, times, now);
  const addCup = (e: React.MouseEvent) => {
    e.stopPropagation(); // not a click on the card (which would open the page)
    if (phase.open && shown < WATER_GOAL) drink(tr('A glass of water'));
  };
  return { glasses: shown, dayKey: phase.dayKey, closedText: phase.open ? null : waterClosedText(phase), fillLevel: Math.min(1, shown / WATER_GOAL), addCup };
}
