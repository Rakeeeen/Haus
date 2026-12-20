import { useCallback, useRef, useState } from 'react';

/**
 * The figures a confirmation was showing when it was pressed, kept on screen while the books are written. The balances change
 * before the writing is done, and reading them again would count the same money twice: "the bank says…", "more than the bank
 * holds", in red, for the moment before the card goes. `release` puts the live figures back (the write failed, or the window
 * is opened again).
 */
export function useHeld<T>(live: T) {
  const [held, setHeld] = useState<T | null>(null);
  const latest = useRef(live);
  latest.current = live;
  const hold = useCallback(() => setHeld(latest.current), []);
  const release = useCallback(() => setHeld(null), []);
  return { shown: held ?? live, hold, release };
}
