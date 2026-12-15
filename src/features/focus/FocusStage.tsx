import React from 'react';
import { useFocusLock } from '@/data/useFocusLock';
import { usePomodoro } from '@/data/usePomodoro';
import { packageOf } from '@/domain/focus/packages';
import { sessionCaption } from '@/domain/focus/sessionCaption';
import { FocusControls } from '@/features/focus/FocusControls';
import { FocusFaces } from '@/features/focus/FocusFaces';
import { FocusTaskPicker } from '@/features/focus/FocusTaskPicker';
import { FocusToday } from '@/features/focus/FocusToday';
import { timerColor } from '@/features/focus/timerColor';
import { tr } from '@/lib/i18n';

/** One line over the clock saying what this stretch is — or why none can start. Always there, so nothing jumps. */
const StatusLine: React.FC = () => {
  const { mode, isOvertime, running, focusDuration, breakDuration, packageId } = usePomodoro();
  const { fridayLocked, nightLocked } = useFocusLock();
  const locked = !running && !isOvertime && (fridayLocked || nightLocked);
  const text = locked ? (fridayLocked ? tr('Include today from the Water page first') : tr('Reopens at Fajr'))
    : isOvertime ? tr('Over-focusing')
      : sessionCaption(mode, { focus: focusDuration, rest: breakDuration, packageBreak: packageOf(packageId).breakMinutes });
  return (
    <p className="text-[14px] font-bold text-ink-mute text-center" style={isOvertime ? { color: timerColor(mode, true) } : undefined}>{text}</p>
  );
};

/**
 * The timer in one card — the task, the clock, the buttons, each in its own band — and today's sessions beside it
 * (under it on a narrow screen).
 */
export const FocusStage: React.FC = () => (
  <section className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
    <div className="card !p-0 min-w-0">
      <div className="p-4 sm:px-6 border-b border-ink/10">
        <FocusTaskPicker />
      </div>
      <div className="px-4 py-8 flex flex-col items-center gap-4">
        <StatusLine />
        <div className="w-full max-w-[420px]"><FocusFaces /></div>
      </div>
      <div className="p-4 sm:px-6 border-t border-ink/10">
        <FocusControls />
      </div>
    </div>
    <FocusToday />
  </section>
);
