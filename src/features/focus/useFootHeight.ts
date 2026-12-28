import { useLayoutEffect, useState, type RefObject } from 'react';
import { laidTop } from '@/ui/laidTop';
import { useWindowHeight } from '@/ui/useElementHeight';

/** The page's own margin under its last card (PageFrame). */
const FOOT = 48;

/** The height that takes a card, `on`, down to the window's foot, with the page at its top to show all of it; 0 otherwise. */
export function useFootHeight(card: RefObject<HTMLElement | null>, on: boolean): number {
  const windowHeight = useWindowHeight();
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    setHeight(on ? windowHeight - laidTop(card.current) - FOOT : 0);
    if (on) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [on, windowHeight]);
  return height;
}
