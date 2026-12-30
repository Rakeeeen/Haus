import { locale } from '@/lib/lang';
import { useCallback, useEffect, useMemo } from 'react';
import { currentDayRole, scopedDoc } from '@/data/dataScope';
import { forgetPending, keepForLater, pendingSessions, usePendingSessions } from '@/data/pendingSessions';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import { updateValuesTogether } from '@/data/valuesTransaction';
import { POMODORO_WEEKLY_MOCK } from '@/constants/mockData';
import { focusDayKey } from '@/domain/dayRules';
import { withPending } from '@/domain/focus/pending';
import type { TaskTime } from '@/domain/focus/taskTime';
import { focusEventId, sessionSavedOnce, type FinishedSession, type FocusCheckpoint, type FocusLogEntry, type FocusNotification } from '@/domain/focus/session';
import { weekOrSeed, type FocusDayStats, type FocusWeekDay } from '@/domain/focus/week';

/** The time of day as a focus log line shows it. */
const clockTime = (at: Date) => at.toLocaleTimeString(locale('en-US'), { hour: 'numeric', minute: '2-digit', hour12: true });

/** A finished session of `minutes`, as it is logged and announced. */
export function finishedSession(
  { minutes, focusMinutes, overtimeSeconds, taskId, dayIndex, day, id }: {
    minutes: number; focusMinutes: number; overtimeSeconds: number; taskId?: string; dayIndex: number; day: string; id?: string;
  },
  at: Date = new Date(),
): FinishedSession {
  return {
    dayIndex,
    // Firestore refuses `undefined`, so the task and the id are only there when there is one.
    entry: { day, time: clockTime(at), duration: minutes, ...(taskId ? { taskId } : {}), ...(id ? { id } : {}) },
    notification: { id: focusEventId('focus_complete', id), type: 'focus_complete', focusMinutes, overtimeSeconds, focusedMinutes: minutes, at: at.toISOString() },
  };
}

/**
 * Saves a finished session in one step on the server and moves the timer to `next`. Every open device may try; only the
 * first one saves. Resolves to whether this one did. `pressed`: a person ended it; `past`: its day has already closed;
 * `keepTimer`: the timer has moved on since, and is left as it is.
 */
export function saveSessionOnce(session: FinishedSession, next: FocusCheckpoint | null, how: { pressed?: boolean; past?: boolean; keepTimer?: boolean } = {}): Promise<boolean> {
  const keys = ['pomodoro_checkpoint', 'pomodoro_sessions', 'pomodoro_logs', 'pomodoro_week', 'pomodoro_history', 'focus_notification', 'focus_task_time'];
  return updateValuesTogether(keys, (saved) => {
    const written = sessionSavedOnce({
      checkpoint: saved.pomodoro_checkpoint, sessions: saved.pomodoro_sessions,
      logs: saved.pomodoro_logs as FocusLogEntry[] | undefined, week: saved.pomodoro_week as FocusWeekDay[] | undefined,
      history: saved.pomodoro_history as Record<string, FocusDayStats> | undefined,
      taskTime: saved.focus_task_time as TaskTime | undefined,
    }, session, POMODORO_WEEKLY_MOCK, next, how);
    return written && {
      ...(how.keepTimer ? {} : { pomodoro_checkpoint: written.checkpoint }), pomodoro_logs: written.logs,
      ...('history' in written ? { pomodoro_history: written.history } : { pomodoro_sessions: written.sessions, pomodoro_week: written.week }),
      focus_notification: written.notification, focus_task_time: written.taskTime,
    };
  });
}

/** All the focus ever spent on each task. */
export const useTaskFocusTime = () => useFirebaseSync<TaskTime>('focus_task_time', {})[0];

let sending = false;

/** Saves the sessions that waited, each once; one that can't be saved yet stays for the next time. */
async function sendPending(today: string): Promise<void> {
  if (sending || !scopedDoc('pomodoro_logs') || navigator.onLine === false) return;
  sending = true;
  try {
    for (const session of pendingSessions()) {
      await saveSessionOnce(session, null, { pressed: true, past: session.entry.day !== today, keepTimer: true });
      forgetPending(session);
    }
  } catch (error) {
    console.warn('A session is still waiting to be saved:', error);
  } finally {
    sending = false;
  }
}

/** What finished focus sessions are written to: today's count and log, the week, the time per task, and the note the notifications read. */
export function useFocusRecord() {
  const [savedSessions] = useFirebaseSync<number>('pomodoro_sessions', 0);
  const [rawWeekStats, setWeekStats] = useFirebaseSync<FocusWeekDay[]>('pomodoro_week', POMODORO_WEEKLY_MOCK);
  const [savedLogs] = useFirebaseSync<FocusLogEntry[]>('pomodoro_logs', []);
  const [history] = useFirebaseSync<Record<string, FocusDayStats & { logs?: FocusLogEntry[] }>>('pomodoro_history', {});
  const [, setNotification] = useFirebaseSync<FocusNotification | null>('focus_notification', null);
  const pending = usePendingSessions();
  const { times } = usePrayer();
  const today = focusDayKey(currentDayRole(), times);

  useEffect(() => {
    const send = () => void sendPending(today);
    send();
    window.addEventListener('online', send);
    return () => window.removeEventListener('online', send);
  }, [today, pending.length]);

  /** A session finished by a press with the server out of reach: kept whole, and saved once when it can be. */
  const record = useCallback((session: FinishedSession) => {
    keepForLater(session);
    void setNotification(session.notification);
  }, [setNotification]);

  const shown = useMemo(
    () => withPending({ sessions: savedSessions, logs: savedLogs, week: weekOrSeed(rawWeekStats, POMODORO_WEEKLY_MOCK) }, pending, today),
    [savedSessions, savedLogs, rawWeekStats, pending, today],
  );

  return {
    sessions: shown.sessions, weekStats: shown.week, setWeekStats, logs: shown.logs, history, record, setNotification,
  };
}
