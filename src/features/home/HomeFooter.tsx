import React from 'react';
import { motion } from 'framer-motion';
import { getDateParts } from '@/domain/month';
import type { useSwipeCards } from '@/features/home/useSwipeCards';
import { PixelDateTile } from '@/ui/PixelCalendar';
import { SPRING } from '@/ui/springPose';

/**
 * Today's date, centred in whatever room is left under the big card. It fades with the dock in zen mode, on the same
 * spring; it needn't collapse its own height, since zen's height comes from measuring `main`, not from the footer.
 */
export const HomeFooter: React.FC<{
  now: Date;
  /** In zen mode. */
  hidden: boolean;
  shift: number;
  /** On a phone, the room under the card changes cards too. */
  swipe?: ReturnType<typeof useSwipeCards>;
}> = ({ now, hidden, shift, swipe }) => (
  <motion.footer
    className="w-full max-w-page mx-auto flex-1 flex items-center justify-center overflow-hidden pt-6 sm:pt-10 max-sm:min-h-[132px] max-sm:touch-pan-y max-sm:select-none"
    {...swipe}
    initial={false}
    animate={{ opacity: hidden ? 0 : 1, scale: hidden ? 0.92 : 1, y: shift }}
    transition={{ ...SPRING, opacity: { duration: 0.2 } }}
  >
    {/* The snow at the bottom of the screen never gets taller than half of today's date (ui/snow). */}
    <div data-snow-limit>
      <PixelDateTile date={getDateParts(now)} width="clamp(56px, 5.5vw, 76px)" />
    </div>
  </motion.footer>
);
