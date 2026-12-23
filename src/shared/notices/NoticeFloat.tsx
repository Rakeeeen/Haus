import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { markRead } from '@/lib/noticeStore';
import { MENU_EXIT, MENU_SPRING } from '@/ui/menuStyle';
import { NoticeButton } from '@/shared/notices/NoticeButton';
import { useArrival } from '@/shared/notices/useArrival';

/** Whether a header's bell is on screen to say it (`NoticeBell`). */
const bellOnScreen = () => [...document.querySelectorAll('[data-notice-anchor]')].some((el) => { const box = el.getBoundingClientRect(); return box.width > 0 && box.bottom > 0; });

/** Where no bell is on screen, one comes to the corner for what has just arrived, opens the same way, and leaves. */
export const NoticeFloat: React.FC<{ onGo: (to: string) => void }> = ({ onGo }) => {
  const arrival = useArrival();
  const shown = arrival.shown && !bellOnScreen() ? arrival.shown : null;
  return (
    <AnimatePresence>
      {shown && (
        // In the middle of the top edge, where no page keeps a button of its own.
        <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={MENU_EXIT} transition={MENU_SPRING} className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center">
          <div className="pointer-events-auto rounded-full bg-paper-dark">
            <NoticeButton shown={shown} unread alone onHold={arrival.hold} onRelease={arrival.release} onPress={() => { arrival.dismiss(); markRead(); onGo(shown.to); }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
