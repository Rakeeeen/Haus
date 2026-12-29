import { useCallback, useMemo } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useHijriShift } from '@/data/useHijriShift';
import { setDayWater, waterHistoryKey, type DaySnapshot } from '@/domain/dailyHistory';
import { waterMarkerKey, type DayRole } from '@/domain/dayRules';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import type { Fasting } from '@/domain/fasting';
import { addToDay, applyLateGlass } from '@/domain/water';
import { useWaterGoal } from '@/data/useWaterGoal';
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
  const [goal] = useWaterGoal();
  const [fasting, , fastingReady] = useFasting();
  const phase = waterPhase(role, times, fasting, now);

  const [, setDaily] = useFirebaseSync<Record<string, DaySnapshot>>('daily_history', {});
  // The day's record follows every change made here, down as well as up (SPEC 4.14).
  const note = (count: number) => setDaily((was) => setDayWater(was, waterHistoryKey(phase.dayKey), count));
  const setCount = (next: number) => { setGlasses(next); note(next); };
  const setFiled = (next: Record<string, number>) => { setHistory(next); note(next[phase.dayKey] ?? 0); };

  /** The day has its glasses: no more go in, from any screen (SPEC 5.5). */
  const full = dayTally({ glasses, history }, phase) >= goal;

  /** One glass, where it belongs just now: the live count, or the day the history already holds. */
  const drink = (label: string) => {
    if (full) return;
    const toHistory = phase.late && applyLateGlass({ glasses, history }, closedDay, phase.dayKey).glasses === glasses;
    if (toHistory) {
      setHistory((h) => ((h[phase.dayKey] ?? 0) >= goal ? h : addToDay(h, phase.dayKey, 1)));
      note((history[phase.dayKey] ?? 0) + 1);
      pushUndo({ label, undo: valueStep(setFiled, addToDay(history, phase.dayKey, 1), history) });
    } else {
      setGlasses((g) => Math.min(goal, g + 1));
      note(glasses + 1);
      pushUndo({ label, undo: valueStep(setCount, glasses + 1, glasses) });
    }
  };

  /** The last glass taken back, from wherever the day's count holds it. */
  const takeBack = (label: string) => {
    if (glasses > 0) {
      setGlasses((g) => Math.max(0, g - 1));
      note(glasses - 1);
      pushUndo({ label, undo: valueStep(setCount, glasses - 1, glasses) });
    } else if (phase.late && (history[phase.dayKey] || 0) > 0) {
      setHistory((h) => addToDay(h, phase.dayKey, -1));
      note(history[phase.dayKey] - 1);
      pushUndo({ label, undo: valueStep(setFiled, addToDay(history, phase.dayKey, -1), history) });
    }
  };

  /** The count emptied. */
  const empty = (label: string) => {
    if (glasses <= 0) return;
    setCount(0);
    pushUndo({ label, undo: valueStep(setCount, 0, glasses) });
  };

  return {
    glasses, history, goal, phase, drink, takeBack, empty, full,
    shown: dayTally({ glasses, history }, phase),
    /** The count and the fasting are the server's: safe to act on. */
    ready: glassesReady && fastingReady,
  };
}
