import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RollingNumber, RollingText } from '@/ui/RollingText';
import type { GreetingParts } from '@/features/home/useGreeting';

/** The sentence itself: the name can be pressed, and a countdown's number and word roll in place. */
const Sentence: React.FC<{ parts: GreetingParts; onNameClick: () => void }> = ({ parts, onNameClick }) => (
  <>
    <span className="font-light">{parts.before}</span>
    {parts.count && (
      <span className="font-medium whitespace-nowrap"><RollingNumber value={parts.count.value} /> <RollingText value={parts.count.unit} /></span>
    )}
    <span className="font-light">{parts.middle}</span>
    <span data-origin className="font-medium cursor-pointer" onClick={onNameClick} style={{ borderBottom: '1px solid color-mix(in srgb, var(--ink) 20%, transparent)' }}>{parts.name}</span>
    <span className="font-light">{parts.after}</span>
  </>
);

/** The line at the top of Home. It stays put; only another line (not another number) fades over it. */
export const GreetingLine: React.FC<{ parts: GreetingParts; onNameClick: () => void }> = ({ parts, onNameClick }) => (
  <h1 className="font-sans-main text-lg sm:text-xl md:text-2xl tracking-tight select-none" style={{ color: 'color-mix(in srgb, var(--ink) 55%, var(--fade, transparent))' }}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={parts.id} className="inline-block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
        <Sentence parts={parts} onNameClick={onNameClick} />
      </motion.span>
    </AnimatePresence>
  </h1>
);
