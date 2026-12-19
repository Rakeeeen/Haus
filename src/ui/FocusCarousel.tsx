import { tr } from '@/lib/i18n';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, motion, PanInfo, useMotionValue, useMotionValueEvent } from 'framer-motion';

import { SPRING } from '@/ui/springPose';
import { isRtl, swipeSign } from '@/lib/lang';
import { createWheelSwipes, WHEEL_IDLE_MS, type WheelStep } from '@/ui/wheelPager';
// Fraction of a page the content has to travel for a release to commit to
// the next page instead of springing back.
const COMMIT_FRACTION = 0.18;
// A flick this quick (px per ms) turns the page however little it has moved.
const FLICK = 0.5;

function readStoredIndex(key: string | undefined, count: number): number {
  if (!key) return 0;
  try {
    const stored = Number(window.localStorage.getItem(key));
    // A place past the end (a page since removed) opens the last one.
    return Number.isInteger(stored) && stored >= 0 ? Math.min(stored, count - 1) : 0;
  } catch {
    return 0;
  }
}

/**
 * A horizontally swipeable set of pages with dot indicators underneath — the
 * timer's faces (TimerFaces), on Home's card and the Focus page.
 *
 * One motion value drives the track for every input: touch/mouse drag, and
 * a two-finger trackpad swipe (wheel events with horizontal delta). In both
 * the content follows the fingers live, then springs to the nearest page on
 * release — the same feel as a native iOS page control, and never more than
 * one page per gesture no matter how hard the flick.
 */
export const FocusCarousel: React.FC<{
  pages: React.ReactNode[];
  dotColor?: string;
  /** localStorage key to remember the page you were on — pass the same key
   *  everywhere the carousel appears so they all open on your last face. */
  persistKey?: string;
}> = ({ pages, dotColor, persistKey }) => {
  const count = pages.length;
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const [index, setIndex] = useState(() => readStoredIndex(persistKey, count));
  const indexRef = useRef(index);
  const x = useMotionValue(0);
  // Where page `i` sits: the track runs the way a swipe goes (lib/lang `swipeSign`), and each page keeps the page's direction.
  const sign = swipeSign();
  const at = useCallback((i: number, w: number) => -i * w * sign, [sign]);

  // The active dot follows wherever the content actually is — the nearest
  // page to its live position — rather than waiting on a gesture-end event.
  // A trackpad swipe has no clean end (just a wheel-event stream that tails
  // off), so keying the dot to the commit made it lag until something else
  // (a mouse move) happened to trigger a repaint.
  useMotionValueEvent(x, 'change', (v) => {
    const w = widthRef.current;
    if (!w) return;
    const nearest = Math.max(0, Math.min(count - 1, Math.round((-v * sign) / w)));
    setIndex((prev) => (prev === nearest ? prev : nearest));
  });

  const goTo = useCallback((i: number) => {
    const clamped = Math.max(0, Math.min(count - 1, i));
    indexRef.current = clamped;
    if (persistKey) {
      try { window.localStorage.setItem(persistKey, String(clamped)); } catch { /* storage unavailable — just don't remember */ }
    }
    animate(x, at(clamped, widthRef.current), SPRING);
  }, [count, x, persistKey, at]);

  // Track the container width so page offsets stay in pixels (and snap
  // correctly) across resizes.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      widthRef.current = el.clientWidth;
      setWidth(el.clientWidth);
      x.set(at(indexRef.current, el.clientWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [x, at]);

  // Two-finger trackpad swipe. Has to be a non-passive native listener —
  // React's onWheel is passive, and without preventDefault a horizontal
  // swipe also triggers the browser's own back/forward navigation gesture.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || count < 2) return;
    const swipes = createWheelSwipes();
    let base = 0;
    let idleTimer: number | undefined;

    /** Turns one page, or goes back, from where the swipe left the content. */
    const settle = (release: NonNullable<WheelStep['released']>) => {
      const w = widthRef.current;
      // Measured towards the next page: the content moves against the wheel's direction.
      const moved = (x.get() - base) * sign;
      const flick = -release.velocity * sign;
      if (moved < -w * COMMIT_FRACTION || (flick < -FLICK && moved < 0)) goTo(indexRef.current + 1);
      else if (moved > w * COMMIT_FRACTION || (flick > FLICK && moved > 0)) goTo(indexRef.current - 1);
      else goTo(indexRef.current);
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const w = widthRef.current;
      if (!w) return;
      const delta = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
      const step = swipes.step(delta, performance.now());
      // A new swipe counts from the page last chosen, even while the content is still on its way there.
      if (step.started) base = at(indexRef.current, w);
      const [first, last] = [Math.min(0, at(count - 1, w)), Math.max(0, at(count - 1, w))];
      if (step.move) x.set(Math.min(Math.min(base + w, last), Math.max(Math.max(base - w, first), x.get() - step.move)));

      window.clearTimeout(idleTimer);
      if (step.released) { settle(step.released); return; }
      idleTimer = window.setTimeout(() => {
        const release = swipes.stop();
        if (release) settle(release);
      }, WHEEL_IDLE_MS);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.clearTimeout(idleTimer);
    };
  }, [count, goTo, x, at, sign]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const w = widthRef.current;
    const offset = info.offset.x * sign, velocity = info.velocity.x * sign;
    const flicked = Math.abs(velocity) > 300;
    if (offset < -w * COMMIT_FRACTION || (flicked && velocity < 0)) goTo(indexRef.current + 1);
    else if (offset > w * COMMIT_FRACTION || (flicked && velocity > 0)) goTo(indexRef.current - 1);
    else goTo(indexRef.current);
  };

  return (
    <div
      className="w-full flex flex-col items-center gap-3 select-none"
      dir={sign === 1 ? 'ltr' : 'rtl'}
      // Hosts like Home's mini card navigate on click of the card itself —
      // without this, swiping (or even just releasing a drag) bubbles up as
      // a click and fires that navigation instead of just switching pages.
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div ref={containerRef} className="w-full overflow-hidden" style={{ overscrollBehaviorX: 'contain', touchAction: 'pan-y' }}>
        <motion.div
          className="flex"
          style={{ x }}
          drag={count > 1 ? 'x' : false}
          dragConstraints={{ left: Math.min(0, at(count - 1, width)), right: Math.max(0, at(count - 1, width)) }}
          dragElastic={0.12}
          dragMomentum={false}
          onDragEnd={handleDragEnd}
        >
          {pages.map((page, i) => (
            <div key={i} dir={isRtl() ? 'rtl' : 'ltr'} className="w-full min-w-0 overflow-hidden shrink-0 flex items-center justify-center">
              {page}
            </div>
          ))}
        </motion.div>
      </div>

      {count > 1 && (
        <div className="flex items-center gap-1.5">
          {pages.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={tr('View {n}', { n: i + 1 })}
              className="cursor-pointer p-1 -m-1"
            >
              <span
                className="block rounded-full transition-all duration-300 ease-out"
                style={{
                  width: i === index ? 14 : 5,
                  height: 5,
                  backgroundColor: dotColor ?? 'var(--ink)',
                  opacity: i === index ? 0.9 : 0.25,
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
