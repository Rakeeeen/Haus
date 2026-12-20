import type React from 'react';
import { useFridayGate } from '@/data/useFridayGate';
import { isFocusNightLockedFor } from '@/domain/dayRules';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import type { useHomeFocus } from '@/features/home/useHomeFocus';

/** What the big card's focus face shows and does, with the two times a session can't be started from it. */
export function useHomeFocusCard(focus: ReturnType<typeof useHomeFocus>, role: 'owner' | 'guest', times: PrayerTimes, now: Date) {
  const { pomodoro } = focus;
  // Between Isha and Fajr the card's Start asks first and opens focus for the night (`FocusCardBody` does the asking), as the Focus page's does.
  const nightLocked = !pomodoro.nightOpen && isFocusNightLockedFor(role, times, now);
  const { friday, includedToday } = useFridayGate(now);
  const fridayLocked = friday && !includedToday;
  return {
    running: pomodoro.running, overtime: pomodoro.isOvertime, paused: focus.paused, mode: pomodoro.mode,
    overtimeSeconds: pomodoro.overtime, timeLeft: pomodoro.timeLeft, totalSecs: focus.totalSecs,
    focusMinutes: focus.minutes, focusHours: focus.hours, nightLocked, fridayLocked,
    onResume: (e: React.MouseEvent) => { e.stopPropagation(); pomodoro.start(); },
    onStart: (e: React.MouseEvent) => { e.stopPropagation(); if (!fridayLocked) pomodoro.start(); },
  };
}
