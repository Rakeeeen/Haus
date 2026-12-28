import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { hourglassSand } from '@/domain/focus/hourglass';
import { TimerFaces } from '@/ui/TimerFaces';
import { timerColor } from '@/features/focus/timerColor';

/** The running session's clock, at the Focus page's size. */
export const FocusFaces: React.FC<{ size?: 'page' | 'full' }> = ({ size = 'page' }) => {
  const { timeLeft, overtime, isOvertime, running, mode, focusDuration, breakDuration } = usePomodoro();
  const sessionSeconds = focusDuration * 60;
  const totalSeconds = mode === 'focus' ? sessionSeconds : breakDuration * 60;
  return (
    <TimerFaces
      size={size}
      color={timerColor(mode, isOvertime)}
      reading={{
        seconds: isOvertime ? overtime : timeLeft,
        elapsed: isOvertime ? sessionSeconds + overtime : totalSeconds - timeLeft,
        // Overtime follows a focus session only, so the dial's turn is the session's length either way.
        total: isOvertime ? sessionSeconds : totalSeconds,
        sand: hourglassSand(timeLeft, totalSeconds, mode, isOvertime),
        mode, running, overtime: isOvertime,
      }}
    />
  );
};
