import { locale } from '@/lib/lang';
import { useCallback } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { updateValuesTogether } from '@/data/valuesTransaction';
import { POMODORO_WEEKLY_MOCK } from '@/constants/mockData';
import { addTaskTime, type TaskTime } from '@/domain/focus/taskTime';
import { recordSession, sessionSavedOnce, type FinishedSession, type FocusCheckpoint, type FocusLogEntry, type FocusNotification } from '@/domain/focus/session';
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
    notification: { id: crypto.randomUUID(), type: 'focus_complete', focusMinutes, overtimeSeconds, focusedMinutes: minutes, at: at.toISOString() },
  };
}

/**
 * Saves a finished session in one step on the server and moves the timer to `next`. Every open device may try; only the
 * first one saves. Resolves to whether this one did. `pressed`: a person ended it; `past`: its day has already closed.
 */
export function saveSessionOnce(session: FinishedSession, next: FocusCheckpoint | null, how: { pressed?: boolean; past?: boolean } = {}): Promise<boolean> {
  const keys = ['pomodoro_checkpoint', 'pomodoro_sessions', 'pomodoro_logs', 'pomodoro_week', 'pomodoro_history', 'focus_notification', 'focus_task_time'];
  return updateValuesTogether(keys, (saved) => {
    const written = sessionSavedOnce({
      checkpoint: saved.pomodoro_checkpoint, sessions: saved.pomodoro_sessions,
      logs: saved.pomodoro_logs as FocusLogEntry[] | undefined, week: saved.pomodoro_week as FocusWeekDay[] | undefined,
      history: saved.pomodoro_history as Record<string, FocusDayStats> | undefined,
      taskTime: saved.focus_task_time as TaskTime | undefined,
    }, session, POMODORO_WEEKLY_MOCK, next, how);
    return written && {
      pomodoro_checkpoint: written.checkpoint, pomodoro_logs: written.logs,
      ...('history' in written ? { pomodoro_history: written.history } : { pomodoro_sessions: written.sessions, pomodoro_week: written.week }),
      focus_notification: written.notification, focus_task_time: written.taskTime,
    };
  });
}

/** All the focus ever spent on each task. */
export const useTaskFocusTime = () => useFirebaseSync<TaskTime>('focus_task_time', {})[0];

/** What finished focus sessions are written to: today's count and log, the week, the time per task, and the note the notifications read. */
export function useFocusRecord() {
  const [sessions, setSessions] = useFirebaseSync<number>('pomodoro_sessions', 0);
  const [rawWeekStats, setWeekStats] = useFirebaseSync<FocusWeekDay[]>('pomodoro_week', POMODORO_WEEKLY_MOCK);
  const [logs, setLogs] = useFirebaseSync<FocusLogEntry[]>('pomodoro_logs', []);
  const [history] = useFirebaseSync<Record<string, FocusDayStats & { logs?: FocusLogEntry[] }>>('pomodoro_history', {});
  const [, setTaskTime] = useFirebaseSync<TaskTime>('focus_task_time', {});
  const [, setNotification] = useFirebaseSync<FocusNotification | null>('focus_notification', null);

  /** A session finished by a press: the same writes as `saveSessionOnce`, one value at a time, so it works offline. */
  const record = useCallback(({ dayIndex, entry, notification }: FinishedSession) => {
    setSessions((s) => s + 1);
    setLogs((l) => [entry, ...l]);
    void setNotification(notification);
    setWeekStats((week) => recordSession(weekOrSeed(week, POMODORO_WEEKLY_MOCK), dayIndex, entry.duration));
    if (entry.taskId) setTaskTime((all) => addTaskTime(all, entry.taskId, entry.duration, new Date(notification.at)));
  }, [setSessions, setLogs, setWeekStats, setTaskTime, setNotification]);

  return {
    sessions, weekStats: weekOrSeed(rawWeekStats, POMODORO_WEEKLY_MOCK), setWeekStats, logs, history, record, setNotification,
  };
}
