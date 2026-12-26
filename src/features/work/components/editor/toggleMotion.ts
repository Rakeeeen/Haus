import { stillMotion } from '@/lib/performanceMode';

/**
 * A toggle opens and closes by growing and shrinking, the page moving with it, instead of jumping. What is inside stays drawn
 * while it closes (`data-folding`, see styles/noteEditor.css), and a second press midway carries on from where it is.
 */
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const OPEN_MS = 260;
const CLOSE_MS = 220;

const running = new WeakMap<HTMLElement, Animation[]>();
const height = (el: Element) => el.getBoundingClientRect().height;

/**
 * `body` holds the toggle's line, then what is inside it. `apply` makes the change (open or closed) and must be instant: this
 * measures on both sides of it and eases between.
 */
export function foldToggle(toggle: HTMLElement, body: HTMLElement, open: boolean, apply: () => void): void {
  const from = height(body);
  const settle = () => {
    delete toggle.dataset.folding;
    running.get(body)?.forEach((run) => run.cancel());
    running.delete(body);
    body.style.overflow = '';
  };
  settle();
  apply();
  const [line, ...inside] = Array.from(body.children) as HTMLElement[];
  if (!line || !inside.length || !body.animate || stillMotion()) return;
  if (!open) toggle.dataset.folding = '';
  const to = height(open ? body : line);
  body.style.overflow = 'hidden';
  // Held at its end (`fill`) until the inside is hidden, or the full height would show for a frame.
  const timing: KeyframeAnimationOptions = { duration: open ? OPEN_MS : CLOSE_MS, easing: EASE, fill: 'forwards' };
  const grow = body.animate([{ height: `${from}px` }, { height: `${to}px` }], timing);
  const fade = inside.map((el) => el.animate({ opacity: open ? [0, 1] : [1, 0] }, timing));
  running.set(body, [grow, ...fade]);
  grow.onfinish = settle;
}
