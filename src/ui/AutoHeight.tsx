import React, { useLayoutEffect, useRef, useState } from 'react';

/** How long after `when` changes a new height still belongs to that change. */
const SWAP_MS = 600;

/**
 * Wraps content whose height changes (a list that filters or grows, a modal whose tab swaps its fields) so the box eases to
 * its new height on the system's spring, instead of jumping. It clips only while the height is moving: at rest nothing is
 * cut, so a popover (a dropdown, the calendar) opened from inside still shows in full.
 *
 * With `when`, only a height that comes with a new `when` is eased (the day turned to, say). What grows by itself inside (a
 * line opening with its own animation) is followed as it goes: two animations on one height dragged and overshot.
 */
export const AutoHeight: React.FC<{ children: React.ReactNode; when?: string }> = ({ children, when }) => {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);
  const [moving, setMoving] = useState(false);
  const last = useRef<number | null>(null);
  const settle = useRef<number | undefined>(undefined);
  const followsOwn = when !== undefined;
  const swappedAt = useRef(0);
  const shown = useRef(when);

  useLayoutEffect(() => {
    if (shown.current !== when) swappedAt.current = performance.now();
    shown.current = when;
  }, [when]);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => {
      const next = el.offsetHeight;
      if (followsOwn && performance.now() - swappedAt.current > SWAP_MS) {
        last.current = next;
        // Let go at once, before this frame is drawn (React would be a frame late).
        if (outer.current) outer.current.style.height = '';
        setHeight(undefined);
        setMoving(false);
        return;
      }
      if (last.current !== null && next !== last.current) {
        // Left to itself the box has no height to ease from: give it the one it had, before this frame is drawn.
        if (followsOwn && outer.current && !outer.current.style.height) {
          outer.current.style.height = `${last.current}px`;
          void outer.current.offsetHeight;
        }
        // Clipped at once, before this frame is drawn: waiting for React showed the new content spilling out for a frame.
        if (outer.current) outer.current.style.overflow = 'hidden';
        setMoving(true);
        // A transition that never runs (the same height, reduced motion) would never say it ended.
        window.clearTimeout(settle.current);
        settle.current = window.setTimeout(() => setMoving(false), 700);
      }
      last.current = next;
      setHeight(next);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => { watch.disconnect(); window.clearTimeout(settle.current); };
  }, [followsOwn]);

  return (
    <div
      ref={outer}
      style={{ height, overflow: moving ? 'hidden' : 'visible', transition: 'height var(--spring-duration) var(--spring)' }}
      onTransitionEnd={(e) => { if (e.target === e.currentTarget && e.propertyName === 'height') { window.clearTimeout(settle.current); setMoving(false); } }}
    >
      <div ref={inner}>{children}</div>
    </div>
  );
};
