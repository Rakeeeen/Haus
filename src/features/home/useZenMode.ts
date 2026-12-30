import { useEffect, useRef, useState } from 'react';
import type { CardId } from '@/features/home/useCardSelection';

/** An undisturbed focus session (or the idle Time card) runs this long before the open card grows to the window's foot. */
const ZEN_FIRST_MS = 5 * 60_000;
/** After you wave it off by hovering in from the left edge, it comes back after this. */
const ZEN_RESUME_MS = 3 * 60_000;

// Home opens grown on a wide screen, and is then found as it was left: a card grown before another page or tab is grown
// still, not shrunk for having been left. The wait to grow again runs on while away: leaving Home doesn't start it over.
interface Left { grown: boolean; since: number | null; first: boolean }
let left: Left | null = null;
/** As on a first opening (each test's own start). */
export const forgetLeftCard = (): void => { left = null; };
const opensGrown = (): boolean => window.matchMedia?.('(min-width: 1024px)')?.matches ?? false;
const waited = (since: number, first: boolean): boolean => Date.now() - since >= (first ? ZEN_FIRST_MS : ZEN_RESUME_MS);
/** How it is found: grown if it was left so, or if its wait ran out meanwhile. */
const foundGrown = (): boolean => (left ? left.grown || (left.since !== null && waited(left.since, left.first)) : opensGrown());

/**
 * ZEN MODE — once a focus session has run undisturbed past the threshold, or the Time card has sat there as the idle view
 * that long, the open card reaches down to the window's foot. Scrolling down, the side or the arrows bring it back; if the
 * same still holds and nothing is touched, it grows again after `ZEN_RESUME_MS`. The clock follows what is on screen: turning
 * to Water or Finance resets it even if a session runs behind, since zen is for the card being looked at.
 */
export function useZenMode(opts: { cardId: CardId; focusActive: boolean; now: Date }) {
  const { cardId, focusActive, now } = opts;
  const [zenMode, setZenMode] = useState(foundGrown);
  const zenEligible = cardId === 'pomodoro' ? focusActive : cardId === 'time';
  const zenSinceRef = useRef<number | null>(left?.since ?? null);
  const zenIsFirstRef = useRef(left?.first ?? true);
  useEffect(() => { left = { grown: zenMode, since: zenSinceRef.current, first: zenIsFirstRef.current }; });

  useEffect(() => {
    if (zenEligible) {
      if (zenSinceRef.current === null) {
        zenSinceRef.current = Date.now();
        zenIsFirstRef.current = true;
      }
    } else {
      zenSinceRef.current = null;
      setZenMode(false);
    }
  }, [zenEligible]);

  // Rechecked on every tick of `now`, so the threshold fires without a timeout of its own (and can't drift if the tab is hidden).
  useEffect(() => {
    if (!zenEligible || zenMode || zenSinceRef.current === null) return;
    if (waited(zenSinceRef.current, zenIsFirstRef.current)) setZenMode(true);
  }, [now, zenEligible, zenMode]);

  const exitZen = () => {
    if (!zenMode) return;
    setZenMode(false);
    zenSinceRef.current = Date.now();
    zenIsFirstRef.current = false;
  };

  const zenActive = zenMode && (cardId === 'pomodoro' || cardId === 'time');

  return { zenActive, exitZen };
}
