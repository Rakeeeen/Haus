import React from 'react';
import { CLOCK_EMBLEMS } from '@/ui/clockEmblems';
import { PixelWallClock } from '@/ui/PixelWallClock';
import { hoursFromHome, offsetLabel } from '@/domain/clock';

export interface ClockEntry { id: keyof typeof CLOCK_EMBLEMS; label: string; timeZone: string }

/** A phone's world clocks, a line each, so all of them fit the card: its clock and city at the start, how far it is from home at the end. */
export const ClockList: React.FC<{ clocks: readonly ClockEntry[]; now?: Date }> = ({ clocks, now = new Date() }) => (
  <ul className="flex flex-col">
    {clocks.map(({ id, label, timeZone }) => (
      <li key={id} className="flex items-center justify-between gap-3 py-2 border-t border-ink/8 font-mono-main leading-none">
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 shrink-0"><PixelWallClock timeZone={timeZone} emblem={CLOCK_EMBLEMS[id]} width="100%" /></span>
          <span className="text-[14px] uppercase tracking-wider text-ink-soft truncate">{label}</span>
        </span>
        <span className="shrink-0 text-[14px] text-ink-mute">{offsetLabel(hoursFromHome(timeZone, now))}</span>
      </li>
    ))}
  </ul>
);
