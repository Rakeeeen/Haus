import React, { useEffect } from 'react';
import { MIN_PRESS_MS } from '@/ui/springPose';
import { setOwnPointer } from '@/lib/desktopShell';

export const useCustomCursor = (cursorRef: React.RefObject<HTMLDivElement>): void => {
  useEffect(() => {
    const el = cursorRef.current;
    if (!el) return;

    let mouseX = -999;
    let mouseY = -999;
    let visible = false;
    let frameId = 0;

    // Hide until it first moves
    el.style.opacity = '0';

    // In the Mac app the system's arrow is hidden natively while this one is drawn (not on a narrow window, where it isn't).
    const tellApp = () => setOwnPointer(getComputedStyle(el).display !== 'none');
    tellApp();
    window.addEventListener('resize', tellApp);

    // The pointer is drawn once per frame, and only when it moved — not every frame while the mouse
    // sits still. It keeps one shape over everything; a press squeezes it (CSS on the arrow itself,
    // global.css, .custom-cursor-svg), so the position follows the mouse exactly while only the arrow
    // has weight.
    const draw = () => {
      frameId = 0;
      el.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    };
    const schedule = () => { if (!frameId) frameId = requestAnimationFrame(draw); };

    const onMouseMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        el.style.opacity = '1';
      }
      schedule();
    };

    window.addEventListener('pointermove', onMouseMove);

    // Gone from the page (out of the window, or onto the Mac app's window buttons, where the system draws its own): ours
    // goes too, rather than standing where it was last.
    const onOut = (e: PointerEvent) => { if (!e.relatedTarget) { visible = false; el.style.opacity = '0'; } };
    window.addEventListener('pointerout', onOut);

    // A press is held at least MIN_PRESS_MS, so a quick click still shows (as in usePressHold).
    let pressedAt = 0;
    const onDown = () => { pressedAt = Date.now(); el.setAttribute('data-pressed', ''); };
    const onUp = () => {
      window.setTimeout(() => el.removeAttribute('data-pressed'), Math.max(0, MIN_PRESS_MS - (Date.now() - pressedAt)));
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointermove', onMouseMove);
      window.removeEventListener('pointerout', onOut);
      window.removeEventListener('resize', tellApp);
      setOwnPointer(false);
      cancelAnimationFrame(frameId);
    };
  }, [cursorRef]);

};
