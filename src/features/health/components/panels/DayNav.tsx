import React from 'react';
import { shiftDay } from '@/domain/health/log';
import { dayTitle } from '@/features/health/dayTitle';
import { IconButton } from '@/ui/Button';
import { IconChevronRight } from '@/ui/icons';
import { FluidWidth } from '@/ui/FluidSize';
import { tr } from '@/lib/i18n';

/** Turning from day to day; never past today. */
export const DayNav: React.FC<{ day: string; today: string; onDay: (day: string) => void }> = ({ day, today, onDay }) => (
  <div className="spring-group flex items-center gap-2">
    <IconButton aria-label={tr('Previous day')} onClick={() => onDay(shiftDay(day, -1))}><IconChevronRight size={14} className="ltr:rotate-180" /></IconButton>
    <FluidWidth><span className="px-2 text-[16px] font-bold">{dayTitle(day, today)}</span></FluidWidth>
    <IconButton aria-label={tr('Next day')} disabled={day >= today} onClick={() => onDay(shiftDay(day, 1))}><IconChevronRight size={14} className="rtl:rotate-180" /></IconButton>
  </div>
);
