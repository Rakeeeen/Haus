import { useCallback, useRef } from 'react';
import type { TimerState } from '@/domain/focus/session';

/**
 * The focus night: a session started between Isha and Fajr, on purpose, counts toward the day that closed. `nightOf` holds that
 * day (a `toDateString()`) for as long as the focus session on the timer lasts, so the Isha save leaves it alone, the checkpoint
 * carries it to other devices and the bot, and the finished session is written to that day's history.
 */
export function useNightPass() {
  const nightOf = useRef<string | undefined>(undefined);
  const allowNight = useCallback((dayKey: string) => { nightOf.current = dayKey; }, []);
  const clearNight = useCallback(() => { nightOf.current = undefined; }, []);
  /** What a checkpoint of `state` says about it: only a focus session has a night. */
  const nightField = useCallback((state: TimerState) => (state.mode === 'focus' && nightOf.current ? { night: nightOf.current } : {}), []);
  return { nightOf, allowNight, clearNight, nightField };
}
