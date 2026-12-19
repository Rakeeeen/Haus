import { useEffect } from 'react';
import { keyboardFrame } from '@/ui/keyboardFrame';

/**
 * A phone's keyboard covers the page without resizing it (iOS), so a sheet stuck to the bottom ended up under it, and the
 * browser shoved the whole screen up to show the field. While the keyboard is up this writes what can still be seen onto
 * <html> (`data-keyboard`, --visible-top, --visible-height, --keyboard), and global.css sits the sheets on the keyboard.
 * Mounted once for the whole app.
 */
export function useKeyboardInset(): void {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const root = document.documentElement;
    const apply = () => {
      const frame = keyboardFrame(root.clientHeight, view);
      if (!frame) {
        root.removeAttribute('data-keyboard');
        return;
      }
      const opening = !root.hasAttribute('data-keyboard');
      root.style.setProperty('--visible-top', `${frame.top}px`);
      root.style.setProperty('--visible-height', `${frame.height}px`);
      root.style.setProperty('--keyboard', `${frame.covered}px`);
      root.setAttribute('data-keyboard', '');
      // The field being typed in stays in view inside its sheet, which has just become shorter.
      const field = document.activeElement;
      if (opening && field?.closest('[data-sheet]')) requestAnimationFrame(() => field.scrollIntoView({ block: 'nearest' }));
    };
    view.addEventListener('resize', apply);
    view.addEventListener('scroll', apply);
    return () => {
      view.removeEventListener('resize', apply);
      view.removeEventListener('scroll', apply);
      root.removeAttribute('data-keyboard');
    };
  }, []);
}
