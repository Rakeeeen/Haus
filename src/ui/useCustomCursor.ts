import { useEffect, type RefObject } from 'react';
import { MIN_PRESS_MS } from '@/ui/springPose';
import { isDesktopApp, setOwnPointer } from '@/lib/desktopShell';
import { watchClickables } from '@/ui/cursorTilt';

/**
 * Moves Haus's arrow with the mouse, and decides which arrow is on screen: ours while a mouse moves over the page, the
 * system's otherwise. One attribute says it (`html[data-own-pointer]`), so there is never none and never two.
 */
export const useCustomCursor = (cursorRef: RefObject<HTMLDivElement>): void => {
  useEffect(() => {
    const el = cursorRef.current;
    if (!el) return undefined;
    const root = document.documentElement;
    let x = 0;
    let y = 0;
    let frame = 0;
    let release = 0;
    let pressedAt = 0;

    // The one switch: the page's attribute, and in the Mac app the Mac's arrow held hidden with it (or given back).
    const own = (on: boolean) => {
      if (root.hasAttribute('data-own-pointer') === on) return;
      root.toggleAttribute('data-own-pointer', on);
      if (isDesktopApp()) setOwnPointer(on);
    };
    const draw = () => { frame = 0; el.style.transform = `translate3d(${x}px, ${y}px, 0)`; };
    const follow = (e: PointerEvent) => {
      // A finger has no arrow; and the Mac app behind another window can't dress the system's, which stays alone.
      if (e.pointerType !== 'mouse' || (isDesktopApp() && !document.hasFocus())) { own(false); return; }
      x = e.clientX;
      y = e.clientY;
      // Coming back, it is put in place before it is shown; after that it moves once a frame.
      if (!root.hasAttribute('data-own-pointer')) { draw(); own(true); } else if (!frame) frame = requestAnimationFrame(draw);
    };
    // Gone from the page (out of the window, onto its title bar buttons, into a native drag) or the window left.
    const leave = () => own(false);
    const out = (e: PointerEvent) => { if (!e.relatedTarget) leave(); };

    // A press is held at least MIN_PRESS_MS, so a quick click still shows (as in usePressHold).
    const down = (e: PointerEvent) => { follow(e); window.clearTimeout(release); pressedAt = Date.now(); el.toggleAttribute('data-pressed', true); };
    const up = () => { release = window.setTimeout(() => el.removeAttribute('data-pressed'), Math.max(0, MIN_PRESS_MS - (Date.now() - pressedAt))); };

    const events = [['pointermove', follow], ['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['pointerout', out]] as const;
    events.forEach(([type, on]) => window.addEventListener(type, on, { passive: true }));
    window.addEventListener('blur', leave);
    const stopTilting = watchClickables(el);
    return () => {
      stopTilting();
      events.forEach(([type, on]) => window.removeEventListener(type, on));
      window.removeEventListener('blur', leave);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(release);
      own(false);
    };
  }, [cursorRef]);
};
