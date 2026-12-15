import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { hourglassSand } from '@/domain/focus/hourglass';
import { TimerFaces } from '@/ui/TimerFaces';
import { timerColor } from '@/features/focus/timerColor';

/** The running session's clock, at the Focus page's size. */
export const FocusFaces: React.FC = () => {
  const { timeLeft, overtime, isOvertime, running, mode, focusDuration, breakDuration } = usePomodoro();
  const sessionSeconds = focusDuration * 60;
  const totalSeconds = mode === 'focus' ? sessionSeconds : breakDuration * 60;
  return (
    <TimerFaces
      size="page"
      color={timerColor(mode, isOvertime)}
      reading={{
        seconds: isOvertime ? overtime : timeLeft,
        elapsed: isOvertime ? sessionSeconds + overtime : totalSeconds - timeLeft,
        sand: hourglassSand(timeLeft, totalSeconds, mode, isOvertime),
        mode, running, overtime: isOvertime,
      }}
    />
  );
};
