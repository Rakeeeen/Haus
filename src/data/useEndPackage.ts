import { useCallback, useRef, type MutableRefObject } from 'react';
import { isServerCurrent } from '@/data/useFirebaseSync';
import { saveSessionOnce } from '@/data/useFocusRecord';
import type { FocusPlan } from '@/data/useFocusPlan';
import { packageBreakMinutes, packageOf } from '@/domain/focus/packages';
import { breakTimer, type FinishedSession, type FocusCheckpoint, type TimerState } from '@/domain/focus/session';

/** How long before trying again when the server could not be reached. */
const RETRY_END_MS = 5_000;

/**
 * A package's focus has run out: the session is logged and the break starts by itself, on whichever device gets there first.
 * `ending` stops the ticking timer asking twice; the countdown clears it when a new run starts.
 */
export function useEndPackage({ plan, finished, finishIntoBreak, snapshot, onBreak }: {
  plan: MutableRefObject<FocusPlan>;
  finished: (minutes: number, overtimeSeconds: number) => FinishedSession;
  finishIntoBreak: (minutes: number, overtimeSeconds: number) => void;
  snapshot: (state: TimerState) => FocusCheckpoint;
  onBreak: (next: TimerState, breakMinutes: number) => void;
}) {
  const ending = useRef(false);
  const endPackage = useCallback(() => {
    if (ending.current) return;
    const pkg = packageOf(plan.current.packageId);
    if (navigator.onLine === false) { finishIntoBreak(pkg.focusMinutes, 0); return; }
    // A page just woken may be counting a session another device has already finished.
    if (!isServerCurrent('pomodoro_checkpoint')) return;
    ending.current = true;
    const breakMinutes = packageBreakMinutes(pkg, pkg.focusMinutes);
    const next = breakTimer(breakMinutes);
    saveSessionOnce(finished(pkg.focusMinutes, 0), snapshot(next))
      .then((saved) => { if (saved) onBreak(next, breakMinutes); })
      .catch((error) => {
        console.warn('Could not save the finished session, trying again:', error);
        setTimeout(() => { ending.current = false; }, RETRY_END_MS);
      });
  }, [plan, finished, finishIntoBreak, snapshot, onBreak]);
  return { endPackage, ending };
}
