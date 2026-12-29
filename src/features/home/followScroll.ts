import type { Glide } from '@/features/home/stripMotion';
import { stillMotion } from '@/lib/performanceMode';

/**
 * Brings the page to `to` in step with the strips as they fold, unfold or change places (`glide` is theirs). Scrolling it
 * frame by frame while their heights changed made the Mac app draw about 84 frames a second on a 120 Hz screen (108 this
 * way): so the page's column slides as one layer, which is the graphics card's work, and is scrolled once, at the end.
 * `inside` is anything in the page. Returns how to stop, which leaves the page where it is seen to be.
 */
export function followScroll(inside: Element | null, to: number, { duration, ease, delay = 0 }: Glide): () => void {
  const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' });
  const page = inside?.closest<HTMLElement>('.page-frame');
  const from = window.scrollY;
  if (stillMotion() || !page?.animate || from === to) { jump(to); return () => {}; }

  const slide = page.animate([{ translate: '0 0' }, { translate: `0 ${from - to}px` }],
    { duration: duration * 1000, delay: delay * 1000, easing: `cubic-bezier(${ease.join(',')})`, fill: 'forwards' });
  let done = false;
  // The slide is taken off and the page scrolled in the same turn, so no frame shows one without the other.
  const end = (top: number) => {
    done = true;
    window.removeEventListener('wheel', yieldToHim);
    slide.cancel();
    jump(top);
  };
  const stop = () => {
    if (done) return;
    end(slide.playState === 'finished' ? to : from + (to - from) * (slide.effect?.getComputedTiming().progress ?? 0));
  };
  // A scroll of his own that is let through (not swallowed by `watchGrownWheel`) takes the page back from this one.
  function yieldToHim(e: WheelEvent) { if (!e.defaultPrevented) stop(); }
  window.addEventListener('wheel', yieldToHim, { passive: true });
  slide.onfinish = () => { if (!done) end(to); };
  return stop;
}
