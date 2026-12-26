import { useLight } from '@/lib/performanceMode';
import { useStill } from '@/ui/useStill';
import { byLang } from '@/lib/i18n';
import { useDoubleTap } from '@/features/home/useDoubleTap';
import React from 'react';
import { motion } from 'framer-motion';
import type { ClockParts } from '@/domain/clock';
import { PixelDigits } from '@/ui/PixelDigits';
import { dockPose, SPRING } from '@/ui/springPose';
import { dirSign, endMargin } from '@/lib/lang';
import { MaskedValue } from '@/ui/MaskedValue';
import { SidebarActiveVector } from '@/features/home/components/visuals';
import type { CardId } from '@/features/home/useCardSelection';
import type { DockTouch } from '@/features/home/useDockTouch';
import type { TaskProgress } from '@/domain/work/progress';
import { TaskDots } from '@/features/home/components/TaskDots';
import { PixelCount } from '@/ui/PixelCount';

/** One small card of the dock. */
export interface DockCard {
  id: CardId;
  title: string;
  Vector: React.ComponentType<{ size?: number | string; fillLevel?: number; paused?: boolean }>;
  /** The page a double click opens (Water logs a glass instead). */
  route: string | null;
  /** The big number; null where the card draws something instead (Time's and Water's squared digits). */
  metric: string | null;
  /** The number as the phone's bar says it, where `metric` is too long for it. */
  short?: string;
  subText: string;
  /** Tasks only: the dots under the counter. */
  dots?: TaskProgress;
  /** Something is running on it now: the phone's bar keeps its figure showing. */
  live?: boolean;
  /** Water only: the day's glasses of the goal, drawn in squares in place of the number. */
  count?: { value: number; of: number };
}

const CARD_HEIGHT = 124;
const CARD_GAP = 16;
const ARROW_HEIGHT = 22;

/**
 * The left stack of small cards ("stage manager"): the one in use is solid, the rest an outline over the page. Cards push
 * their neighbours when touched, and one shared arrow springs to whichever card the system is showing. In zen mode the whole
 * stack collapses away. `dockRef` is on the inner, always full-width element, so its height keeps being measured (the big
 * card matches it) whatever the collapsed wrapper clips it to.
 */
