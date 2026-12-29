import { animate } from 'framer-motion';
import type { Glide } from '@/features/home/stripMotion';
import { stillMotion } from '@/lib/performanceMode';

/**
 * Brings the page to `to` in step with the strips as they fold, unfold or change places (`glide` is theirs). Scrolling it
 * frame by frame while their heights changed made the Mac app draw about 84 frames a second on a 120 Hz screen (108 this
 * way): so the page's column slides as one layer, and is scrolled once, at the end.
 *
 * The slide runs on the clock the strips run on (framer's). A slide of the browser's own set off a frame apart from them,
 * and on so steep a curve a frame is a dozen pixels: the open card ran past its place and came back.
 * `inside` is anything in the page. Returns how to stop, which leaves the page where it is seen to be.
 */
export function followScroll(inside: Element | null, to: number, { duration, ease, delay = 0 }: Glide): () => void {
  const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' });
  const page = inside?.closest<HTMLElement>('.page-frame');
  const from = window.scrollY;
  if (stillMotion() || !page || from === to) { jump(to); return () => {}; }

  let done = false;
  let slid = 0;
  // The slide is taken off and the page scrolled in the same turn, so no frame shows one without the other.
  const end = (top: number) => {
    done = true;
    window.removeEventListener('wheel', yieldToHim);
    page.style.translate = '';
    page.style.willChange = '';
    jump(top);
  };
  page.style.willChange = 'translate';
  const slide = animate(0, from - to, {
    duration, ease, delay,
    onUpdate: (y) => { if (!done) { slid = y; page.style.translate = `0 ${y}px`; } },
    onComplete: () => { if (!done) end(to); },
  });
  const stop = () => {
    if (done) return;
    slide.stop();
    end(from - slid);
  };
  // A scroll of his own that is let through (not swallowed by `watchGrownWheel`) takes the page back from this one.
  function yieldToHim(e: WheelEvent) { if (!e.defaultPrevented) stop(); }
  window.addEventListener('wheel', yieldToHim, { passive: true });
  return stop;
}
