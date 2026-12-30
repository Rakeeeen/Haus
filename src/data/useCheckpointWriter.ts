import { useCallback, useRef, type MutableRefObject } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import type { FocusPlan } from '@/data/useFocusPlan';
import type { FocusCheckpoint, TimerState } from '@/domain/focus/session';

/**
 * The checkpoint: a snapshot of the timer in Firestore, so a reload or crash mid-session doesn't lose everything since the
 * last completed session (once ~5 h of focus was lost because nothing was saved until "take a break"/"save").
 *
 * `writtenBy` tags who wrote it — a random id per tab load. It is how this tab tells its own write echoing back through
 * Firestore's listener from another device's change: comparing values doesn't work, a remote pause a second after a remote
 * start writes a value this tab could have produced.
 */
export function useCheckpointWriter({ plan, sessionId, breakLength, liveTimer }: {
  plan: MutableRefObject<FocusPlan>;
  sessionId: MutableRefObject<string | undefined>;
  breakLength: MutableRefObject<number>;
  liveTimer: MutableRefObject<TimerState>;
}) {
  const [checkpoint, setCheckpoint, checkpointReady] = useFirebaseSync<FocusCheckpoint | null>('pomodoro_checkpoint', null);
  const instanceId = useRef<string>(crypto.randomUUID());
  const lastWrite = useRef(0);
  /** While a press is being saved, the save itself writes the checkpoint: one written first would make it give up. */
  const saving = useRef(false);

  /** The timer and its plan, as the checkpoint holds them. */
  const snapshot = useCallback((state: TimerState): FocusCheckpoint => {
    lastWrite.current = Date.now();
    const length = state.mode === 'break' ? { breakMinutes: state.breakMinutes ?? breakLength.current } : {};
    // The session's id stays with its break too: what is announced about either is named after it (focusEventId).
    const id = sessionId.current ? { id: sessionId.current } : {};
    return { ...state, ...length, ...plan.current, ...id, writtenBy: instanceId.current, at: lastWrite.current };
  }, [plan, sessionId, breakLength]);
  const writeCheckpoint = useCallback((state: TimerState = liveTimer.current) => {
    if (!saving.current) setCheckpoint(snapshot(state));
  }, [liveTimer, setCheckpoint, snapshot]);

  return { checkpoint, setCheckpoint, checkpointReady, instanceId, lastWrite, saving, snapshot, writeCheckpoint };
}

export type CheckpointWriter = ReturnType<typeof useCheckpointWriter>;
