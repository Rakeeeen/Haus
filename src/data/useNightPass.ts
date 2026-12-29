import { useCallback, useEffect, useState } from 'react';
import { currentDayRole } from '@/data/dataScope';
import { usePrayer } from '@/data/usePrayer';
import { closedFocusDayKey, focusDayIndex, focusDayKey, isFocusNightLockedFor } from '@/domain/dayRules';
import { isText, useStoredState } from '@/lib/useStoredState';

const MINUTE_MS = 30_000;

/**
 * The focus night, between Isha and Fajr. Focus is closed then, but it can be opened on purpose (`openNight`, remembered on this
 * device until that night ends); what is focused then, or runs on past Isha, counts on the slot of the day that closed
 * (`dayIndex`, `dayKey`), shows in the day's figures all night, and is moved to that day's history at Fajr (`closeFocusNight`).
 */
export function useNightPass() {
  const { times } = usePrayer();
  const role = currentDayRole();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);
  const night = isFocusNightLockedFor(role, times, now);
  const closed = closedFocusDayKey(role, times, now);
  const [opened, setOpened] = useStoredState('focus_night_open', '', isText);
  const openNight = useCallback(() => setOpened(closed), [setOpened, closed]);

  return { nightOpen: night && opened === closed, openNight, dayIndex: focusDayIndex(role, times, now), dayKey: focusDayKey(role, times, now) };
}
