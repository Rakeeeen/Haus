import React from 'react';
import type { PersonShare } from '@/domain/focus/everyone';
import { durationLabel } from '@/domain/focus/taskTime';
import { shownName } from '@/lib/i18n';

/** Who put in how long, a line to each person. */
export const TimeByPerson: React.FC<{ shares: ReadonlyArray<PersonShare> }> = ({ shares }) => (
  <ul className="flex flex-col">
    {shares.map((share) => (
      <li key={share.key} className="flex items-baseline justify-between gap-4 py-1.5 border-b border-ink/8 last:border-b-0">
        <span dir="auto" className="min-w-0 truncate text-[14px] font-semibold">{shownName(share.name)}</span>
        <span className="shrink-0 font-mono-main text-[14px] text-ink-mute tabular-nums">{durationLabel(share.minutes)}</span>
      </li>
    ))}
  </ul>
);
