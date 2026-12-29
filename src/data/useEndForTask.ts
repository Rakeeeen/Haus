import { useCallback, useRef, type MutableRefObject } from 'react';
import { isServerCurrent } from '@/data/useFirebaseSync';
import { saveSessionOnce } from '@/data/useFocusRecord';
import type { FocusPlan } from '@/data/useFocusPlan';
import { packageBreakMinutes, packageOf } from '@/domain/focus/packages';
import { breakTimer, minutesSoFar, type FinishedSession, type FocusCheckpoint, type TimerState } from '@/domain/focus/session';

/**
 * The task the timer is on has been finished: a session under way is logged on it and goes into its break, and the task comes
 * off the timer. Every open device sees the task finish, so the session is saved in one step on the server (the first one
 * wins); with no network at all there is nothing to race, and it is saved as a press would save it.
 */
export function useEndForTask({ plan, liveTimer, setPlan, setTask, finished, finishIntoBreak, snapshot, onBreak }: {
  plan: MutableRefObject<FocusPlan>;
  liveTimer: MutableRefObject<TimerState>;
  setPlan: (next: { packageId?: unknown; taskId?: string }) => void;
  setTask: (taskId: string | undefined) => void;
  finished: (minutes: number, overtimeSeconds: number) => FinishedSession;
  finishIntoBreak: (minutes: number, overtimeSeconds: number) => void;
  snapshot: (state: TimerState) => FocusCheckpoint;
  onBreak: (next: TimerState) => void;
}) {
  const saving = useRef(false);
  return useCallback(() => {
    const { packageId, taskId } = plan.current;
    if (!taskId || saving.current) return;
    const state = liveTimer.current;
    const pkg = packageOf(packageId);
    const started = state.mode === 'focus' && (state.running || state.isOvertime || state.timeLeft < pkg.focusMinutes * 60);
    // Nothing to save (not started, or already on its break): the task just comes off.
    if (!started) { setTask(undefined); return; }
    const unlink = () => setPlan({ packageId });
    const minutes = minutesSoFar(pkg.focusMinutes, state.timeLeft, state.overtime);
    // Under a minute: nothing to record, the session goes on without the task.
    if (minutes < 1) { setTask(undefined); return; }
    if (navigator.onLine === false) { finishIntoBreak(minutes, state.overtime); unlink(); return; }
    // A page just woken may be counting a session another device has already finished.
    if (!isServerCurrent('pomodoro_checkpoint')) return;
    saving.current = true;
    const next = breakTimer(packageBreakMinutes(pkg, minutes));
    const session = finished(minutes, state.overtime); // carries the task, so before it comes off
    const onBreakCheckpoint = { ...snapshot(next) };
    delete onBreakCheckpoint.taskId;
    saveSessionOnce(session, onBreakCheckpoint)
      .then((saved) => { unlink(); if (saved) onBreak(next); })
      .catch((error) => console.warn('Could not save the session of the finished task, trying again:', error))
      .finally(() => { saving.current = false; });
  }, [plan, liveTimer, setPlan, setTask, finished, finishIntoBreak, snapshot, onBreak]);
}
