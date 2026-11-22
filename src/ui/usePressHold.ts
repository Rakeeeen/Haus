import { useEffect } from 'react';
import { MIN_PRESS_MS } from '@/ui/springPose';

const PRESSABLE = '.btn:not(:disabled), .spring-group > button:not(:disabled)';
/** What a button row counts as one of its buttons: a button itself, or the box a dropdown button sits in (a filter). */
const GROUP_ITEM = '.spring-group > *';

/**
 * Marks the pressed button with `data-pressed` for at least MIN_PRESS_MS. A real click is over
 * in well under the spring's time, so CSS `:active` alone would end before the push can show.
 * A button wrapped in a box of its own (a filter's dropdown) is marked on that box too, because the
 * row's push (global.css, `.spring-group`) is written for the row's direct children and the `.btn` inside them.
 * Mounted once for the whole app; global.css does the moving.
 */
export function usePressHold() {
  useEffect(() => {
    let pressed: Element[] = [];
    let pressedAt = 0;

    const down = (e: PointerEvent) => {
      const button = e.target instanceof Element ? e.target.closest(PRESSABLE) : null;
      const item = button?.closest(GROUP_ITEM);
      pressed = [button, item].filter((el, i, all): el is Element => !!el && all.indexOf(el) === i);
      pressedAt = Date.now();
      pressed.forEach((el) => el.setAttribute('data-pressed', ''));
    };
    const up = () => {
      const marked = pressed;
      pressed = [];
      if (marked.length === 0) return;
      window.setTimeout(
        () => marked.forEach((el) => el.removeAttribute('data-pressed')),
        Math.max(0, MIN_PRESS_MS - (Date.now() - pressedAt)),
      );
    };

    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
    };
  }, []);
}
