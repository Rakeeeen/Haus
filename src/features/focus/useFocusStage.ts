import { useFocusLock } from '@/data/useFocusLock';
import { usePomodoro } from '@/data/usePomodoro';
import { focusStage, stageProgress } from '@/domain/focus/stage';

/** The card's state and how far through it is, from the timer and the locks. */
export function useFocusStage() {
  const { mode, running, isOvertime, timeLeft, focusDuration, breakDuration } = usePomodoro();
  const { fridayLocked, nightLocked } = useFocusLock();
  const total = (mode === 'focus' ? focusDuration : breakDuration) * 60;
  return {
    state: focusStage({ mode, running, isOvertime, timeLeft, total, fridayLocked, nightLocked }),
    progress: stageProgress({ isOvertime, timeLeft, total }),
  };
}
