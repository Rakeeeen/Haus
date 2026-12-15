import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { FocusControls } from '@/features/focus/FocusControls';
import { FocusFaces } from '@/features/focus/FocusFaces';
import { FocusTaskPicker } from '@/features/focus/FocusTaskPicker';
import { FocusToday } from '@/features/focus/FocusToday';
import { timerColor } from '@/features/focus/timerColor';
import { tr } from '@/lib/i18n';

/**
 * The timer, standing on the page by itself: what it is on, the clock, one row to run it, and what today has added up to.
 * No card and no form — the clock is the only large thing here.
 */
export const FocusStage: React.FC = () => {
  const { mode, isOvertime } = usePomodoro();
  return (
    <section className="flex flex-col items-center text-center gap-6 sm:gap-7 pb-4">
      <FocusTaskPicker />
      <div className="w-full flex flex-col items-center gap-2">
        {/* Only said when it isn't the plain case: a focus session needs no name on the Focus page. */}
        <p className="h-4 text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: timerColor(mode, isOvertime) }}>
          {isOvertime ? tr('Over-focusing') : mode === 'break' ? tr('Break time') : ''}
        </p>
        <div className="w-full max-w-[640px]"><FocusFaces /></div>
      </div>
      <FocusControls />
      <FocusToday />
    </section>
  );
};
