import { useEffect, useRef } from 'react';
import type React from 'react';
import { tornOff } from '@/ui/tabTear';

/** How far the pointer goes before a press on a tab is a drag, not a click. */
const SLOP = 4;
const SETTLE_MS = 180;
const SLIDE = `transform ${SETTLE_MS}ms cubic-bezier(0.23, 1, 0.32, 1)`;

/** The strip as it stood when the drag began, left to right on screen (which is last to first in a right-to-left strip). */
function measure(list: HTMLElement, held: HTMLElement) {
  const tabs = Array.from(list.querySelectorAll<HTMLElement>('[data-tab]'))
    .map((el) => ({ el, left: el.offsetLeft, width: el.offsetWidth }))
    .sort((a, b) => a.left - b.left);
  const from = tabs.findIndex((t) => t.el === held);
  const gap = tabs.length > 1 ? tabs[1].left - (tabs[0].left + tabs[0].width) : 0;
  return { tabs, from, gap, rtl: getComputedStyle(list).direction === 'rtl' };
}
type Strip = ReturnType<typeof measure>;

/** The held tab follows the pointer by `dx`, inside the strip; the tabs it passes make room. Returns where it would land. */
function follow({ tabs, from, gap }: Strip, dx: number): { to: number; rest: number } {
  const me = tabs[from];
  const end = tabs[tabs.length - 1];
  const at = Math.max(tabs[0].left - me.left, Math.min(dx, end.left + end.width - me.left - me.width));
  me.el.style.transform = `translateX(${at}px)`;
  // A neighbour gives way as soon as the held tab's front edge covers half of it, whatever the two widths are: a narrow
  // pinned tab moves as readily as a wide one.
  const passed = tabs.filter((t, i) => (i > from ? me.left + me.width + at > t.left + t.width / 2 : i < from && me.left + at < t.left + t.width / 2));
  const to = from + passed.length * Math.sign(at);
  let rest = 0;
  tabs.forEach((tab, i) => {
    if (i === from) return;
    const passedRight = i > from && i <= to;
    const passedLeft = i < from && i >= to;
    if (passedRight) rest += tab.width + gap;
    if (passedLeft) rest -= tab.width + gap;
    tab.el.style.transition = SLIDE;
    tab.el.style.transform = passedRight ? `translateX(${-(me.width + gap)}px)` : passedLeft ? `translateX(${me.width + gap}px)` : '';
  });
  return { to, rest };
}

function release({ tabs }: Strip) {
  for (const { el } of tabs) { el.style.transition = ''; el.style.transform = ''; delete el.dataset.dragging; }
}

/** The click that ends a drag is not a click on the tab. */
function swallowClick() {
  const stop = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
  window.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', stop, true));
}

/** Pulled away from the strip, the tab goes with the pointer and the others close up as they were. */
function pullAway({ tabs, from }: Strip, dx: number, dy: number) {
  tabs.forEach((tab, i) => { tab.el.style.transform = i === from ? `translate(${dx}px, ${dy}px)` : ''; });
}

/**
 * Dragging a tab along its strip, as a browser does it: it follows the pointer, the others slide out of its way, and only
 * when it is let go is the new order kept. With `onTear`, a tab let go far from the strip leaves it for a window of its own,
 * opened where it was dropped (`at`, on the screen). Call the result from the tab's pointerdown.
 */
export function useTabDrag(onMove: (id: string, index: number) => void, onTear?: (id: string, at: { x: number; y: number }) => void) {
  const move = useRef(onMove);
  move.current = onMove;
  const tear = useRef(onTear);
  tear.current = onTear;
  const end = useRef<() => void>(() => {});
  useEffect(() => () => end.current(), []);

  return (e: React.PointerEvent<HTMLElement>, id: string) => {
    const held = e.currentTarget;
    const list = held.parentElement;
    if (e.button !== 0 || !list) return;
    const from = e.clientX;
    const fromY = e.clientY;
    let torn = false;
    let strip: Strip | null = null;
    let to = 0;
    let rest = 0;
    const onPointer = (at: PointerEvent) => {
      if (!strip && Math.abs(at.clientX - from) <= SLOP && Math.abs(at.clientY - fromY) <= SLOP) return;
      if (!strip) { strip = measure(list, held); held.dataset.dragging = ''; }
      torn = !!tear.current && tornOff(at.clientX, at.clientY, list.getBoundingClientRect(), window.innerWidth);
      if (torn) pullAway(strip, at.clientX - from, at.clientY - fromY);
      else ({ to, rest } = follow(strip, at.clientX - from));
    };
    const stop = (at?: Event) => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      if (!strip) return;
      const done = strip;
      swallowClick();
      if (torn) {
        release(done);
        // Cancelled by the system (not let go): the tab stays where it was.
        if (at?.type === 'pointerup') tear.current?.(id, { x: (at as PointerEvent).screenX, y: (at as PointerEvent).screenY });
        return;
      }
      // Slide into the gap first, then keep the order: the screen doesn't jump.
      held.style.transition = SLIDE;
      held.style.transform = `translateX(${rest}px)`;
      setTimeout(() => {
        release(done);
        move.current(id, done.rtl ? done.tabs.length - 1 - to : to);
      }, SETTLE_MS);
    };
    end.current = stop;
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };
}
