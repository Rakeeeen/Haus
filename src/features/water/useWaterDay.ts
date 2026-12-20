import { useEffect, useState } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import { currentDayRole } from '@/data/dataScope';
import { useFridayGate } from '@/data/useFridayGate';
import { isWaterClosedFor, closedWaterDayKey } from '@/domain/dayRules';
import { applyLateGlass } from '@/domain/water';
import { pushUndo, valueStep } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

/** Today's water as the page uses it: the count, whether water is closed, and the four things that can be done to it. */
export function useWaterDay() {
  const [glasses, setGlasses] = useFirebaseSync<number>('hydration_glasses', 0);
  const [history, setHistory] = useFirebaseSync<Record<string, number>>('hydration_history', {});
  const [lastResetDate] = useFirebaseSync<string>('system_last_reset_date', '');
  // Day is archived/reset at the real Maghrib time (from the prayer API, refreshed
  // daily) and reopens at the real Fajr time. Locking adds during this window prevents
  // new water from being misattributed to the day that was just closed out.
  const { times } = usePrayer();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const role = currentDayRole();
  const isLocked = isWaterClosedFor(role, times, now);
  const { friday, includedToday, includeToday } = useFridayGate(now);
  const fridayLocked = friday && !includedToday;

  // A glass drunk while water is closed still belongs to the day that just closed out.
  const closedDayKey = closedWaterDayKey(role, times, now);
  // While water is closed the live counter is zeroed and the day's tally sits in history.
  const shownGlasses = isLocked ? glasses + (history[closedDayKey] || 0) : glasses;

  const addGlass = () => {
    if (isLocked || fridayLocked) return;
    const before = glasses;
    setGlasses((g) => g + 1);
    pushUndo({ label: tr('A glass of water'), undo: valueStep(setGlasses, before + 1, before) });
  };

  const addLateGlass = () => {
    if (!isLocked || fridayLocked) return;
    const next = applyLateGlass({ glasses, history }, lastResetDate, closedDayKey);
    const before = { glasses, history };
    if (next.glasses !== glasses) setGlasses((g) => g + 1);
    else setHistory((h) => ({ ...h, [closedDayKey]: (h[closedDayKey] || 0) + 1 }));
    pushUndo({ label: tr('A late glass of water'), undo: valueStep((v: typeof before) => { setGlasses(v.glasses); setHistory(v.history); }, next, before) });
  };

  const reset = () => {
    if (isLocked) return;
    const before = glasses;
    setGlasses(0);
    if (before > 0) pushUndo({ label: tr('Reset the glasses'), undo: valueStep(setGlasses, 0, before) });
  };

  const undo = () => {
    if (isLocked || glasses <= 0) return;
    const before = glasses;
    setGlasses((g) => Math.max(0, g - 1));
    pushUndo({ label: tr('Removed a glass'), undo: valueStep(setGlasses, before - 1, before) });
  };

  return {
    glasses, history, shownGlasses, isLocked, fridayLocked, includeToday, addGlass, addLateGlass, reset, undo,
    /** The day the count belongs to: today's, or the one Maghrib just closed. */
    currentKey: isLocked ? closedDayKey : now.toDateString(),
  };
}
