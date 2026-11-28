import { useRef } from 'react';

/** Two presses on the same thing within this are a double press. */
const WITHIN_MS = 500;

/**
 * One press picks, a second one soon after opens — worked out here rather than from the browser's `dblclick`, which phones
 * don't reliably send. Returns whether this press is the second.
 */
export function useDoubleTap(): (id: string) => boolean {
  const last = useRef({ id: '', at: 0 });
  return (id) => {
    const now = Date.now();
    const second = last.current.id === id && now - last.current.at < WITHIN_MS;
    last.current = second ? { id: '', at: 0 } : { id, at: now };
    return second;
  };
}
