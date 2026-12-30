import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { followScroll } from '@/features/home/followScroll';
import { FOLD, pageWait, SWAP } from '@/features/home/stripMotion';
import { maxScroll, scrollForCard, STRIP_GAP, type stripSizes } from '@/features/home/stripSizes';
import { laidTop } from '@/ui/laidTop';

interface Resting {
  openAt: number; count: number; wide: boolean; zenActive: boolean;
  sizes: ReturnType<typeof stripSizes>; windowHeight: number;
}

/** Where the page is to be for the open card, measured with whatever the strips are doing now. */
function restingPlace(stack: HTMLElement | null, { openAt, count, wide, sizes, windowHeight }: Resting): number {
  const top = laidTop(stack);
  const below = document.documentElement.scrollHeight - top - (stack?.offsetHeight ?? 0);
  const page = { top, rest: sizes.rest, open: sizes.open, below, windowHeight };
  // On a narrow screen it is the card's head that is brought up, the strip before it still in sight; never further than
  // the page goes.
  if (!wide) return openAt <= 0 ? 0 : Math.min(maxScroll(count, page), top + (openAt - 1) * (sizes.rest + STRIP_GAP));
  return scrollForCard(openAt, count, page);
}

/** Left this long without a touch, a page scrolled away from its open card goes back to it (wide screens). */
export const SETTLE_AFTER_MS = 30_000;
const ACTIVITY = ['wheel', 'pointerdown', 'pointermove', 'keydown', 'touchstart', 'scroll'] as const;

/** Writing something, or answering a dialog: nothing is moved under him. */
const busy = (): boolean => !!document.querySelector('[role="dialog"]') || !!document.activeElement?.closest('input, textarea, [contenteditable="true"]');

/** Brings the page to the open card, however it came to be open. The first time it is simply there. */
export function useRestingScroll(stack: RefObject<HTMLElement | null>, resting: Resting): void {
  const { openAt, zenActive, windowHeight } = resting;

  // The browser's scroll anchoring chases whatever it is holding as strips fold, and cancels the scroll to the opened
  // card half-way. The heights here are its own business while the strips are up.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.overflowAnchor = 'none';
    return () => { root.style.overflowAnchor = ''; };
  }, []);

  const was = useRef({ zenActive, openAt });
  const placed = useRef(false);
  useLayoutEffect(() => {
    const back = was.current.zenActive && !zenActive;
    const another = was.current.openAt !== openAt;
    was.current = { zenActive, openAt };
    // Found grown, it has arrived: the change out of it is a change like any other.
    if (zenActive) placed.current = true;
    if (zenActive || openAt < 0) return undefined;
    const to = restingPlace(stack.current, resting);
    // Back from grown to the same card, scrolled for: the page sets off with the strips unfolding above it. A change of
    // cards otherwise, grown before or not.
    if (back && !another) return followScroll(stack.current, to, { ...FOLD, delay: pageWait(openAt) });
    if (placed.current) return followScroll(stack.current, to, SWAP);
    // A frame later: arriving on a page sends it to its top, after this has run. Placed only once it is done, as
    // development runs an arrival twice over.
    const frame = requestAnimationFrame(() => { placed.current = true; window.scrollTo({ top: to, behavior: 'instant' }); });
    return () => cancelAnimationFrame(frame);
  }, [zenActive, openAt, windowHeight]);

  // Scrolled away and left alone: back to where the open card rests (SPEC 4.9). The grown card has its own way back.
  const latest = useRef(resting);
  latest.current = resting;
  useEffect(() => {
    if (zenActive || openAt < 0 || !resting.wide) return undefined;
    let timer = 0;
    let stop = () => {};
    const settle = () => {
      if (busy()) { wait(); return; }
      const to = restingPlace(stack.current, latest.current);
      if (Math.abs(window.scrollY - to) > 8) stop = followScroll(stack.current, to, SWAP);
    };
    function wait() {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, SETTLE_AFTER_MS);
    }
    // Its own slide scrolls once, at the end; that is no touch of his, and finds the page already there.
    for (const type of ACTIVITY) window.addEventListener(type, wait, { capture: true, passive: true });
    wait();
    return () => {
      window.clearTimeout(timer);
      stop();
      for (const type of ACTIVITY) window.removeEventListener(type, wait, { capture: true });
    };
  }, [zenActive, openAt, resting.wide]);
}
