import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { markRead, type ToldNotice } from '@/lib/noticeStore';
import { SPRING } from '@/ui/springPose';
import { NoticeButton } from '@/shared/notices/NoticeButton';
import { useArrival } from '@/shared/notices/useArrival';

/** Whether a header's bell is on screen to say it (`NoticeBell`). */
const bellOnScreen = () => [...document.querySelectorAll('[data-notice-anchor]')].some((el) => { const box = el.getBoundingClientRect(); return box.width > 0 && box.bottom > 0; });

/** How long the bell takes to close its words away before it leaves (the spring's own time). */
const CLOSING_MS = 450;

/**
 * Where no bell is on screen, one comes down to the header's line, at the end of the page's column, for what has just
 * arrived. It does there what Home's does: opens to say it, closes, and then goes.
 */
export const NoticeFloat: React.FC<{ onGo: (to: string) => void }> = ({ onGo }) => {
  const arrival = useArrival();
  const [out, setOut] = useState<ToldNotice | null>(null);
  const [here, setHere] = useState(false);
  const arriving = arrival.shown && !bellOnScreen() ? arrival.shown : null;

  useEffect(() => {
    if (arriving) { setOut(arriving); return undefined; }
    if (!out) return undefined;
    const leave = setTimeout(() => { setOut(null); setHere(false); }, CLOSING_MS);
    return () => clearTimeout(leave);
  }, [arriving?.key]);

  return (
    <AnimatePresence>
      {out && (
        <motion.div initial={{ opacity: 0, y: -96 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -96 }} transition={SPRING}
          onAnimationComplete={() => setHere(true)} className="notice-float rounded-full bg-paper-dark">
          <NoticeButton shown={here && arriving ? out : null} unread alone onHold={arrival.hold} onRelease={arrival.release} onPress={() => { arrival.dismiss(); markRead(); onGo(out.to); }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
