import { useCallback, type MutableRefObject } from 'react';
import type { CheckpointWriter } from '@/data/useCheckpointWriter';
import { currentDayRole } from '@/data/dataScope';
import { isServerCurrent } from '@/data/useFirebaseSync';
import type { FocusPlan } from '@/data/useFocusPlan';
import { finishedSession, saveSessionOnce } from '@/data/useFocusRecord';
import { usePrayer } from '@/data/usePrayer';
import { focusDayIndex, focusDayKey } from '@/domain/dayRules';
import { packageBreakMinutes, packageOf } from '@/domain/focus/packages';
import { breakTimer, idleTimer, type FinishedSession, type TimerState } from '@/domain/focus/session';

/** How a focus session ends and is written down: by a press, or found over after everything was closed. */
export function useFocusFinish({ plan, sessionId, record, applyTimer, writer }: {
  plan: MutableRefObject<FocusPlan>;
  sessionId: MutableRefObject<string | undefined>;
  record: (session: FinishedSession) => void;
  applyTimer: (state: TimerState) => void;
  writer: CheckpointWriter;
}) {
  const { setCheckpoint, saving, snapshot, writeCheckpoint } = writer;
  const { times } = usePrayer();
  const role = currentDayRole();

  /** The session on the timer, finished at `at` (now, unless it ended while nothing was open): it counts on that day. */
  const finished = useCallback((minutes: number, overtimeSeconds: number, at: Date = new Date()) => finishedSession({
    minutes, focusMinutes: packageOf(plan.current.packageId).focusMinutes, overtimeSeconds, taskId: plan.current.taskId, id: sessionId.current,
    dayIndex: focusDayIndex(role, times, at), day: focusDayKey(role, times, at),
  }, at), [role, times, plan, sessionId]);

  /** Records what a session left behind with everything closed, then rests or goes on with its break. */
  const settle = useCallback((minutes: number, overtimeSeconds: number, endedAt: number, next: TimerState | null) => {
    const session = finished(minutes, overtimeSeconds, new Date(endedAt));
    applyTimer(next ?? idleTimer(packageOf(plan.current.packageId).focusMinutes));
    if (minutes < 1) { setCheckpoint(null); return; }
    const past = session.entry.day !== focusDayKey(role, times, new Date());
    saveSessionOnce(session, next ? snapshot(next) : null, { pressed: true, past })
      .catch((error) => console.warn('Could not save the session left running:', error));
  }, [finished, plan, applyTimer, setCheckpoint, snapshot, role, times]);

  /** Ends a focus session that ran `minutes`: records it and goes into its break. */
  const finishIntoBreak = useCallback((minutes: number, overtimeSeconds: number) => {
    // Back from the background, for a moment this page doesn't know whether another device already finished this session:
    // adding it now could count it twice. (With no network at all there is nothing to wait for.)
    const online = navigator.onLine !== false;
    if (online && !isServerCurrent('pomodoro_checkpoint')) return;
    const next = breakTimer(packageBreakMinutes(packageOf(plan.current.packageId), minutes));
    const session = finished(minutes, overtimeSeconds);
    const offline = () => { record(session); writeCheckpoint(next); };
    applyTimer(next);
    if (!online) { offline(); return; }
    // In one step on the server, so two devices pressing at once save it once.
    const after = snapshot(next);
    saving.current = true;
    saveSessionOnce(session, after, { pressed: true })
      .catch(() => { saving.current = false; offline(); })
      .finally(() => { saving.current = false; });
  }, [record, finished, applyTimer, writeCheckpoint, snapshot, saving, plan]);

  return { finished, settle, finishIntoBreak };
}
