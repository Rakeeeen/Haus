import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SPRING } from '@/ui/springPose';
import { onDesktopEvent } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

/** As `HOLD` in `desktop/src-tauri/src/quit.rs`: how long ⌘Q must be held. */
const HOLD_MS = 600;
/** How long the hint stays after ⌘Q is let go too early. */
const LINGER_MS = 1600;

/**
 * "Hold ⌘Q to quit": the Mac app quits only when ⌘Q is held (`quit.rs`, as Chrome's "Warn before quitting"). While it is
 * held a line fills under the words; let go early and the hint stays a moment, so a tap says what to do. Mounted only
 * inside the Mac app.
 */
export function QuitHold() {
  const [shown, setShown] = useState(false);
  const [holding, setHolding] = useState(false);
  const hideTimer = useRef(0);

  useEffect(() => onDesktopEvent<string>('quit', (state) => {
    window.clearTimeout(hideTimer.current);
    if (state === 'hold') {
      setShown(true);
      setHolding(true);
    } else {
      setHolding(false);
      hideTimer.current = window.setTimeout(() => setShown(false), LINGER_MS);
    }
  }), []);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          role="status"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ ...SPRING, opacity: { duration: 0.18 } }}
          className="fixed inset-0 z-[100000] flex items-center justify-center pointer-events-none"
        >
          <div className="bg-paper-dark border border-ink/12 rounded-full px-7 pt-4 pb-3.5 flex flex-col items-center gap-3">
            <span className="font-sans-main font-bold uppercase tracking-widest text-[12px] text-ink">{tr('Hold ⌘Q to quit')}</span>
            <span className="relative block w-28 h-[3px] rounded-full bg-ink/10 overflow-hidden">
              <motion.span
                className="absolute inset-0 rounded-full bg-ink"
                style={{ originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: holding ? 1 : 0 }}
                transition={holding ? { duration: HOLD_MS / 1000, ease: 'linear' } : { duration: 0.25, ease: 'easeOut' }}
              />
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
