import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import type { SectionCard } from '@/features/home/sectionCards';
import type { CardId } from '@/features/home/useCardSelection';
import { ListRow } from '@/ui/ListRow';
import { SPRING } from '@/ui/springPose';
import { tr } from '@/lib/i18n';

/** Just outside the column of strips, however wide the window: in the page's margin, or the space beyond a full column. */
const MARGIN = 'max(20px, calc((100vw - 87.5rem) / 2 - 60px))';
/** From one drawing's top to the next's: its square (40) and the gap (8). */
const STEP = 48;
const ITEM = '!w-10 !h-10 !p-0 !justify-center !rounded-box !bg-transparent select-none transition-colors';

const Item: React.FC<{ card: SectionCard; open: boolean; waterFillLevel: number; onPress: (e: React.MouseEvent) => void }> = ({ card, open, waterFillLevel, onPress }) => {
  const { Vector } = card;
  return (
    <ListRow aria-label={card.title} data-tip={card.title} aria-current={open || undefined} onClick={onPress} className={`${ITEM} ${open ? 'text-ink' : 'text-ink-mute hover:text-ink'}`}>
      <Vector size={24} {...(card.id === 'water' ? { fillLevel: waterFillLevel } : {})} />
    </ListRow>
  );
};

/**
 * In the page's near margin, halfway down the window, each card's drawing in the strips' order. It never moves: the open
 * card is brought level with it (useRestingScroll). A press goes to that section. It is drawn on the body: inside the page it would
 * be carried by the page's own entrance.
 */
export const SideRail: React.FC<{ cards: SectionCard[]; activeCardId: CardId; waterFillLevel: number; onJump: (card: SectionCard, e: React.MouseEvent) => void }> = ({ cards, activeCardId, waterFillLevel, onJump }) => {
  const openAt = cards.findIndex((card) => card.id === activeCardId);
  return createPortal(
    <nav aria-label={tr('Sections')} className="fixed top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2 text-ink font-sans-main" style={{ insetInlineStart: MARGIN }}>
      {/* The open card's own surface, small: it slides to whichever is open, under the drawings it passes. */}
      <motion.span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-10 rounded-box border border-ink/15 bg-paper-dark" initial={false} animate={{ y: openAt * STEP }} transition={SPRING} />
      {cards.map((card) => <Item key={card.id} card={card} open={card.id === activeCardId} waterFillLevel={waterFillLevel} onPress={(e) => onJump(card, e)} />)}
    </nav>,
    document.body,
  );
};
