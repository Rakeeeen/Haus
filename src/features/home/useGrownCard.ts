import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { followScroll } from '@/features/home/followScroll';
import { watchGrownWheel } from '@/features/home/grownWheel';
import { FOLD } from '@/features/home/stripMotion';
import { grownHeight } from '@/features/home/stripSizes';
import { laidTop } from '@/ui/laidTop';

/**
 * The open card while it has the window: it reaches down to the window's foot from where the strips start (`stack`), with the
 * page at its top, and scrolling down asks for the rest back. Returns its height, `open` while it is not grown.
 */
export function useGrownCard(stack: RefObject<HTMLElement | null>, { zenActive, exitZen }: { zenActive: boolean; exitZen: () => void }, { open, windowHeight }: { open: number; windowHeight: number }): number {
  const [grown, setGrown] = useState(open);
  useLayoutEffect(() => {
    if (!zenActive) return undefined;
    setGrown(grownHeight(windowHeight, laidTop(stack.current)));
    return followScroll(0, FOLD);
  }, [zenActive, windowHeight]);

  const giveBack = useRef(exitZen);
  giveBack.current = exitZen;
  useEffect(() => (zenActive ? watchGrownWheel(() => giveBack.current()) : undefined), [zenActive]);
  return zenActive ? grown : open;
}
