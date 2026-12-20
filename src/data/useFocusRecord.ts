import { locale } from '@/lib/lang';
import { useCallback } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { updateValuesTogether } from '@/data/valuesTransaction';
import { POMODORO_WEEKLY_MOCK } from '@/constants/mockData';
import { addTaskTime, type TaskTime } from '@/domain/focus/taskTime';
import {
  addToDay, recordSession, sessionSavedOnce, weekOrSeed,
  type FinishedSession, type FocusCheckpoint, type FocusDayStats, type FocusLogEntry, type FocusNotification, type FocusWeekDay,
} from '@/domain/focus/session';

/** The time of day as a focus log line shows it. */
export const clockTime = (at: Date) => at.toLocaleTimeString(locale('en-US'), { hour: 'numeric', minute: '2-digit', hour12: true });

/** A finished session of `minutes`, as it is logged and as the bot is told. */
export function finishedSession(
  { minutes, focusMinutes, overtimeSeconds, taskId, dayIndex, nightOf }: {
    minutes: number; focusMinutes: number; overtimeSeconds: number; taskId?: string; dayIndex: number; nightOf?: string;
  },
  at: Date = new Date(),
): FinishedSession {
  return {
    dayIndex,
    ...(nightOf ? { nightOf } : {}),
    // Firestore refuses `undefined`, so the task is only there when there is one.
    entry: { time: clockTime(at), duration: minutes, ...(taskId ? { taskId } : {}) },
    notification: { id: crypto.randomUUID(), type: 'focus_complete', focusMinutes, overtimeSeconds, focusedMinutes: minutes, at: at.toISOString() },
  };
}

/**
 * Saves a session the app finishes by itself (a package running out, Isha) in one step on the server and moves the timer to
 * `next`. Every open device tries; only the first one saves. Resolves to whether this one did.
 */
export function saveSessionOnce(session: FinishedSession, next: FocusCheckpoint | null): Promise<boolean> {
  return updateValuesTogether(['pomodoro_checkpoint', 'pomodoro_sessions', 'pomodoro_logs', 'pomodoro_week', 'pomodoro_history', 'focus_notification', 'focus_task_time'], (saved) => {
    const written = sessionSavedOnce({
      checkpoint: saved.pomodoro_checkpoint, sessions: saved.pomodoro_sessions,
      logs: saved.pomodoro_logs as FocusLogEntry[] | undefined, week: saved.pomodoro_week as FocusWeekDay[] | undefined,
      history: saved.pomodoro_history as Record<string, FocusDayStats> | undefined,
      taskTime: saved.focus_task_time as TaskTime | undefined,
    }, session, POMODORO_WEEKLY_MOCK, next);
    return written && {
      pomodoro_checkpoint: written.checkpoint, pomodoro_sessions: written.sessions, pomodoro_logs: written.logs,
      pomodoro_week: written.week, pomodoro_history: written.history, focus_notification: written.notification, focus_task_time: written.taskTime,
    };
  });
}

/** All the focus ever spent on each task. */
export const useTaskFocusTime = () => useFirebaseSync<TaskTime>('focus_task_time', {})[0];

/** What finished focus sessions are written to: today's count and log, the week, the time per task, and the bot's note. */
export function useFocusRecord() {
  const [sessions, setSessions] = useFirebaseSync<number>('pomodoro_sessions', 0);
  const [rawWeekStats, setWeekStats] = useFirebaseSync<FocusWeekDay[]>('pomodoro_week', POMODORO_WEEKLY_MOCK);
  const [logs, setLogs] = useFirebaseSync<FocusLogEntry[]>('pomodoro_logs', []);
  const [history, setHistory] = useFirebaseSync<Record<string, FocusDayStats & { logs?: FocusLogEntry[] }>>('pomodoro_history', {});
  const [, setTaskTime] = useFirebaseSync<TaskTime>('focus_task_time', {});
  const [, setNotification] = useFirebaseSync<FocusNotification | null>('focus_notification', null);

  /** A session finished by a press: the same writes as `saveSessionOnce`, one value at a time, so it works offline. */
  const record = useCallback(({ dayIndex, nightOf, entry, notification }: FinishedSession) => {
    void setNotification(notification);
    if (entry.taskId) setTaskTime((all) => addTaskTime(all, entry.taskId, entry.duration, new Date(notification.at)));
    // A night session belongs to the day that closed at Isha, whose live count is gone: it goes to that day's history.
    if (nightOf) { setHistory((all) => addToDay(all, nightOf, entry.duration)); return; }
    setSessions((s) => s + 1);
    setLogs((l) => [entry, ...l]);
    setWeekStats((week) => recordSession(weekOrSeed(week, POMODORO_WEEKLY_MOCK), dayIndex, entry.duration));
  }, [setSessions, setLogs, setWeekStats, setHistory, setTaskTime, setNotification]);

  return {
    sessions, weekStats: weekOrSeed(rawWeekStats, POMODORO_WEEKLY_MOCK), setWeekStats, logs, history, record, setNotification,
  };
}
