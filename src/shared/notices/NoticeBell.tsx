import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNotices, markRead } from '@/lib/noticeStore';
import { SPRING } from '@/ui/springPose';
import { useDismiss } from '@/ui/useDismiss';
import { tr } from '@/lib/i18n';
import { isRtl } from '@/lib/lang';
import { NoticeButton } from '@/shared/notices/NoticeButton';
import { NoticePanel } from '@/shared/notices/NoticePanel';
import { useArrival } from '@/shared/notices/useArrival';

const LIST = 'absolute end-0 top-full mt-2 z-50 w-[360px] max-w-[calc(100vw-32px)] overflow-hidden rounded-[18px] bg-paper-dark border border-ink/14 shadow-[0_16px_40px_rgba(0,0,0,0.3)]';

/** The list comes out of the bell and goes back into it, as a dialog does from what opened it (ui/modalMotion). */
const FOLDED = { opacity: 0, scale: 0.3 };
// Folding away is slow enough to be seen: it shrinks into the bell, and only fades on the way there.
const EXIT = { ...FOLDED, transition: { duration: 0.3, ease: [0.45, 0, 0.4, 1] as const, opacity: { duration: 0.18, delay: 0.12 } } };

/**
 * The bell in Home's header: what arrives opens out of it (`NoticeButton`); pressed, it goes to that, or else the list
 * unfolds from it, as the settings come out of the picture. On a phone it hangs from the whole row of buttons, not from the
 * bell in its middle: from there it would leave the screen.
 */
export const NoticeBell: React.FC<{ onGo: (to: string) => void; onOpening?: (open: boolean) => void }> = ({ onGo, onOpening }) => {
  const [listing, setListing] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const unread = useNotices().list.some((n) => !n.read);
  const arrival = useArrival();
  const close = () => { setListing(false); markRead(); };
  useDismiss(listing, close, [root]);
  useEffect(() => onOpening?.(!!arrival.shown), [!!arrival.shown]);

  const press = () => {
    if (arrival.shown) { arrival.dismiss(); markRead(); onGo(arrival.shown.to); }
    else if (listing) close();
    else setListing(true);
  };

  return (
    <div ref={root} className="md:relative shrink-0" data-notice-anchor>
      <NoticeButton shown={listing ? null : arrival.shown} unread={unread} expanded={listing} onPress={press} onHold={arrival.hold} onRelease={arrival.release} />
      <AnimatePresence>
        {listing && (
          <motion.div role="dialog" aria-label={tr('Notifications')} initial={FOLDED} animate={{ opacity: 1, scale: 1 }} exit={EXIT}
            transition={{ ...SPRING, opacity: { duration: 0.18 } }}
            // The bell is at this corner: the list unfolds from it.
            style={{ transformOrigin: isRtl() ? '26px -34px' : 'calc(100% - 26px) -34px' }}
            className={LIST}>
            <h2 className="px-4 h-12 flex items-center font-sans-main text-[16px] font-bold text-ink">{tr('Notifications')}</h2>
            <NoticePanel onGo={(to) => { close(); onGo(to); }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
