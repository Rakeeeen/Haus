import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const SHOW_AFTER_MS = 350;
const TAP_TIP_MS = 3000;
const EDGE = 8;
const GAP = 8;

/**
 * The app's hover tooltip — one shared bubble for every element that carries `data-tip="…"`,
 * so it looks like the rest of the system instead of the browser's own yellow box.
 *
 * It follows the pointer's position rather than hover events, because a disabled button swallows
 * those but is still what `elementFromPoint` returns — and "Reopens at Fajr" lives on exactly such
 * a button. A finger has no hover, so there a tap shows it, on things that do nothing else.
 */
export const TooltipLayer = () => {
  const [tip, setTip] = useState<{ text: string; rect: DOMRect } | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let current: Element | null = null;
    let timer = 0;
    let frame = 0;
    let last: { x: number; y: number } | null = null;

    const hide = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      window.clearTimeout(timer);
      current = null;
      setTip(null);
      setPos(null);
    };

    // The element under the pointer is looked up once a frame, not on every move event: `elementFromPoint` makes the browser
    // bring layout up to date, and a mouse reports many moves per frame.
    const look = () => {
      frame = 0;
      if (!last) return;
      const el = document.elementFromPoint(last.x, last.y)?.closest('[data-tip]') ?? null;
      if (el === current) return;
      window.clearTimeout(timer);
      current = el;
      setTip(null);
      setPos(null);
      const text = el?.getAttribute('data-tip');
      if (el && text) timer = window.setTimeout(() => setTip({ text, rect: el.getBoundingClientRect() }), SHOW_AFTER_MS);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      last = { x: e.clientX, y: e.clientY };
      if (!frame) frame = window.requestAnimationFrame(look);
    };

    const onTap = (e: PointerEvent) => {
      hide();
      if (e.pointerType !== 'touch' || !(e.target instanceof Element)) return;
      const el = e.target.closest('[data-tip]');
      const text = el?.getAttribute('data-tip');
      if (!el || !text || el.closest('button, a, [role="button"]')) return;
      setTip({ text, rect: el.getBoundingClientRect() });
      timer = window.setTimeout(hide, TAP_TIP_MS);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onTap);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    document.addEventListener('keydown', hide);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onTap);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('blur', hide);
      document.removeEventListener('keydown', hide);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  // Place it above the element (below, if there's no room), kept inside the window.
  useLayoutEffect(() => {
    if (!tip || !boxRef.current) return;
    const box = boxRef.current.getBoundingClientRect();
    const left = Math.min(Math.max(tip.rect.left + tip.rect.width / 2 - box.width / 2, EDGE), window.innerWidth - box.width - EDGE);
    const above = tip.rect.top - box.height - GAP;
    setPos({ left, top: above >= EDGE ? above : tip.rect.bottom + GAP });
  }, [tip]);

  if (!tip) return null;
  return (
    <div
      ref={boxRef}
      role="tooltip"
      className="pointer-events-none fixed z-[10000] max-w-[260px] whitespace-pre-line rounded-box bg-ink text-paper font-mono-main text-[10px] font-bold uppercase tracking-[0.15em] leading-snug px-3 py-2"
      style={{
        left: pos?.left ?? 0, top: pos?.top ?? 0, opacity: pos ? 1 : 0,
        transform: pos ? 'none' : 'translateY(6px) scale(0.9)', transformOrigin: 'center bottom',
        transition: 'opacity 140ms ease, transform var(--spring-duration) var(--spring)',
      }}
    >
      {tip.text}
    </div>
  );
};
