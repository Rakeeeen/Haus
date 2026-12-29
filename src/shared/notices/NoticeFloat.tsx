import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { markRead, type ToldNotice } from '@/lib/noticeStore';
import { SPRING } from '@/ui/springPose';
import { isRtl } from '@/lib/lang';
import { NoticeButton } from '@/shared/notices/NoticeButton';
import { useArrival } from '@/shared/notices/useArrival';

/** A header's own bell (`NoticeBell`): Home has one. */
const headerBell = () => [...document.querySelectorAll('[data-notice-anchor]')].map((el) => el.getBoundingClientRect()).find((box) => box.width > 0);

const bellOnScreen = () => (headerBell()?.bottom ?? 0) > 0;

/** How far the header's bell stands from the end of the window, so the one that comes is the same bell in its place. */
function bellColumn(): number | null {
  const box = headerBell();
  return box ? (isRtl() ? box.left : document.documentElement.clientWidth - box.right) : null;
}

// Where a page has no bell it drops in from above; where the page's own bell is scrolled away it grows in its column.
const DROPS = { opacity: 0, y: -96, scale: 1 };
const GROWS = { opacity: 0, y: 0, scale: 0.4 };

/** How long the bell takes to close its words away before it leaves (the spring's own time). */
const CLOSING_MS = 450;

/**
 * Where no bell is on screen, one comes to the top of the window for what has just arrived. It does there what Home's
 * does: opens to say it, closes, and then goes. On Home it is Home's bell, in its own place across the page.
 */
export const NoticeFloat: React.FC<{ onGo: (to: string) => void }> = ({ onGo }) => {
  const arrival = useArrival();
  const [out, setOut] = useState<ToldNotice | null>(null);
  const [here, setHere] = useState(false);
  const [column, setColumn] = useState<number | null>(null);
  const arriving = arrival.shown && !bellOnScreen() ? arrival.shown : null;

  useEffect(() => {
    if (arriving) { setColumn(bellColumn()); setOut(arriving); return undefined; }
    if (!out) return undefined;
    const leave = setTimeout(() => { setOut(null); setHere(false); }, CLOSING_MS);
    return () => clearTimeout(leave);
  }, [arriving?.key]);

  return (
    <AnimatePresence>
      {out && (
        <motion.div initial={column === null ? DROPS : GROWS} animate={{ opacity: 1, y: 0, scale: 1 }} exit={column === null ? DROPS : GROWS} transition={SPRING}
          onAnimationComplete={() => setHere(true)} className="notice-float rounded-full bg-paper-dark" style={column === null ? undefined : { insetInlineEnd: column }}>
          <NoticeButton shown={here && arriving ? out : null} unread alone onHold={arrival.hold} onRelease={arrival.release} onPress={() => { arrival.dismiss(); markRead(); onGo(out.to); }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
