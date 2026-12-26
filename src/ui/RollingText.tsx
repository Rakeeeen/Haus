import { useStill } from '@/ui/useStill';
import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const ROLL = { type: 'spring', stiffness: 320, damping: 30, mass: 0.8 } as const;
const AWAY = { opacity: 0, filter: 'blur(3px)' };
const HERE = { y: 0, opacity: 1, filter: 'blur(0px)' };

/** One slot of text that rolls over when it changes: the new one drops in as the old one drops out. */
export const RollingText: React.FC<{ value: string }> = ({ value }) => {
  const still = useStill();
  return (
    <span className="relative inline-block">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} className="inline-block" initial={still ? false : { ...AWAY, y: '-0.6em' }} animate={HERE}
          exit={still ? { opacity: 0 } : { ...AWAY, y: '0.6em' }} transition={ROLL}>
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

/** A number that counts like Apple's: only the digits that change roll, each in its own place from the right. */
export const RollingNumber: React.FC<{ value: number }> = ({ value }) => {
  const digits = String(value).split('');
  return (
    <span dir="ltr" className="inline-block tabular-nums" aria-label={String(value)}>
      {digits.map((digit, i) => <RollingText key={digits.length - i} value={digit} />)}
    </span>
  );
};
