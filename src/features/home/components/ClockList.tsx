import React from 'react';
import { CLOCK_EMBLEMS } from '@/ui/clockEmblems';
import { PixelWallClock } from '@/ui/PixelWallClock';
import { hoursFromHome, offsetLabel } from '@/domain/clock';

export interface ClockEntry { id: keyof typeof CLOCK_EMBLEMS; label: string; timeZone: string }

/** A phone's world clocks, one under another and a line each, so all of them fit the card: the city, how far it is from home, its clock. */
export const ClockList: React.FC<{ clocks: readonly ClockEntry[]; now?: Date }> = ({ clocks, now = new Date() }) => (
  <ul className="flex flex-col">
    {clocks.map(({ id, label, timeZone }) => (
      <li key={id} className="flex items-center justify-between gap-3 py-2 border-t border-ink/8">
        <span className="flex items-baseline gap-3 min-w-0 font-mono-main leading-none">
          <span className="text-[14px] font-bold uppercase tracking-wider text-ink-soft">{label}</span>
          <span className="text-[14px] text-ink-mute truncate">{offsetLabel(hoursFromHome(timeZone, now))}</span>
        </span>
        <span className="w-8 shrink-0"><PixelWallClock timeZone={timeZone} emblem={CLOCK_EMBLEMS[id]} width="100%" /></span>
      </li>
    ))}
  </ul>
);
