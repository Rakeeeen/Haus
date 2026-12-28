import { useFocusLock } from '@/data/useFocusLock';
import { usePomodoro } from '@/data/usePomodoro';
import { focusStage, keepsPage, takesPage } from '@/domain/focus/stage';

// Remembered across visits: a card given the page is found so, in its pause or its break too.
let leftWide = false;

/** The card's state, and whether it has the page, from the timer and the locks. */
export function useFocusStage() {
  const { mode, running, isOvertime, timeLeft, focusDuration, breakDuration } = usePomodoro();
  const { fridayLocked, nightLocked } = useFocusLock();
  const total = (mode === 'focus' ? focusDuration : breakDuration) * 60;
  const state = focusStage({ mode, running, isOvertime, timeLeft, total, fridayLocked, nightLocked });
  leftWide = keepsPage(leftWide, state, takesPage({ mode, running, isOvertime, timeLeft, total }));
  return { state, wide: leftWide };
}
