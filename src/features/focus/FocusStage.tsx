import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { FocusControls } from '@/features/focus/FocusControls';
import { FocusFaces } from '@/features/focus/FocusFaces';
import { FocusHeading } from '@/features/focus/FocusHeading';
import { FocusTaskPicker } from '@/features/focus/FocusTaskPicker';
import { FocusToday } from '@/features/focus/FocusToday';
import { timerColor } from '@/features/focus/timerColor';
import { useFocusStage } from '@/features/focus/useFocusStage';
import { ProgressBar } from '@/ui/ProgressBar';

/**
 * One card with the clock as its subject: what is happening above it, how far through and on which task under it, and the
 * one thing to do at its foot. Today's sessions stand beside it, as tall as they need (under it on a narrow screen).
 */
export const FocusStage: React.FC = () => {
  const { mode, isOvertime } = usePomodoro();
  // The bar is the clock's own colour when that says something: the break's softer tone, the overtime warning.
  const tone = mode === 'break' || isOvertime ? timerColor(mode, isOvertime) : undefined;
  const { state, progress } = useFocusStage();
  return (
    <section className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-stretch">
      <div className="card !p-0 min-w-0 flex flex-col">
        <FocusHeading state={state} />
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 pb-8 sm:py-6">
          <div className="w-full max-w-[520px]"><FocusFaces /></div>
          <div className="w-full max-w-[360px]">
            <ProgressBar value={progress} color={tone} />
          </div>
          <FocusTaskPicker />
        </div>
        <div className="p-6 border-t border-ink/10">
          <FocusControls state={state} />
        </div>
      </div>
      <FocusToday />
    </section>
  );
};
