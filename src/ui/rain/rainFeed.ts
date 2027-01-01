import { desktopCall, isDesktopApp, onDesktopEvent } from '@/lib/desktopShell';
import { inkOf } from '@/ui/rain/rainInk';
import type { ToRain } from '@/ui/rain/rainMessages';

/** How often the theme's colour is read again: asking costs a style pass. */
const READ_MS = 1000;

type Send = (message: ToRain) => void;

/** The window's size and the mouse. A finger is not a thing rain lands on: it is gone as soon as it is seen. */
function feedWindow(send: Send): () => void {
  const view = () => send({ kind: 'view', view: { width: window.innerWidth, height: window.innerHeight, scale: window.devicePixelRatio || 1 } });
  const move = (e: PointerEvent) => send({ kind: 'pointer', pointer: e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null });
  const leave = () => send({ kind: 'pointer', pointer: null });
  view();
  window.addEventListener('resize', view);
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  return () => {
    window.removeEventListener('resize', view);
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
  };
}

/** Whether anyone can see the page. The Mac app's page is always "visible" to itself, so the app is asked. */
function feedSeen(send: Send): () => void {
  let shown = true;
  const tell = () => send({ kind: 'seen', seen: shown && !document.hidden });
  document.addEventListener('visibilitychange', tell);
  const stop = onDesktopEvent<boolean>('seen', (is) => { shown = is; tell(); });
  // An app from before it could say: it counts as seen.
  if (isDesktopApp()) void desktopCall<boolean>('window_seen').then((is) => { shown = is; tell(); }, () => {});
  tell();
  return () => { document.removeEventListener('visibilitychange', tell); stop(); };
}

/** Everything about the page that the rain follows, from `host`'s colour to what can be seen. Returns how to stop. */
export function feedRain(host: Element, send: Send): () => void {
  let colour = '';
  const read = () => {
    const now = getComputedStyle(host).color;
    if (now !== colour) send({ kind: 'ink', ink: inkOf((colour = now)) });
  };
  read();
  const timer = window.setInterval(read, READ_MS);
  const stops = [feedWindow(send), feedSeen(send), () => window.clearInterval(timer)];
  return () => stops.forEach((stop) => stop());
}
