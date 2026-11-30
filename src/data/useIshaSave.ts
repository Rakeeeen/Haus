import { useEffect, useRef, type MutableRefObject } from 'react';
import { usePrayer } from '@/data/usePrayer';
import { updateValuesTogether } from '@/data/valuesTransaction';
import { POMODORO_WEEKLY_MOCK } from '@/constants/mockData';
import { getDayMoments } from '@/domain/devotion/prayer';
import {
  idleTimer, minutesSoFar, sessionSavedAtIsha, type FocusLogEntry, type FocusWeekDay, type TimerState,
} from '@/domain/focus/session';

const CHECK_EVERY_MS = 30_000;

/** The time of day as a focus log line shows it. */
export const clockTime = (at: Date) => at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

/**
 * Focus is locked from Isha to Fajr (Pomodoro.tsx's `nightLocked`), but that only blocks *starting* a session: one already
 * running (or in overtime) when Isha comes just keeps counting, with no button left to save it. DailyResetManager's Isha
 * close-out can't catch it either: it archives only what was already committed to `pomodoro_week`, never the live timer.
 * So here the session is saved by itself, once a day, and the timer goes idle — not into a break, which is locked too.
 */
export function useIshaSave({ mode, running, isOvertime, focusDuration, todayIdx, liveTimer, applyTimer }: {
  mode: 'focus' | 'break';
  running: boolean;
  isOvertime: boolean;
  focusDuration: number;
  todayIdx: number;
  liveTimer: MutableRefObject<TimerState>;
  applyTimer: (state: TimerState) => void;
}) {
  const { times: prayerTimes } = usePrayer();
  const savedOn = useRef('');
  useEffect(() => {
    if (mode !== 'focus' || !(running || isOvertime)) return;
    const check = () => {
      const now = new Date();
      if (savedOn.current === now.toDateString()) return;
      if (now.getTime() < getDayMoments(prayerTimes, now).isha) return;
      savedOn.current = now.toDateString();
      // The live numbers come from the ref, not from this effect's closure: that keeps them out of its deps, so the interval
      // isn't torn down and rebuilt on every countdown tick.
      const live = liveTimer.current;
      const minutes = minutesSoFar(focusDuration, live.timeLeft, live.overtime);
      // Every open device sees Isha come. Clearing the checkpoint and adding the session happen in one step on the server,
      // so only the first one saves it.
      const session = {
        dayIndex: todayIdx,
        entry: { time: clockTime(now), duration: minutes },
        notification: { id: crypto.randomUUID(), type: 'focus_complete' as const, focusMinutes: focusDuration, overtimeSeconds: live.overtime, focusedMinutes: minutes, at: now.toISOString() },
      };
      updateValuesTogether(['pomodoro_checkpoint', 'pomodoro_sessions', 'pomodoro_logs', 'pomodoro_week', 'focus_notification'], (saved) => {
        const next = sessionSavedAtIsha({
          checkpoint: saved.pomodoro_checkpoint, sessions: saved.pomodoro_sessions,
          logs: saved.pomodoro_logs as FocusLogEntry[] | undefined, week: saved.pomodoro_week as FocusWeekDay[] | undefined,
        }, session, POMODORO_WEEKLY_MOCK);
        return next && {
          pomodoro_checkpoint: next.checkpoint, pomodoro_sessions: next.sessions, pomodoro_logs: next.logs,
          pomodoro_week: next.week, focus_notification: next.notification,
        };
      })
        .then(() => applyTimer(idleTimer(focusDuration)))
        .catch((error) => { savedOn.current = ''; console.warn('Could not save the session at Isha, trying again:', error); });
    };
    const interval = setInterval(check, CHECK_EVERY_MS);
    check();
    return () => clearInterval(interval);
  }, [mode, running, isOvertime, prayerTimes, focusDuration, todayIdx, liveTimer, applyTimer]);
}
