import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDismiss } from '@/ui/useDismiss';
import { isRtl } from '@/lib/lang';
import type { MenuItem } from '@/ui/ContextMenu';

const MARGIN = 8;

type Placed = { left: number; top: number; originX: number; originY: number; w: number; h: number };

/**
 * A context menu's workings (ui/ContextMenu): where it and its side list go once measured, what closes it, and the keys.
 */
export function useContextMenu(at: { x: number; y: number } | null, items: readonly MenuItem[], onClose: () => void) {
  // The real menu and list, and — separate refs, on purpose — the copies laid out out of sight to be measured. One ref on both a
  // leaving and an arriving element ends up null when the old one unmounts, and the menu then takes a click on itself for a click outside.
  const root = useRef<HTMLDivElement>(null);
  const flyout = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const measureFly = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Placed | null>(null);
  const [sub, setSub] = useState<{ index: number; top: number } | null>(null);
  const [subPlace, setSubPlace] = useState<{ left: number; top: number; w: number; h: number } | null>(null);
  useDismiss(at !== null, onClose, [root, flyout]);

  /** Opens (or moves) the list beside a line. A different line has a different list, which is measured afresh. */
  const showSub = (index: number, top: number) => {
    if (sub?.index !== index) setSubPlace(null);
    setSub({ index, top });
  };

  // Placed once it has a size: from the pointer, flipped to the other side where it would run off the window.
  useLayoutEffect(() => {
    if (!at) { setPlace(null); setSub(null); return; }
    const box = measure.current;
    if (!box) return;
    const { offsetWidth: w, offsetHeight: h } = box;
    // Right to left, the menu opens leftwards from the pointer.
    const left = isRtl()
      ? (at.x - w < MARGIN ? Math.min(at.x, window.innerWidth - w - MARGIN) : at.x - w)
      : (at.x + w + MARGIN > window.innerWidth ? Math.max(MARGIN, at.x - w) : at.x);
    const top = at.y + h + MARGIN > window.innerHeight ? Math.max(MARGIN, at.y - h) : at.y;
    setPlace({ left, top, originX: at.x - left, originY: at.y - top, w, h });
  }, [at, items.length]);

  // The list beside a line: to the right of the menu, or to its left where there is no room, and kept inside the window.
  useLayoutEffect(() => {
    if (!sub || !place) { setSubPlace(null); return; }
    const panel = measureFly.current;
    if (!panel) return;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const after = place.left + place.w + 4, before = place.left - w - 4;
    const left = isRtl()
      ? (before < MARGIN ? Math.min(after, window.innerWidth - w - MARGIN) : before)
      : (after + w + MARGIN > window.innerWidth ? Math.max(MARGIN, before) : after);
    setSubPlace({ left, top: Math.max(MARGIN, Math.min(sub.top, window.innerHeight - h - MARGIN)), w, h });
  }, [sub, place]);

  useEffect(() => {
    if (!at) return;
    const close = () => onClose();
    // Anything that moves the page under it, or another right click, ends it; scrolling its own long list doesn't.
    const onScroll = (e: Event) => { if (!(e.target instanceof Node && flyout.current?.contains(e.target))) onClose(); };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    window.addEventListener('blur', close);
    document.addEventListener('contextmenu', close, true);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('blur', close);
      document.removeEventListener('contextmenu', close, true);
    };
  }, [at, onClose]);

  const lines = () => Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[data-line]:not(:disabled)') ?? []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const inFlyout = flyout.current?.contains(document.activeElement);
    if (e.key === (isRtl() ? 'ArrowRight' : 'ArrowLeft') && inFlyout) {
      e.preventDefault();
      const index = sub?.index;
      setSub(null);
      requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>(`[data-line="${index}"]`)?.focus());
      return;
    }
    if (e.key === (isRtl() ? 'ArrowLeft' : 'ArrowRight') && !inFlyout) {
      const active = document.activeElement as HTMLElement | null;
      const index = active?.dataset.line !== undefined ? Number(active.dataset.line) : -1;
      if (index >= 0 && items[index]?.kind === 'submenu') {
        e.preventDefault();
        showSub(index, active!.getBoundingClientRect().top);
        requestAnimationFrame(() => flyout.current?.querySelector<HTMLButtonElement>('button')?.focus());
      }
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const all = inFlyout ? Array.from(flyout.current!.querySelectorAll<HTMLButtonElement>('button')) : lines();
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    const next = i === -1 ? (e.key === 'ArrowDown' ? 0 : all.length - 1) : e.key === 'ArrowDown' ? (i + 1) % all.length : (i - 1 + all.length) % all.length;
    all[next]?.focus();
  };

  return { root, flyout, measure, measureFly, place, sub, subPlace, setSub, showSub, onKeyDown };
}
