import { useCallback, useRef, useState } from 'react';
import type { TimerState } from '@/domain/focus/session';

/** The break's length until a session sets its own. */
const FIRST_BREAK_MINUTES = 5;

type Numbers = Omit<TimerState, 'breakMinutes'>;

/** The same object when nothing in it changes, so React draws nothing again. */
const merged = (was: Numbers, next: Partial<Numbers>): Numbers =>
  ((Object.keys(next) as (keyof Numbers)[]).every((key) => was[key] === next[key]) ? was : { ...was, ...next });

/**
 * The timer's five numbers on this device, which change together, and the break's length. `applyTimer` puts a whole state
 * at once; `set` changes some of them.
 */
export function useTimerState(focusMinutes: number) {
  const [breakDuration, setBreakMinutes] = useState(FIRST_BREAK_MINUTES);
  const breakLength = useRef(breakDuration);
  const setBreakDuration = useCallback((minutes: number) => { breakLength.current = minutes; setBreakMinutes(minutes); }, []);
  const [timer, setTimer] = useState<Numbers>({ timeLeft: focusMinutes * 60, running: false, mode: 'focus', overtime: 0, isOvertime: false });
  const set = useCallback((next: Partial<Numbers>) => setTimer((was) => merged(was, next)), []);
  const applyTimer = useCallback(({ timeLeft, overtime, isOvertime, mode, running, breakMinutes }: TimerState) => {
    if (mode === 'break' && breakMinutes) setBreakDuration(breakMinutes);
    set({ timeLeft, overtime, isOvertime, mode, running });
  }, [set, setBreakDuration]);
  return { ...timer, set, applyTimer, breakDuration, breakLength, setBreakDuration };
}
