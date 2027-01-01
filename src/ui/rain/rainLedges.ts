import type { Ledge } from '@/ui/rain/rainScene';

/** How often what rain can land on is measured. */
const LOOK_MS = 200;
/** Anything that sets the page moving. */
const MOVES = ['pointerdown', 'keydown', 'wheel', 'scroll', 'resize'] as const;

/** Home's strips and its open card, where they are on the screen now. */
const measure = (): Ledge[] => [...document.querySelectorAll<HTMLElement>('[data-section]:not([aria-hidden])')].map((el) => {
  const { left, right, top, bottom } = el.getBoundingClientRect();
  return { id: el.dataset.section!, left, right, top, bottom };
});

const key = ({ id, left, right, top, bottom }: Ledge) => [id, left, right, top, bottom].map((v) => (typeof v === 'number' ? Math.round(v) : v)).join();

/**
 * Tells `send` what rain can land on, whenever that changes: only what has stood still between two looks, so nothing
 * splashes on a card that is on its way. Returns how to stop.
 */
export function watchLedges(send: (ledges: Ledge[]) => void): () => void {
  let before = new Set<string>();
  let sent = '';
  const tell = (ledges: Ledge[]) => {
    const now = ledges.map(key).join(';');
    if (now === sent) return;
    sent = now;
    send(ledges);
  };
  const look = () => {
    const ledges = measure();
    tell(ledges.filter((ledge) => before.has(key(ledge))));
    before = new Set(ledges.map(key));
  };
  const moved = () => { before = new Set(); tell([]); };
  const timer = window.setInterval(look, LOOK_MS);
  MOVES.forEach((name) => window.addEventListener(name, moved, { capture: true, passive: true }));
  return () => {
    window.clearInterval(timer);
    MOVES.forEach((name) => window.removeEventListener(name, moved, { capture: true }));
  };
}
