import React from 'react';
import { motion } from 'framer-motion';
import { useHijriShift } from '@/data/useHijriShift';
import { getDateParts, getHijriParts } from '@/domain/month';
import { PixelDateTile } from '@/ui/PixelCalendar';

/** Today's date, the two calendars, centred in whatever room is left under the strips. */
export const HomeFooter: React.FC<{ now: Date }> = ({ now }) => {
  const hijriShift = useHijriShift(now);
  return (
    // Coming back from a grown card it shows once the card has drawn up past its place.
    <motion.footer className="w-full max-w-page mx-auto flex-1 flex items-center justify-center pt-6 sm:pt-10"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35, duration: 0.25 }}>
      <div className="flex items-start justify-center gap-6 sm:gap-8">
        <PixelDateTile date={getDateParts(now)} width="clamp(56px, 5.5vw, 76px)" />
        <PixelDateTile date={getHijriParts(hijriShift, now)} width="clamp(56px, 5.5vw, 76px)" />
      </div>
    </motion.footer>
  );
};
