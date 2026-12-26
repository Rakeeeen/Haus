import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const SHUT = { height: 0 };
const OPEN = { height: 'auto' };
const SHUT_SIDE = { width: 0 };
const OPEN_SIDE = { width: 'auto' };
const EASE = { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const };

/**
 * A part that opens and shuts by its own height (or, `side`, its width), so what stands after it is pushed along a frame at a
 * time, never jumping to where it will end up. It clips (`overflow-clip`): a hidden box would still scroll when a field
 * inside it takes focus. A `side` part's content must not wrap, or it is measured narrow.
 */
export const Collapse: React.FC<{ open: boolean; side?: boolean; children: React.ReactNode }> = ({ open, side = false, children }) => (
  <AnimatePresence initial={false}>
    {open && <motion.div initial={side ? SHUT_SIDE : SHUT} animate={side ? OPEN_SIDE : OPEN} exit={side ? SHUT_SIDE : SHUT} transition={EASE} className="overflow-clip">{children}</motion.div>}
  </AnimatePresence>
);

/** A line of a list that opens its place when it joins and closes it as it leaves. Wrap the list in `AnimatePresence`. */
export const CollapseLine: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <motion.li initial={SHUT} animate={OPEN} exit={SHUT} transition={EASE} className={`overflow-clip ${className}`}>{children}</motion.li>
);
