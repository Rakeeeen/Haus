import { rainLoop } from '@/ui/rain/rainLoop';
import type { ToRain } from '@/ui/rain/rainMessages';

/** The rain runs here, off the page's thread, so nothing it does can hold up what the page is moving. */
const scope = self as unknown as {
  requestAnimationFrame?: (frame: (now: number) => void) => number;
  onmessage: ((e: MessageEvent<ToRain>) => void) | null;
};

const hear = rainLoop((frame) => scope.requestAnimationFrame
  ? scope.requestAnimationFrame(frame)
  : self.setTimeout(() => frame(performance.now()), 16));
scope.onmessage = (e) => hear(e.data);
