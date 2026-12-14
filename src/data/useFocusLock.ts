import { currentDayRole } from '@/data/dataScope';
import { useFridayGate } from '@/data/useFridayGate';
import { usePrayer } from '@/data/usePrayer';
import { isFocusNightLockedFor } from '@/domain/dayRules';

/** Why a session can't be started right now: between Isha and Fajr, or on a Friday not included from the Water page. */
export function useFocusLock() {
  const { friday, includedToday } = useFridayGate();
  const { times } = usePrayer();
  return { fridayLocked: friday && !includedToday, nightLocked: isFocusNightLockedFor(currentDayRole(), times) };
}
