import { useCallback, useMemo } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useHijriShift } from '@/data/useHijriShift';
import { waterMarkerKey, type DayRole } from '@/domain/dayRules';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import type { Fasting } from '@/domain/fasting';
import { addToDay, applyLateGlass } from '@/domain/water';
import { dayTally, waterPhase } from '@/domain/waterDay';
import { pushUndo, valueStep } from '@/lib/undoStack';

/** What this person said about their fasting, with Egypt's Hijri date for Ramadan to go by. */
export function useFasting() {
  const [said, setSaid, ready] = useFirebaseSync<Fasting>('water_fasting', {});
  const hijriShift = useHijriShift();
  const fasting = useMemo<Fasting>(() => ({ ...said, hijriShift }), [said, hijriShift]);
  const change = useCallback((next: (was: Fasting) => Fasting) => setSaid((was) => {
    const { hijriShift: _, ...kept } = next({ ...was, hijriShift });
    return kept;
  }), [setSaid, hijriShift]);
  return [fasting, change, ready] as const;
}

/** The water day as every screen reads it: its count, where it stands, and a glass more or less. */
export function useWaterTally(role: DayRole, times: PrayerTimes | undefined, now: Date) {
  const [glasses, setGlasses, glassesReady] = useFirebaseSync<number>('hydration_glasses', 0);
  const [history, setHistory] = useFirebaseSync<Record<string, number>>('hydration_history', {});
  const [closedDay] = useFirebaseSync<string>(waterMarkerKey(role), '');
  const [fasting, , fastingReady] = useFasting();
  const phase = waterPhase(role, times, fasting, now);

  /** One glass, where it belongs just now: the live count, or the day the history already holds. */
  const drink = (label: string) => {
    const toHistory = phase.late && applyLateGlass({ glasses, history }, closedDay, phase.dayKey).glasses === glasses;
    if (toHistory) {
      setHistory((h) => addToDay(h, phase.dayKey, 1));
      pushUndo({ label, undo: valueStep(setHistory, addToDay(history, phase.dayKey, 1), history) });
    } else {
      setGlasses((g) => g + 1);
      pushUndo({ label, undo: valueStep(setGlasses, glasses + 1, glasses) });
    }
  };

  /** The last glass taken back, from wherever the day's count holds it. */
  const takeBack = (label: string) => {
    if (glasses > 0) {
      setGlasses((g) => Math.max(0, g - 1));
      pushUndo({ label, undo: valueStep(setGlasses, glasses - 1, glasses) });
    } else if (phase.late && (history[phase.dayKey] || 0) > 0) {
      setHistory((h) => addToDay(h, phase.dayKey, -1));
      pushUndo({ label, undo: valueStep(setHistory, addToDay(history, phase.dayKey, -1), history) });
    }
  };

  return {
    glasses, setGlasses, history, phase, drink, takeBack,
    shown: dayTally({ glasses, history }, phase),
    /** The count and the fasting are the server's: safe to act on. */
    ready: glassesReady && fastingReady,
  };
}
