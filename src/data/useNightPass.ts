import { useCallback, useEffect, useRef, useState } from 'react';
import { currentDayRole } from '@/data/dataScope';
import { usePrayer } from '@/data/usePrayer';
import { closedFocusDayKey, focusDayIndex, isFocusNightLockedFor } from '@/domain/dayRules';
import type { TimerState } from '@/domain/focus/session';
import { isText, useStoredState } from '@/lib/useStoredState';

const MINUTE_MS = 30_000;

/**
 * The focus night, between Isha and Fajr. Focus is closed then, but it can be opened on purpose (`openNight`, remembered on this
 * device until that night ends); a session run in it counts on the slot of the day that closed (`dayIndex`), shows in the day's
 * figures all night, and is moved to that day's history at Fajr (`closeFocusNight`). `nightOf` holds that day for as long as such a
 * session is on the timer: the Isha save leaves it alone and the checkpoint carries it to other devices and the bot.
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
  const dayKey = closedFocusDayKey(role, times, now);
  const [opened, setOpened] = useStoredState('focus_night_open', '', isText);
  const openNight = useCallback(() => setOpened(dayKey), [setOpened, dayKey]);

  const nightOf = useRef<string | undefined>(undefined);
  const clearNight = useCallback(() => { nightOf.current = undefined; }, []);
  /** A focus session that starts now, in the night, is a night session. */
  const stampNight = useCallback(() => {
    const at = new Date();
    if (!nightOf.current && isFocusNightLockedFor(role, times, at)) nightOf.current = closedFocusDayKey(role, times, at);
  }, [role, times]);
  /** What a checkpoint of `state` says about it: only a focus session has a night. */
  const nightField = useCallback((state: TimerState) => (state.mode === 'focus' && nightOf.current ? { night: nightOf.current } : {}), []);

  return { nightOf, nightOpen: night && opened === dayKey, openNight, stampNight, clearNight, nightField, dayIndex: focusDayIndex(role, times, now) };
}
