import React, { useEffect, useRef } from 'react';
import type { ClockParts } from '@/domain/clock';
import type { SectionCard } from '@/features/home/sectionCards';
import { Strip } from '@/features/home/components/Strip';
import { StripFace } from '@/features/home/components/StripFace';
import { SideRail } from '@/features/home/components/SideRail';
import type { CardId } from '@/features/home/useCardSelection';
import { useDoublePress } from '@/features/home/useDoublePress';
import { useGrownCard } from '@/features/home/useGrownCard';
import { useRestingScroll } from '@/features/home/useRestingScroll';
import { bodyScale, settledHeight, stripSizes } from '@/features/home/stripSizes';
import { stripWait } from '@/features/home/stripMotion';
import { useDoubleTap } from '@/features/home/useDoubleTap';
import { useOnceOrTwice } from '@/features/home/useOnceOrTwice';
import { useArrowKeys } from '@/ui/useArrowKeys';
import { useEnterKey } from '@/ui/useEnterKey';
import { useWindowHeight } from '@/ui/useElementHeight';

/** The time first: it is what Home opens on, and an open strip at the foot would start below the window. */
const timeFirst = (cards: SectionCard[]): SectionCard[] => [...cards].sort((a, b) => Number(b.id === 'time') - Number(a.id === 'time'));

/**
 * Every section a strip, one of them open into the big card where it stands, and a new page is one more strip. Grown (zen),
 * the open one reaches the window's foot (the strips above it make way) until the side or the arrows are used, or the page
 * is scrolled down.
 */
export const StripStack: React.FC<{
  cards: SectionCard[]; activeCardId: CardId;
  zen: { zenActive: boolean; exitZen: () => void };
  /** A wide screen: the side list stands in its margin. */
  wide: boolean;
  /** What the strips' own figures are drawn from. */
  figures: { clock: ClockParts; totalPhysical: number; waterFillLevel: number };
  body: (id: CardId) => React.ReactNode;
  actions: {
    onPick: (id: CardId) => void;
    /** Pressed once more while open: its page. */
    onShow: (card: SectionCard) => void;
    /** Pressed twice from closed. */
    onDouble: (card: SectionCard, e: React.MouseEvent) => void;
  };
}> = ({ cards, activeCardId, zen, wide, figures, body, actions: { onPick, onShow, onDouble } }) => {
  const shown = timeFirst(cards);
  const openAt = shown.findIndex((card) => card.id === activeCardId);
  const lastOpen = useRef(activeCardId);
  const switching = lastOpen.current !== activeCardId;
  useEffect(() => { lastOpen.current = activeCardId; });

  const stack = useRef<HTMLDivElement>(null);
  const windowHeight = useWindowHeight();
  const sizes = stripSizes(windowHeight, wide);
  const openHeight = useGrownCard(stack, zen, { open: sizes.open, windowHeight });
  useRestingScroll(stack, { openAt, count: shown.length, wide, zenActive: zen.zenActive, sizes, windowHeight });
  const { picked, onClickCapture } = useDoublePress((id, e) => { const card = cards.find((c) => c.id === id); if (card) onDouble(card, e); });
  const size = { ...sizes, openHeight, scale: wide ? bodyScale(sizes.open) : 1 };

  // A press on the side, or ↑ ↓, goes to a section: its card opens where it stands, and a grown one gives the window back.
  const jump = (card: SectionCard) => {
    if (zen.zenActive) zen.exitZen();
    onPick(card.id);
  };
  const isSecondTap = useDoubleTap();
  const onceOrTwice = useOnceOrTwice();
  // On a phone the open Water and Focus cards have no buttons: one press goes to their page, two do their thing.
  const pressOpen = (card: SectionCard, e: React.MouseEvent) => {
    if (wide || (card.id !== 'water' && card.id !== 'pomodoro')) onShow(card);
    else onceOrTwice(card.id, () => onShow(card), () => onDouble(card, e));
  };
  // The side answers as a strip does: a press goes at once, a second one soon after does the card's own thing.
  const side = (card: SectionCard, e: React.MouseEvent) => (isSecondTap(card.id) ? onDouble(card, e) : jump(card));
  /** One section up or down from the open one; the ends stay put. */
  const step = (by: number) => {
    const at = openAt + by;
    if (shown[at]) jump(shown[at]);
  };
  useArrowKeys(() => step(-1), () => step(1), 'down');
  // ↑ ↓ to a section, Enter into it: what a press on its open card does.
  useEnterKey(() => { if (shown[openAt]) onShow(shown[openAt]); });
  return (
    // Held at what the strips will take once settled, so the date under them stands still while they move: their sum on the
    // way (a change cut short by the next one, a grown card giving the window back) pushed it and pulled it.
    <div ref={stack} className="relative w-full max-w-page mx-auto flex flex-col" onClickCapture={onClickCapture}
      style={zen.zenActive ? undefined : { height: settledHeight(shown.length, sizes) }}>
      {wide && <SideRail cards={shown} activeCardId={activeCardId} waterFillLevel={figures.waterFillLevel} onJump={side} />}
      {shown.map((card, index) => {
        const open = card.id === activeCardId;
        // Above a grown card the strips make way; those under it are simply past the window's foot.
        const fold = { hidden: zen.zenActive && index < openAt, grown: zen.zenActive, switching, wait: stripWait(index, openAt) };
        return (
          <div key={card.id} className="contents" onClickCapture={(e) => { if (!open) picked(card.id, e); }}>
            <Strip id={card.id} title={card.title} open={open} fold={fold} size={size} onPress={(e) => (open ? pressOpen(card, e) : onPick(card.id))}>
              {open ? body(card.id) : <StripFace card={card} {...figures} />}
            </Strip>
          </div>
        );
      })}
    </div>
  );
};
