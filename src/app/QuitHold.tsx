import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Toast } from '@/ui/Toast';
import { onDesktopEvent } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

/** As `HOLD` in `desktop/chrome/native/quit.mm`: how long ⌘Q must be held. */
const HOLD_MS = 1000;
/** How long the hint stays after ⌘Q is let go too early. */
const LINGER_MS = 1600;

/**
 * "Hold ⌘Q to quit": the Mac app quits only when ⌘Q is held (`native/quit.mm`, as Chrome's "Warn before quitting"). It rises at
 * the bottom as every short notice does; a line fills along it while the keys are held, and it stays a moment after a tap,
 * so a tap says what to do. Mounted only inside the Mac app.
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
        <Toast key="quit" icon={<kbd className="font-mono-main text-[14px] font-bold">⌘Q</kbd>} caption={tr('Closing Haus')}
          text={tr('Hold ⌘Q to quit')} fill={{ on: holding, ms: HOLD_MS }} />
      )}
    </AnimatePresence>
  );
}
