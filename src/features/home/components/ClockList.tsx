import React from 'react';
import { CLOCK_EMBLEMS } from '@/ui/clockEmblems';
import { PixelWallClock } from '@/ui/PixelWallClock';
import { hoursFromHome, offsetLabel } from '@/domain/clock';

export interface ClockEntry { id: keyof typeof CLOCK_EMBLEMS; label: string; timeZone: string }

/** A phone's world clocks: one line each, the city and how far it is from home on one side, its clock on the other. */
export const ClockList: React.FC<{ clocks: readonly ClockEntry[]; now?: Date }> = ({ clocks, now = new Date() }) => (
  <ul className="flex flex-col">
    {clocks.map(({ id, label, timeZone }) => (
      <li key={id} className="flex items-center justify-between gap-3 py-2.5 border-t border-ink/8">
        <span className="flex flex-col gap-1.5 font-mono-main uppercase tracking-wider leading-none">
          <span className="text-[12px] font-bold text-ink-soft">{label}</span>
          <span className="text-[10px] text-ink-mute">{offsetLabel(hoursFromHome(timeZone, now))}</span>
        </span>
        <span className="w-9 shrink-0"><PixelWallClock timeZone={timeZone} emblem={CLOCK_EMBLEMS[id]} width="100%" /></span>
      </li>
    ))}
  </ul>
);