export const Dock: React.FC<{
  cards: DockCard[];
  activeCardId: CardId;
  /** The card with system priority; the arrow points at it. */
  systemCardId: CardId | null;
  zenActive: boolean;
  isLgUp: boolean;
  /** How far the dock shifts when the big card is touched. */
  dockShift: number;
  touch: DockTouch;
  dockRef: React.RefObject<HTMLDivElement>;
  waterFillLevel: number;
  clock: ClockParts;
  totalPhysical: number;
  onPick: (id: CardId) => void;
  /** Double click: Water logs a glass, the others open their page. */
  onOpen: (card: DockCard, e: React.MouseEvent) => void;
}> = ({ cards, activeCardId, systemCardId, zenActive, isLgUp, dockShift, touch, dockRef, waterFillLevel, clock, totalPhysical, onPick, onOpen }) => {
  const reduceMotion = useStill();
  const light = useLight();
  // The poses are worked out left to right; in Arabic they are mirrored here.
  const flip = dirSign();
  const isSecondTap = useDoubleTap();
  const { hoveredCardId, setHoveredCardId, pressedCardId, pressCard, releaseCard } = touch;

  return (
    // The outer wrapper is what animates and clips. Width AND a matching negative margin animate together (framer-motion
    // won't reliably animate the row's own `gap`), so the big card reaches the header's right edge, not just where the dock began.
    <motion.div
      className="shrink-0"
      initial={false}
      animate={isLgUp ? { width: zenActive ? 0 : 230, [endMargin()]: zenActive ? -32 : 0 } : undefined}
      // Width and margin are layout, which MotionConfig leaves alone: running light, the dock comes and goes at once.
      transition={light ? { duration: 0 } : SPRING}
      style={{ overflowX: isLgUp ? (zenActive ? 'hidden' : 'visible') : 'auto', overflowY: 'visible' }}
    >
      <motion.div
        ref={dockRef}
        className="relative flex lg:flex-col pb-3 lg:pb-0 w-max lg:w-[230px] -mx-6 px-6 lg:mx-0 lg:px-0"
        initial={false}
        animate={{ x: isLgUp ? dockShift * flip : 0 }}
        transition={SPRING}
      >
        <div
          className="flex lg:flex-col gap-3 lg:gap-4"
          style={{ opacity: zenActive ? 0 : 1, pointerEvents: zenActive ? 'none' : 'auto', transition: 'opacity 350ms ease' }}
        >
          {cards.map((card, index) => {
            const isActive = activeCardId === card.id;
            const { Vector } = card;
            const touchedId = reduceMotion ? null : pressedCardId ?? hoveredCardId;
            const touchedIndex = touchedId ? cards.findIndex((c) => c.id === touchedId) : -1;
            const pose = dockPose(index, touchedIndex < 0 ? null : touchedIndex, pressedCardId ? 'press' : 'hover', isLgUp);
            return (
              <motion.div
                key={card.id}
                data-dock-card={card.id}
                initial={false}
                animate={isLgUp ? { x: 0, y: pose.shift } : { x: pose.shift * flip, y: 0 }}
                transition={SPRING}
                onPointerDown={() => pressCard(card.id)}
                onPointerUp={releaseCard}
                onPointerCancel={releaseCard}
                onClick={(e) => (isSecondTap(card.id) ? onOpen(card, e) : onPick(card.id))}
                onMouseEnter={() => setHoveredCardId(card.id)}
                onMouseLeave={() => { setHoveredCardId(null); if (pressedCardId) releaseCard(); }}
                className="cursor-pointer relative select-none w-[160px] lg:w-[230px] h-[112px] lg:h-[124px] shrink-0"
                style={{ zIndex: touchedId === card.id ? 1 : 0 }}
              >
                {/* The slot above keeps the dock's layout; this surface is what stretches, so its edges can move without
                    touching the text's size. */}
                <motion.div
                  data-active={isActive || undefined}
                  initial={false}
                  animate={{ top: -pose.edges.top, right: -(flip > 0 ? pose.edges.right : pose.edges.left), bottom: -pose.edges.bottom, left: -(flip > 0 ? pose.edges.left : pose.edges.right) }}
                  transition={SPRING}
                  // Only the card in use is solid. The rest are an outline over the page, so the eye has one place to land.
                  className={`absolute flex flex-col justify-between p-4 border rounded-card ${
                    isActive
                      ? 'bg-paper-dark border-ink text-ink'
                      : 'bg-transparent border-dashed border-ink/30 text-ink-mute hover:text-ink hover:border-ink/50'
                  }`}
                  style={{ transition: 'border-color 200ms ease, color 200ms ease, background-color 200ms ease' }}
                >
                  <div className="flex justify-between items-start pointer-events-none">
                    <span className="font-sans-main text-xs font-black tracking-tight uppercase truncate me-2">{card.title}</span>
                    <div className="shrink-0 text-ink" style={{ opacity: isActive || hoveredCardId === card.id ? 1 : 0, transition: 'opacity 0.6s ease' }}>
                      <Vector {...(card.id === 'water' ? { fillLevel: waterFillLevel } : {})} {...(card.id === 'pomodoro' ? { paused: false } : {})} />
                    </div>
                  </div>
                  <div className="mt-1 pointer-events-none">
                    {card.id === 'time' ? (
                      <span className="flex items-end gap-1.5 h-6 lg:h-[27px] pb-[5px]">
                        <PixelDigits mm={clock.hour} ss={clock.minute} color="var(--ink)" height="14px" flush />
                        <span className="font-mono-main text-[10px] font-bold leading-none">{byLang(clock.period, clock.period === 'PM' ? 'م' : 'ص')}</span>
                      </span>
                    ) : card.count ? (
                      <span className="flex items-end h-6 lg:h-[27px] pb-[5px]">
                        <PixelCount value={card.count.value} of={card.count.of} height={14} />
                      </span>
                    ) : card.dots ? (
                      <TaskDots progress={card.dots} />
                    ) : card.id === 'finance' && totalPhysical > 0 ? (
                      // The same row as the counts above it, so the screen stands clear of the words under it.
                      <span className="flex items-end h-6 lg:h-[27px] pb-[5px] font-mono-main text-[18px] lg:text-[20px] font-black">
                        <MaskedValue pressThrough align="start-center-phone" className="leading-none">{card.metric}</MaskedValue>
                      </span>
                    ) : (
                      <span className="font-mono-main text-[16px] lg:text-[18px] font-black block truncate">
                        {card.metric}
                      </span>
                    )}
                    <span className={`font-mono-main text-[10px] lg:text-[10px] tracking-wider font-bold uppercase block truncate ${isActive ? 'text-ink-mute' : 'text-ink-mute'}`}>
                      {card.subText}
                    </span>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        {/* Priority arrow — one shared element that springs from card to card instead of popping in and out, so the eye can track
            it. Its position is computed (card index × card height + gap), not layoutId-based: the dock is a row on mobile and a
            column on desktop, and the arrow only ever needs the desktop column's maths. */}
        {systemCardId && !zenActive && (
          <motion.div
            className="hidden lg:block absolute -start-10 z-10 pointer-events-none"
            style={{ top: 0 }}
            animate={{ y: (CARD_HEIGHT - ARROW_HEIGHT) / 2 + cards.findIndex((c) => c.id === systemCardId) * (CARD_HEIGHT + CARD_GAP), opacity: 1 }}
            initial={false}
            transition={SPRING}
          >
            <span className="block rtl:-scale-x-100"><SidebarActiveVector /></span>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
};
