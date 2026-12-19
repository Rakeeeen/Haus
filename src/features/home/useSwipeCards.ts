import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { swipeTarget } from '@/domain/swipeStep';
import { swipeSign } from '@/lib/lang';
import type { CardId } from '@/features/home/useCardSelection';

/**
 * A sideways swipe moves to the neighbouring card. Spread the handlers on the area that takes it; it needs
 * `touch-action: pan-y`, so that the page still scrolls up and down from there. A swipe is not also a press: the click
 * that may follow it is swallowed. (No pointer capture: it would take the clicks away from the buttons inside.)
 */
export function useSwipeCards(ids: readonly CardId[], active: CardId, onPick: (id: CardId) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      swiped.current = false;
      start.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (!start.current) return;
      const next = swipeTarget(ids, active, (e.clientX - start.current.x) * swipeSign(), e.clientY - start.current.y);
      start.current = null;
      if (!next) return;
      swiped.current = true;
      onPick(next);
    },
    onPointerCancel: () => { start.current = null; },
    onClickCapture: (e: MouseEvent<HTMLElement>) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
