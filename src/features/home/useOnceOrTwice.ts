import { useEffect, useRef } from 'react';

/** A second press this soon is a double press; a single one waits this long to be sure it is single. */
const TWICE_MS = 350;

/**
 * For something where one press does one thing and two another: the first is held back until no second follows. Only for
 * what needs it, since the single press is that much slower.
 */
export function useOnceOrTwice(): (key: string, once: () => void, twice: () => void) => void {
  const waiting = useRef<{ key: string; timer: number } | null>(null);
  const forget = () => { window.clearTimeout(waiting.current?.timer); waiting.current = null; };
  useEffect(() => forget, []);
  return (key, once, twice) => {
    const second = waiting.current?.key === key;
    forget();
    if (second) { twice(); return; }
    waiting.current = { key, timer: window.setTimeout(() => { waiting.current = null; once(); }, TWICE_MS) };
  };
}
