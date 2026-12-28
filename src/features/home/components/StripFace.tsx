import React from 'react';
import type { ClockParts } from '@/domain/clock';
import type { SectionCard } from '@/features/home/sectionCards';
import { SectionFigure } from '@/features/home/components/SectionFigure';

/** A closed strip: the section's drawing and name, and its figure at the far end, all on one middle line. */
export const StripFace: React.FC<{ card: SectionCard; clock: ClockParts; totalPhysical: number; waterFillLevel: number }> = ({ card, clock, totalPhysical, waterFillLevel }) => {
  const { Vector } = card;
  return (
    <span className="h-full w-full flex items-center gap-4 px-6">
      <span className="grid place-items-center w-9 h-9 shrink-0 text-ink"><Vector size={30} {...(card.id === 'water' ? { fillLevel: waterFillLevel } : {})} /></span>
      <span className="text-[17px] font-black leading-normal">{card.title}</span>
      <span className="ms-auto flex items-center gap-3 min-w-0">
        {card.note && <span className="text-[14px] font-bold text-ink-mute leading-normal truncate">{card.note}</span>}
        {/* A page's name is words, not a figure. */}
        {card.id === 'pages'
          ? <span dir="auto" className="text-[14px] font-bold text-ink-mute leading-normal truncate">{card.metric}</span>
          : <SectionFigure card={card} clock={clock} totalPhysical={totalPhysical} />}
      </span>
    </span>
  );
};
