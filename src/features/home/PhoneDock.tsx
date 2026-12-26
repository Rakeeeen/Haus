import React from 'react';
import { PixelDigits } from '@/ui/PixelDigits';
import { MaskedValue } from '@/ui/MaskedValue';
import { PixelCount } from '@/ui/PixelCount';
import { Collapse } from '@/ui/Collapse';
import type { ClockParts } from '@/domain/clock';
import type { DockCard } from '@/features/home/Dock';
import type { CardId } from '@/features/home/useCardSelection';
import { useDoubleTap } from '@/features/home/useDoubleTap';
import { tr } from '@/lib/i18n';

/** Names short enough for the open card of the bar. */
const SHORT: Partial<Record<CardId, string>> = { pomodoro: tr('Focus'), finance: tr('Money') };
const FIGURE = 'font-mono-main text-[14px] font-black leading-none whitespace-nowrap';

const CellValue: React.FC<{ card: DockCard; clock: ClockParts; totalPhysical: number }> = ({ card, clock, totalPhysical }) => {
  if (card.id === 'time') return <PixelDigits mm={clock.hour} ss={clock.minute} color="var(--ink)" height="11px" flush />;
  if (card.count) return <PixelCount value={card.count.value} of={card.count.of} height={12} />;
  if (card.id === 'finance' && totalPhysical > 0) return <MaskedValue pressThrough align="start-center-phone" className="font-mono-main text-[12px] font-black leading-none whitespace-nowrap">{card.metric}</MaskedValue>;
  return <span className={FIGURE}>{card.short ?? card.metric}</span>;
};

/**
 * Home's dock on a phone: the same cards as one low bar under the thumb, so the big card has the screen. Each card is its
 * drawing; the one shown opens beside it to its name and figure (and so does a card with something running). A tap shows a
 * card, a second tap does its job (a glass of water, or its page).
 */
export const PhoneDock: React.FC<{
  cards: DockCard[];
  activeCardId: CardId;
  clock: ClockParts;
  totalPhysical: number;
  onPick: (id: CardId) => void;
  onOpen: (card: DockCard, e: React.MouseEvent) => void;
}> = ({ cards, activeCardId, clock, totalPhysical, onPick, onOpen }) => {
  const isSecondTap = useDoubleTap();
  return (
    <nav aria-label={tr('Cards')} className="fixed inset-x-0 bottom-0 z-40 bg-paper/97 border-t border-ink/10 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-1">
        {cards.map((card) => {
          const active = card.id === activeCardId;
          const open = active || !!card.live;
          return (
            <button
              key={card.id}
              data-dock-card={card.id}
              type="button"
              aria-pressed={active}
              aria-label={card.title}
              onClick={(e) => (isSecondTap(card.id) ? onOpen(card, e) : onPick(card.id))}
              className={`h-14 min-w-11 flex items-center justify-center rounded-2xl border px-2 select-none transition-colors duration-200 ${
                active ? 'border-ink bg-paper-dark text-ink' : 'border-transparent text-ink-mute'
              }`}
            >
              <span className="grid place-items-center w-7 h-7 shrink-0"><card.Vector size={28} /></span>
              <Collapse side open={open}>
                <span className="flex flex-col items-start gap-1 ps-2 pe-1 w-max">
                  <span className="font-sans-main text-[14px] font-black leading-none whitespace-nowrap">{SHORT[card.id] ?? card.title}</span>
                  <CellValue card={card} clock={clock} totalPhysical={totalPhysical} />
                </span>
              </Collapse>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
