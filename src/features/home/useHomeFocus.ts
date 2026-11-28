import { usePomodoro } from '@/data/usePomodoro';

/** The timer as Home's cards, greeting and dialogs need it. */
export function useHomeFocus() {
  const pomodoro = usePomodoro();
  const running = pomodoro.running || pomodoro.isOvertime;
  const minutes = pomodoro.weekStats?.[pomodoro.todayIdx]?.minutes || 0;
  const totalSecs = (pomodoro.mode === 'focus' ? pomodoro.focusDuration : pomodoro.breakDuration) * 60;
  // Started and with progress, but not ticking — different from "never started" (time left equals the whole session).
  const paused = !pomodoro.running && !pomodoro.isOvertime && pomodoro.timeLeft > 0 && pomodoro.timeLeft < totalSecs;
  return { pomodoro, running, paused, minutes, hours: (minutes / 60).toFixed(1).replace('.0', ''), totalSecs };
}
