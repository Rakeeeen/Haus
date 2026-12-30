import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { markRead, type ToldNotice } from '@/lib/noticeStore';
import { useUndoNotice } from '@/lib/undoStack';
import { SPRING } from '@/ui/springPose';
import { Toast } from '@/ui/Toast';
import { isRtl } from '@/lib/lang';
import { NoticeButton } from '@/shared/notices/NoticeButton';
import { useArrival } from '@/shared/notices/useArrival';
import { NOTICE_ICON } from '@/shared/notices/noticeIcons';
import { tr } from '@/lib/i18n';

/** A header's own bell (`NoticeBell`): Home has one. */
const headerBell = () => [...document.querySelectorAll('[data-notice-anchor]')].map((el) => el.getBoundingClientRect()).find((box) => box.width > 0);

const bellOnScreen = () => (headerBell()?.bottom ?? 0) > 0;

/** How far the header's bell stands from the end of the window, so the one that comes is the same bell in its place. */
function bellColumn(): number | null {
  const box = headerBell();
  return box ? (isRtl() ? box.left : document.documentElement.clientWidth - box.right) : null;
}

const GROWS = { opacity: 0, scale: 0.4 };

/** How long the bell takes to close its words away before it leaves (the spring's own time). */
const CLOSING_MS = 450;

/**
 * What has just arrived, where no bell is on screen to say it. On Home, whose bell is only scrolled away, the same bell
 * comes to the top in its own column, opens, closes and goes. A page with no bell of its own gets a card where every other
 * passing card comes, at the foot in the middle.
 */
export const NoticeFloat: React.FC<{ onGo: (to: string) => void }> = ({ onGo }) => {
  const arrival = useArrival();
  // The ⌘Z card stands in the same place: while it is there, this one stands over it.
  const undone = useUndoNotice();
  const [out, setOut] = useState<ToldNotice | null>(null);
  const [here, setHere] = useState(false);
  const [column, setColumn] = useState<number | null>(null);
  const arriving = arrival.shown && !bellOnScreen() ? arrival.shown : null;

  useEffect(() => {
    if (arriving) { setColumn(bellColumn()); setOut(arriving); return undefined; }
    if (!out) return undefined;
    // The bell closes its words away before it leaves; the card leaves at once, on its own way out.
    const leave = setTimeout(() => { setOut(null); setHere(false); }, column === null ? 0 : CLOSING_MS);
    return () => clearTimeout(leave);
  }, [arriving?.key]);

  const go = (to: string) => { arrival.dismiss(); markRead(); onGo(to); };
  const Mark = out ? NOTICE_ICON[out.kind] : null;

  return (
    <AnimatePresence>
      {out && Mark && column === null && (
        <Toast key={out.key} raised={!!undone} icon={<Mark size={22} />} text={out.title} note={out.body}
          onHold={arrival.hold} onRelease={arrival.release} action={{ label: tr('Show'), onClick: () => go(out.to) }} />
      )}
      {out && column !== null && (
        <motion.div key="bell" initial={GROWS} animate={{ opacity: 1, scale: 1 }} exit={GROWS} transition={SPRING}
          onAnimationComplete={() => setHere(true)} className="notice-float" style={{ insetInlineEnd: column }}>
          <NoticeButton shown={here && arriving ? out : null} unread alone onHold={arrival.hold} onRelease={arrival.release} onPress={() => go(out.to)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
