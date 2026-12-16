import React from 'react';
import { tr } from '@/lib/i18n';
import { IconArrowLeft, IconChevronRight } from '@/ui/icons';
import { isRtl } from '@/lib/lang';

/**
 * Yesterday, today and tomorrow's aim, read in the page's direction with an arrow between each: where the habit was, where it
 * is, and the step it should take next (in purple, like the chart's arrow). Values come written as the page says them.
 */
export const GrowthSteps: React.FC<{ yesterday: string; today: string; tomorrow: string }> = ({ yesterday, today, tomorrow }) => {
  // Time runs the way the page reads: leftward in Arabic.
  const Arrow = isRtl() ? IconArrowLeft : IconChevronRight;
  const steps = [
    { label: tr('Yesterday'), value: yesterday, tone: 'text-ink-mute' },
    { label: tr('Today'), value: today, tone: 'text-ink' },
    { label: tr('Tomorrow'), value: tomorrow, tone: 'text-[var(--sepia-mark)]' },
  ];
  return (
    <div className="flex flex-wrap items-end gap-x-2 gap-y-3 sm:gap-x-6">
      {steps.map((step, i) => (
        <React.Fragment key={step.label}>
          {i > 0 && <Arrow size={18} className="shrink-0 mb-2 text-ink-faint" aria-hidden="true" />}
          <div className="flex flex-col gap-1">
            <span className="font-sans-main text-sm font-bold text-ink-mute">{step.label}</span>
            <span className={`font-sans-main font-black leading-tight whitespace-nowrap ${i === 1 ? 'text-xl sm:text-3xl' : 'text-base sm:text-xl'} ${step.tone}`}>{step.value}</span>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
};
