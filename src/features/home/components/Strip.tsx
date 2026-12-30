import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { CardId } from '@/features/home/useCardSelection';
import { FOLD, SWAP } from '@/features/home/stripMotion';
import { FOOT, STRIP_GAP } from '@/features/home/stripSizes';

const SHAPE = 'relative w-full overflow-hidden border rounded-card cursor-pointer select-none transition-colors';
const OPEN = 'bg-paper-dark border-ink/15 text-ink';
const CLOSED = 'bg-transparent border-dashed border-ink/30 text-ink-mute hover:text-ink hover:border-ink/60';

type Touch = 'hover' | 'press' | null;

/**
 * The open card's contents: laid out at their final height from the first frame, so the strip uncovers them whole.
 */
const Body: React.FC<{ height: number; scale: number; folding: boolean; children: React.ReactNode }> = ({ height, scale, folding, children }) => (
  <motion.div className="absolute inset-x-0 top-0 flex flex-col p-5 sm:p-6 lg:p-8"
    initial={{ opacity: 0, height }} animate={{ opacity: 1, height, transition: { ...(folding ? FOLD : SWAP), opacity: { duration: 0.25, delay: 0.08 } } }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
    <div className="flex-1 min-h-0 flex flex-col" style={{ zoom: scale }}>{children}</div>
  </motion.div>
);

/** The closed face: exactly as tall as its strip at every frame, so what is on it stays in the middle as the strip swells. */
const Face: React.FC<{ height: number; children: React.ReactNode }> = ({ height, children }) => (
  <motion.div className="absolute inset-x-0 top-0"
    initial={{ opacity: 0, height }} animate={{ opacity: 1, height, transition: { ...SWAP, opacity: { duration: 0.2, delay: 0.1 } } }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>
    {children}
  </motion.div>
);

/** How a strip stands while a card has the window, and on the way there and back. */
export interface Fold {
  /** Folded away above a grown card. */
  hidden: boolean;
  /** A card has the window: the open one keeps the strips under it past the window's foot. */
  grown: boolean;
  /** Another card has just been chosen: the ordinary change, even out of a grown one. */
  switching: boolean;
  /** How long it waits to set off on the way back (s; `stripWait`). */
  wait: number;
}

/** A strip's heights (closed: at rest, under the pointer, pressed), the open card's, and how far its contents are drawn down. */
export interface StripSize { rest: number; hover: number; press: number; openHeight: number; scale: number }

/** One section of Home: a strip, or — chosen — the big card in the strip's own place. `children` is its face, or its card. */
export const Strip: React.FC<{
  id: CardId; title: string; open: boolean; fold: Fold; size: StripSize;
  /** Closed: chosen. Open: on to its page. */
  onPress: (e: React.MouseEvent) => void;
  children: React.ReactNode;
}> = ({ id, title, open, fold, size, onPress, children }) => {
  const { hidden, grown, switching, wait } = fold;
  const [touch, setTouch] = useState<Touch>(null);
  // Going to or coming from a grown card: this move is the slow one, unless it is the way to another card.
  const folded = hidden || grown;
  const wasFolded = useRef(folded);
  const folding = !switching && (folded || wasFolded.current);
  useEffect(() => { wasFolded.current = folded; });
  const delay = folding && !folded ? wait : 0;
  const closed = touch === 'press' ? size.press : touch === 'hover' ? size.hover : size.rest;
  const height = hidden ? 0 : open ? size.openHeight : closed;
  return (
    <motion.div
      data-section={id} role={open ? undefined : 'button'} tabIndex={open || hidden ? undefined : 0} aria-label={title} aria-hidden={hidden || undefined}
      initial={false}
      animate={{ height, marginBottom: hidden ? 0 : grown && open ? FOOT : STRIP_GAP, opacity: hidden ? 0 : 1, y: hidden ? 24 : 0, borderWidth: hidden ? 0 : 1 }}
      transition={folding ? { ...FOLD, delay, opacity: { duration: 0.4, delay: delay + 0.1 } } : SWAP}
      onClick={onPress}
      onKeyDown={(e) => { if (!open && e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); onPress(e as unknown as React.MouseEvent); } }}
      onMouseEnter={() => setTouch('hover')} onMouseLeave={() => setTouch(null)}
      onPointerDown={() => setTouch('press')} onPointerUp={() => setTouch('hover')}
      className={`touch-manipulation ${SHAPE} ${open ? OPEN : CLOSED} ${hidden ? 'pointer-events-none' : ''}`}
    >
      <AnimatePresence initial={false}>
        {open ? <Body key="body" height={size.openHeight} scale={size.scale} folding={folding}>{children}</Body> : <Face key="face" height={closed}>{children}</Face>}
      </AnimatePresence>
    </motion.div>
  );
};
