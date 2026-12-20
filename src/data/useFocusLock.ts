import { currentDayRole } from '@/data/dataScope';
import { useFridayGate } from '@/data/useFridayGate';
import { usePomodoro } from '@/data/usePomodoro';
import { usePrayer } from '@/data/usePrayer';
import { isFocusNightLockedFor } from '@/domain/dayRules';

/** Why a session can't be started right now: between Isha and Fajr (unless it was opened for the night), or on a Friday not included from the Water page. */
export function useFocusLock() {
  const { friday, includedToday } = useFridayGate();
  const { times } = usePrayer();
  const { nightOpen } = usePomodoro();
  return { fridayLocked: friday && !includedToday, nightLocked: !nightOpen && isFocusNightLockedFor(currentDayRole(), times) };
}
