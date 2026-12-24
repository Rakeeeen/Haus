import { useEffect, useState } from 'react';
import { usePrayer } from '@/data/usePrayer';
import { currentDayRole } from '@/data/dataScope';
import { useFridayGate } from '@/data/useFridayGate';
import { useWaterTally } from '@/data/useWaterTally';
import { waterClosedText } from '@/domain/waterDay';
import { pushUndo, valueStep } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

/** Today's water as the page uses it: the count, whether water is closed, and what can be done to it. */
export function useWaterDay() {
  const { times } = usePrayer();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const { glasses, setGlasses, history, phase, shown, drink, takeBack } = useWaterTally(currentDayRole(), times, now);
  const { friday, includedToday, includeToday } = useFridayGate(now);
  const fridayLocked = friday && !includedToday;

  const addGlass = () => {
    if (phase.open && !fridayLocked) drink(tr('A glass of water'));
  };

  // A glass drunk while water is closed still belongs to the day that just closed out.
  const addLateGlass = () => {
    if (!phase.open && phase.late && !fridayLocked) drink(tr('A late glass of water'));
  };

  const reset = () => {
    if (!phase.open || phase.late) return;
    setGlasses(0);
    if (glasses > 0) pushUndo({ label: tr('Reset the glasses'), undo: valueStep(setGlasses, 0, glasses) });
  };

  const undo = () => {
    if (phase.open) takeBack(tr('Removed a glass'));
  };

  return {
    glasses, history, shownGlasses: shown, fridayLocked, includeToday, addGlass, addLateGlass, reset, undo,
    isLocked: !phase.open,
    /** Shut, and a late glass may still be added to the day that closed. */
    takesLate: !phase.open && phase.late,
    /** At night after a fast the day is already filed: it can be taken back from, not emptied. */
    canReset: !phase.late,
    closedText: waterClosedText(phase),
    currentKey: phase.dayKey,
  };
}
