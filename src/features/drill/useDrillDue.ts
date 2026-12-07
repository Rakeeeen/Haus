import { useEffect, useState } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { isDrillDue } from '@/domain/drill/status';
import { asDrillState, EMPTY_DRILL, type DrillState } from '@/domain/drill/types';

/** If the server hasn't answered by then (no network), the device's own copy decides, so Haus never stays shut. */
const WAIT_MS = 6000;

/**
 * Only whether today's drill is still waiting: small, so the main page doesn't carry the questions. It shares
 * `useMorningDrill`'s Firestore listener (one per document).
 */
export function useDrillDue(now: Date = new Date()) {
  const [stored, , ready] = useFirebaseSync<DrillState>('morning_drill', EMPTY_DRILL);
  const [waitedOut, setWaitedOut] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaitedOut(true), WAIT_MS);
    return () => window.clearTimeout(t);
  }, []);
  return { known: ready || waitedOut, due: isDrillDue(asDrillState(stored), now) };
}
