import React from 'react';
import { motion } from 'framer-motion';
import { useMediaQuery } from '@/ui/useElementHeight';

/** Eased, with no overshoot: a spring took widths past their places and back, which read as a stutter. */
const MOVE = { duration: 0.45, ease: [0.32, 0.72, 0, 1] as const };
/** Half the room between two cards, so a card that goes takes its share of it along. */
const HALF_GAP = 8;

export interface MealSlot { key: string; shown: boolean; card: React.ReactNode }

/**
 * The meals side by side, sharing the width. Every meal keeps its slot for good: one that has no place in the day closes to
 * nothing while the others widen, and opens again the same way, so nothing is ever mounted or dropped mid-move.
 */
export const MealRow: React.FC<{ slots: MealSlot[] }> = ({ slots }) => {
  const wide = useMediaQuery('(min-width: 1024px)');
  return (
    <div className="flex flex-col lg:flex-row items-stretch gap-4 lg:gap-0 lg:-mx-2">
      {slots.map(({ key, shown, card }) => (
        <motion.div key={key} data-meal={key} initial={false} transition={MOVE}
          animate={shown
            ? { flexGrow: 1, paddingLeft: wide ? HALF_GAP : 0, paddingRight: wide ? HALF_GAP : 0, opacity: 1, visibility: 'visible' }
            : { flexGrow: 0, paddingLeft: 0, paddingRight: 0, opacity: 0, transitionEnd: { visibility: 'hidden' } }}
          className={`lg:basis-0 min-w-0 flex flex-col overflow-clip ${shown ? '' : 'pointer-events-none max-lg:hidden'}`}
        >
          {/* Never squeezed narrower than it can be read: a closing slot clips it instead of rewrapping it. */}
          <div className="flex-1 flex flex-col lg:min-w-44 [&>section]:flex-1">{card}</div>
        </motion.div>
      ))}
    </div>
  );
};
