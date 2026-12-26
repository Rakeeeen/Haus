import React from 'react';
import { OrganDisc } from '@/shared/health/OrganDisc';
import { ListRow } from '@/ui/ListRow';

/** What one vessel feeds. */
export interface OrganReading { name: string; figure: React.ReactNode; line: string }

export type Side = 'left' | 'right';

/** Half the disc: it sits centred on the vessel's end. */
const REACH = 46;

/**
 * An organ of the picture: the disc on its vessel's end and its words outward of it (under it on a phone). Pressed, the
 * page below is about it. Laid out left to right whatever the language, since its side of the heart is a physical one.
 */
export const OrganNode: React.FC<OrganReading & {
  share: number; chosen: boolean; side: Side; place: React.CSSProperties; icon: React.ReactNode; onChoose: () => void;
}> = ({ name, figure, line, share, chosen, side, place, icon, onChoose }) => (
  <ListRow dir="ltr" onClick={onChoose} aria-pressed={chosen} style={{ ...place, '--reach': `${side === 'right' ? -REACH : REACH}px` } as React.CSSProperties}
    className={`!w-auto !p-0 !rounded-card !bg-transparent !flex-col !gap-2 md:!absolute md:top-[var(--y)] md:-translate-y-1/2 md:translate-x-[var(--reach)] md:!gap-3 ${
      side === 'right' ? 'md:!flex-row md:left-[var(--x)]' : 'md:!flex-row-reverse md:right-[var(--x)]'}`}>
    <OrganDisc share={share} chosen={chosen}>{icon}</OrganDisc>
    <span dir="auto" className={`flex flex-col items-center whitespace-nowrap ${side === 'right' ? 'md:items-start' : 'md:items-end'}`}>
      <span className={`text-[14px] ${chosen ? 'font-bold text-ink' : 'text-ink-mute'}`}>{name}</span>
      <span className="font-mono-main text-3xl font-black text-ink leading-[1.15]">{figure}</span>
      <span className="text-[14px] text-ink-mute">{line}</span>
    </span>
  </ListRow>
);
