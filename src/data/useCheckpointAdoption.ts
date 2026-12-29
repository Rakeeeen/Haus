import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { CheckpointWriter } from '@/data/useCheckpointWriter';
import type { FocusPlan } from '@/data/useFocusPlan';
import { usePrayer } from '@/data/usePrayer';
import { afterAway, type Away } from '@/domain/focus/away';
import { packageOf } from '@/domain/focus/packages';
import { idleTimer, type TimerState } from '@/domain/focus/session';

/** Takes the saved timer onto this screen, on arrival and at every change made elsewhere (SPEC 6.11, 6.12). */
export function useCheckpointAdoption({ writer, plan, setPlan, sessionId, setBreakDuration, applyTimer, settle }: {
  writer: CheckpointWriter;
  plan: MutableRefObject<FocusPlan>;
  setPlan: (next: { packageId?: unknown; taskId?: string }) => void;
  sessionId: MutableRefObject<string | undefined>;
  setBreakDuration: (minutes: number) => void;
  applyTimer: (state: TimerState) => void;
  settle: (minutes: number, overtimeSeconds: number, endedAt: number, next: TimerState | null) => void;
}) {
  const { checkpoint, checkpointReady, setCheckpoint, instanceId } = writer;
  const { times } = usePrayer();
  const hydratedFromCheckpoint = useRef(false);
  const [hydrated, setHydrated] = useState(false);
  const [away, setAway] = useState<Extract<Away, { kind: 'ask' }> | null>(null);
  const dropAway = useCallback(() => setAway(null), []);

  const answerAway = useCallback((wasFocusing: boolean) => {
    if (!away) return;
    setAway(null);
    if (wasFocusing) settle(away.counted, away.overtime, away.endedAt, null);
    else settle(away.seen, 0, away.seenAt, null);
  }, [away, settle]);

  // On first mount, adopt whatever checkpoint exists (reload/crash recovery). After that, keep adopting later changes — except
  // this tab's own echoes. Anything external is adopted at once and unconditionally, so a remote Start/Pause/Done takes effect
  // on an already-open tab without a reload.
  //
  // Two things this must get right, both found the hard way:
  // 1. Wait for `checkpointReady`. The value is seeded from localStorage before Firestore confirms anything, and may be stale
  //    (a leftover "running" snapshot from a session that has since ended elsewhere). Worse, once adopted, this tab's own
  //    heartbeat writes a fresh `updatedAt`, so useFirebaseSync's "newest write wins" merge would reject Firestore's real
  //    correction for good, and the stale session would just keep ticking.
  // 2. `null` is a real value (idle), not "nothing yet": it must be applied too, so a genuine external clear (a discard elsewhere)
  //    takes this tab back to idle instead of leaving it as it was.
  useEffect(() => {
    if (!checkpointReady) return;
    const isFirstRun = !hydratedFromCheckpoint.current;
    hydratedFromCheckpoint.current = true;
    // Said together with the timer it adopts, so nothing takes the empty timer of the first moment for the real one.
    setHydrated(true);
    if (!isFirstRun && checkpoint?.writtenBy === instanceId.current) return;
    // Whatever was being asked about has been dealt with elsewhere, or is asked again below.
    setAway(null);
    sessionId.current = checkpoint?.id;
    if (!checkpoint) { applyTimer(idleTimer(packageOf(plan.current.packageId).focusMinutes)); return; }
    setPlan(checkpoint);
    // A break written before its length travelled with it is at least as long as what is left of it.
    const own = packageOf(checkpoint.packageId).breakMinutes;
    if (checkpoint.mode === 'break') setBreakDuration(checkpoint.breakMinutes ?? own ?? Math.max(5, Math.ceil(checkpoint.timeLeft / 60)));
    // A running snapshot is carried forward to now; one nothing has touched for a while is judged by what was away.
    const back = afterAway(checkpoint, new Date(), times);
    if (back.kind === 'carry') applyTimer(back.state);
    else if (back.kind === 'idle') { applyTimer(idleTimer(packageOf(checkpoint.packageId).focusMinutes)); setCheckpoint(null); }
    else if (back.kind === 'finish') settle(back.minutes, back.overtime, back.endedAt, back.next);
    else { applyTimer({ ...checkpoint, running: false }); setAway(back); }
  }, [checkpoint, checkpointReady, applyTimer, plan, setPlan]);

  return { hydrated, away, answerAway, dropAway };
}
