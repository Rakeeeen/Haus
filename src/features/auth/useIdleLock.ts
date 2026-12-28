import { useCallback, useEffect, useState } from 'react';
import { isBiometricFresh, parseUsedAt } from '@/domain/biometricWindow';

/** Where this device keeps when Haus was last used, once the fingerprint has been given. */
const USED_AT_KEY = 'biometric_cleared_at';
/** What counts as using it. */
const TOUCHES = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const;
/** A moving pointer reports many times a second: the time is written this often at most. */
const STAMP_MS = 30_000;

const usedLately = (): boolean => isBiometricFresh(parseUsedAt(localStorage.getItem(USED_AT_KEY)));
const stamp = (): void => localStorage.setItem(USED_AT_KEY, String(Date.now()));

/**
 * Whether the fingerprint still stands: kept by using Haus, lost after an hour of leaving it alone. It is judged at the next
 * touch (or the window coming back), not on a timer: what runs in the background, the reminders among it, goes on until
 * then. Returns it and how to set it.
 */
export function useIdleLock(): [boolean, (cleared: boolean) => void] {
  const [cleared, setState] = useState(usedLately);

  const set = useCallback((next: boolean) => {
    if (next) stamp(); else localStorage.removeItem(USED_AT_KEY);
    setState(next);
  }, []);

  useEffect(() => {
    if (!cleared) return undefined;
    let stamped = 0;
    const touch = (event: Event) => {
      // Judged before it is counted: the touch that ends an idle hour must not renew it, nor reach the page.
      if (!usedLately()) { event.stopPropagation(); setState(false); return; }
      if (Date.now() - stamped < STAMP_MS) return;
      stamped = Date.now();
      stamp();
    };
    const back = () => { if (document.visibilityState === 'visible' && !usedLately()) setState(false); };
    for (const type of TOUCHES) window.addEventListener(type, touch, { capture: true, passive: true });
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
    return () => {
      for (const type of TOUCHES) window.removeEventListener(type, touch, { capture: true });
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('focus', back);
    };
  }, [cleared]);

  return [cleared, set];
}
