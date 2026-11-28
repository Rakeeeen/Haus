import React, { useEffect, useRef } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import { currentDayRole } from '@/data/dataScope';
import { updateValuesTogether } from '@/data/valuesTransaction';
import { POMODORO_WEEKLY_MOCK } from '@/constants/mockData';
import { closeFocusDay, closeWaterDay, isDayClosed } from '@/domain/dayCloseOut';
import type { FocusDayStats, FocusWeekDay } from '@/domain/focus/session';
import { closedWaterDayKey, focusCloseOut, type DayRole } from '@/domain/dayRules';

/** How often it checks whether a close-out is due. */
const CHECK_EVERY_MS = 2 * 60 * 1000;

/**
 * Rolls the day over: archives water into history and zeroes today's count at the
 * real Maghrib time, and archives/zeroes focus sessions at the real Isha time — Hamed's day.
 * A guest's day is the calendar day: both close at midnight (`domain/dayRules.ts`).
 * Both are single close-out actions now — Water is locked Maghrib→Fajr and Focus is
 * locked Isha→Fajr (see Water.tsx / Pomodoro.tsx), so nothing can accumulate after
 * either lock kicks in and there's no separate "merge the leftover" step needed.
 *
 * Not calendar-related — it used to also cache "next sleep time" from a Google
 * Calendar feed for a since-removed Calendar page; that fetch is gone.
 */
export const DailyResetManager: React.FC<{ role?: DayRole }> = ({ role = currentDayRole() }) => {
  // The day being closed right now, so a second check doesn't start the same close-out beside the first.
  const closingWater = useRef('');
  const closingFocus = useRef('');

  // Real Maghrib/Isha adhan times, refreshed daily from the prayer API — close out
  // "today" for the water and focus/pomodoro resets at these exact moments.
  const { times: prayerTimes, loading: prayerLoading } = usePrayer();

  // A guest's markers are their own keys: the old ones said "closed at Maghrib/Isha", this one says "closed at midnight", and
  // reading one as the other closed a day that was still being lived (a guest's four hours of focus went to zero at noon).
  const guest = role === 'guest';
  const waterMarkerKey = guest ? 'system_guest_water_closed' : 'system_last_reset_date';
  const focusMarkerKey = guest ? 'system_guest_focus_closed' : 'system_last_pomo_reset_date';
  const [lastResetDate, , lastResetDateReady] = useFirebaseSync<string>(waterMarkerKey, '');
  const [lastPomoIshaResetDate, , lastPomoIshaResetDateReady] = useFirebaseSync<string>(focusMarkerKey, '');

  useEffect(() => {
    // The markers must be the server's, and the day's prayer times loaded: an old copy of either closes the wrong day.
    if (!lastResetDateReady || !lastPomoIshaResetDateReady || prayerLoading) return;

    // Water: at Maghrib the day's glasses are archived under that day and the counter is zeroed.
    const checkWaterReset = () => {
      const day = closedWaterDayKey(role, prayerTimes, new Date());
      if (isDayClosed(lastResetDate, day) || closingWater.current === day) return;
      closingWater.current = day;
      updateValuesTogether([waterMarkerKey, 'hydration_glasses', 'hydration_history'], (saved) => {
        const closed = (saved[waterMarkerKey] as string) || '';
        // A guest's first time here: nothing says which day the counters hold, so only note the day — zeroing now could erase today.
        const next = closeWaterDay({
          closed,
          glasses: Number(saved.hydration_glasses) || 0,
          history: (saved.hydration_history as Record<string, number>) || {},
        }, day, guest && !closed);
        if (!next) return null;
        return {
          [waterMarkerKey]: next.closed,
          ...(next.glasses !== undefined ? { hydration_glasses: next.glasses } : {}),
          ...(next.history ? { hydration_history: next.history } : {}),
        };
      }).catch((error) => console.warn('Could not close the water day, trying again later:', error))
        .finally(() => { closingWater.current = ''; });
    };

    // Focus: Isha is the day's single close-out — today's progress goes into history and the counter is zeroed. Focus is
    // locked Isha→Fajr (Pomodoro.tsx), so nothing can accumulate afterwards and there is no "merge the leftover" step.
    // Without loaded prayer times it uses the same fallbacks as the lock itself.
    const checkFocusReset = () => {
      const close = focusCloseOut(role, prayerTimes, new Date());
      if (!close.due || isDayClosed(lastPomoIshaResetDate, close.key) || closingFocus.current === close.key) return;
      closingFocus.current = close.key;
      updateValuesTogether([focusMarkerKey, 'pomodoro_week', 'pomodoro_history', 'pomodoro_sessions'], (saved) => {
        const closed = (saved[focusMarkerKey] as string) || '';
        const next = closeFocusDay({
          closed,
          week: (saved.pomodoro_week as FocusWeekDay[]) ?? null,
          history: (saved.pomodoro_history as Record<string, FocusDayStats>) || {},
        }, close, POMODORO_WEEKLY_MOCK, guest && !closed); // first time: only note the day, as for water
        if (!next) return null;
        return {
          [focusMarkerKey]: next.closed,
          ...(next.sessions !== undefined ? { pomodoro_sessions: next.sessions } : {}),
          ...(next.week ? { pomodoro_week: next.week } : {}),
          ...(next.history ? { pomodoro_history: next.history } : {}),
        };
      }).catch((error) => console.warn('Could not close the focus day, trying again later:', error))
        .finally(() => { closingFocus.current = ''; });
    };

    const runChecks = () => {
      checkWaterReset();
      checkFocusReset();
    };

    const interval = setInterval(runChecks, CHECK_EVERY_MS);
    runChecks();
    return () => clearInterval(interval);
  }, [
    lastResetDate, lastPomoIshaResetDate, lastResetDateReady, lastPomoIshaResetDateReady,
    prayerTimes, prayerLoading, role, guest, waterMarkerKey, focusMarkerKey
  ]);

  return null;
};
