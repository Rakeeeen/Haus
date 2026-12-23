import { useEffect, useRef, useState } from 'react';
import { useNotices, type ToldNotice } from '@/lib/noticeStore';

export const SHOWN_MS = 4500;
/** How long it stays once a finger or the pointer has left it. */
export const AFTER_HOLD_MS = 1500;

/**
 * The notification being shown right now: one that arrives while this is on screen, for a few seconds. While it is held
 * (hovered, pressed, focused) it stays; let go, it goes a moment later.
 */
export function useArrival() {
  const newest = useNotices().list[0];
  const since = useRef(Date.now());
  const [shown, setShown] = useState<ToldNotice | null>(null);
  const [held, setHeld] = useState(false);
  const wasHeld = useRef(false);

  useEffect(() => {
    if (newest && newest.at >= since.current) setShown(newest);
  }, [newest?.key]);

  useEffect(() => {
    if (!shown) { wasHeld.current = false; return undefined; }
    if (held) { wasHeld.current = true; return undefined; }
    const timer = setTimeout(() => { setShown(null); wasHeld.current = false; }, wasHeld.current ? AFTER_HOLD_MS : SHOWN_MS);
    return () => clearTimeout(timer);
  }, [shown, held]);

  return { shown, hold: () => setHeld(true), release: () => setHeld(false), dismiss: () => { setShown(null); setHeld(false); } };
}
