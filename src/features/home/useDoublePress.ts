import { useRef } from 'react';
import type { CardId } from '@/features/home/useCardSelection';

/** A second press this soon, this near, is a double press. */
const TWICE_MS = 500;
const TWICE_PX = 12;

/**
 * A double press on a closed strip. The first press moves the strips, so the second lands on whatever slid under the
 * pointer: it is judged by the spot and still means the first. `picked` notes the first; `onClickCapture` catches the second.
 */
export function useDoublePress(onDouble: (id: CardId, e: React.MouseEvent) => void) {
  const first = useRef<{ id: CardId; at: number; x: number; y: number } | null>(null);
  const picked = (id: CardId, e: React.MouseEvent) => {
    first.current = { id, at: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  const onClickCapture = (e: React.MouseEvent) => {
    const before = first.current;
    if (!before || e.timeStamp - before.at > TWICE_MS || Math.hypot(e.clientX - before.x, e.clientY - before.y) > TWICE_PX) return;
    first.current = null;
    e.stopPropagation();
    onDouble(before.id, e);
  };
  return { picked, onClickCapture };
}
