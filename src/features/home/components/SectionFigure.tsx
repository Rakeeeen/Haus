import React from 'react';
import type { ClockParts } from '@/domain/clock';
import type { SectionCard } from '@/features/home/sectionCards';
import { TaskDots } from '@/features/home/components/TaskDots';
import { MaskedValue } from '@/ui/MaskedValue';
import { PixelCount } from '@/ui/PixelCount';
import { PixelDigits } from '@/ui/PixelDigits';
import { byLang } from '@/lib/i18n';

const ROW = 'flex items-center';

/** A strip's figure, whatever it is made of: a clock, squares, dots, a hidden amount or a number. */
export const SectionFigure: React.FC<{ card: SectionCard; clock: ClockParts; totalPhysical: number }> = ({ card, clock, totalPhysical }) => {
  if (card.id === 'time') {
    return (
      <span className={`${ROW} gap-1.5`}>
        <PixelDigits mm={clock.hour} ss={clock.minute} color="var(--ink)" height="14px" flush />
        <span className="font-mono-main text-[10px] font-bold leading-none">{byLang(clock.period, clock.period === 'PM' ? 'م' : 'ص')}</span>
      </span>
    );
  }
  if (card.count) return <span className={ROW}><PixelCount value={card.count.value} of={card.count.of} height={18} /></span>;
  if (card.dots) return <TaskDots progress={card.dots} />;
  if (card.id === 'finance' && totalPhysical > 0) {
    return (
      <span className={`${ROW} font-mono-main text-[18px] lg:text-[20px] font-black`}>
        <MaskedValue pressThrough align="start-center-phone" className="leading-none">{card.metric}</MaskedValue>
      </span>
    );
  }
  return <span className="font-mono-main text-[16px] lg:text-[18px] font-black block truncate">{card.metric}</span>;
};
