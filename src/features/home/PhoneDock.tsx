import React from 'react';
import { PixelDigits } from '@/ui/PixelDigits';
import { MaskedValue } from '@/ui/MaskedValue';
import { PixelCount } from '@/ui/PixelCount';
import type { ClockParts } from '@/domain/clock';
import type { DockCard } from '@/features/home/Dock';
import type { CardId } from '@/features/home/useCardSelection';
import { useDoubleTap } from '@/features/home/useDoubleTap';
import { tr } from '@/lib/i18n';

/** Names that fit a fifth of a phone's width. */
const SHORT: Partial<Record<CardId, string>> = { pomodoro: tr('Focus'), finance: tr('Money') };
const FIGURE = 'font-mono-main text-[14px] font-black leading-none truncate max-w-full';

const CellValue: React.FC<{ card: DockCard; clock: ClockParts; totalPhysical: number }> = ({ card, clock, totalPhysical }) => {
  if (card.id === 'time') return <PixelDigits mm={clock.hour} ss={clock.minute} color="var(--ink)" height="11px" flush />;
  if (card.count) return <PixelCount value={card.count.value} of={card.count.of} height={12} />;
  if (card.id === 'finance' && totalPhysical > 0) return <MaskedValue pressThrough align="start-center-phone" className="font-mono-main text-[12px] font-black leading-none whitespace-nowrap max-w-full overflow-hidden">{card.metric}</MaskedValue>;
  return <span className={FIGURE}>{card.short ?? card.metric}</span>;
};

/**
 * Home's dock on a phone: the same cards as one bar under the thumb, so the big card has the screen. A tap shows a card, a
 * second tap does its job (a glass of water, or its page). The pressed one pushes its neighbours like every row of buttons.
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
    <nav aria-label={tr('Cards')} className="fixed inset-x-0 bottom-0 z-40 bg-paper/90 backdrop-blur-md border-t border-ink/10 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="spring-group grid gap-2" style={{ gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))` }}>
        {cards.map((card) => {
          const active = card.id === activeCardId;
          return (
            <button
              key={card.id}
              data-dock-card={card.id}
              type="button"
              aria-pressed={active}
              onClick={(e) => (isSecondTap(card.id) ? onOpen(card, e) : onPick(card.id))}
              className={`push h-[76px] min-w-0 rounded-2xl flex flex-col items-center justify-between px-1 py-2 select-none ${
                active
                  ? 'text-ink [--chrome-bg:var(--paper-dark)] [--chrome-border:var(--ink)]'
                  : 'text-ink-mute [--chrome-border:color-mix(in_srgb,var(--ink)_26%,transparent)] before:!border-dashed'
              }`}
            >
              <span className="font-sans-main text-[10px] font-black uppercase tracking-tight truncate max-w-full">{SHORT[card.id] ?? card.title}</span>
              <span className="flex-1 flex items-end justify-center min-h-0 min-w-0 max-w-full">
                <CellValue card={card} clock={clock} totalPhysical={totalPhysical} />
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
