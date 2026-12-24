import { useEffect } from 'react';
import { isBackPull } from '@/ui/historySwipeDecision';
import { isSwipeTaken } from '@/ui/swipeTaken';
import { isRtl } from '@/lib/lang';

/** How near the right edge a finger must land. */
const EDGE_PX = 20;
const PRESSABLE = 'a, button, input, textarea, select, [role="button"]';

/**
 * In Arabic, back lies to the right: on a touch screen, a finger drawn in from the right edge goes back a page, as Arabic
 * apps do. (The browser's own gesture stays on the left edge; a page can't move it.) `on` where there is somewhere to go.
 */
export function useEdgeSwipeBack(on: boolean): void {
  useEffect(() => {
    if (!on) return undefined;
    let from: { x: number; y: number } | null = null;
    const start = (e: TouchEvent) => {
      const { clientX: x, clientY: y } = e.touches[0];
      const atEdge = e.touches.length === 1 && isRtl() && x >= window.innerWidth - EDGE_PX && !isSwipeTaken(e.target, 1);
      from = atEdge ? { x, y } : null;
      // Or the browser takes the edge for its own «forward». A button there keeps its press.
      if (from && !(e.target instanceof Element && e.target.closest(PRESSABLE))) e.preventDefault();
    };
    const end = (e: TouchEvent) => {
      const at = e.changedTouches[0];
      if (from && isBackPull(at.clientX - from.x, at.clientY - from.y)) window.history.back();
      from = null;
    };
    const cancel = () => { from = null; };
    window.addEventListener('touchstart', start, { passive: false });
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', cancel);
    return () => {
      window.removeEventListener('touchstart', start);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', cancel);
    };
  }, [on]);
}
