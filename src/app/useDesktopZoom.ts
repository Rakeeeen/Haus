import { useEffect } from 'react';
import { wheelZoomFactor, zoomKeyFactor } from '@/domain/desktopZoom';
import { desktopCall, isDesktopApp, onDesktopEvent } from '@/lib/desktopShell';

/** Set on <html> while the Mac app's view is magnified: global.css then shows the Mac's own cursor instead of Haus's. */
const MAGNIFIED_ATTR = 'data-magnified';

/**
 * Zoom in the Mac app, the magnifying kind (`desktop/src-tauri/src/zoom.rs`): the mouse wheel with ⌘ or ⌃, and ⌘+ / ⌘− / ⌘0,
 * enlarge the view around the pointer as a pinch on the trackpad does. While it is enlarged, Haus's drawn cursor (which the
 * page draws where it thinks the pointer is) gives way to the Mac's. Does nothing in a browser, which has its own zoom.
 */
export function useDesktopZoom(): void {
  useEffect(() => {
    if (!isDesktopApp()) return;
    const magnify = (factor: number) => desktopCall('magnify', { factor }).catch(() => {});

    const onKey = (e: KeyboardEvent) => {
      const factor = zoomKeyFactor(e.key, e.metaKey);
      if (factor === null) return;
      e.preventDefault();
      magnify(factor);
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      magnify(wheelZoomFactor(e.deltaY, e.deltaMode === WheelEvent.DOM_DELTA_PIXEL));
    };
    // What the app last said; during a pinch the drawn cursor gives way at once (the app only hears of the pinch at its
    // next look), and after it the app's word stands.
    let magnified = false;
    let pinching = false;
    const show = () => document.documentElement.toggleAttribute(MAGNIFIED_ATTR, magnified || pinching);
    const stopWatching = onDesktopEvent<string>('magnified', (state) => {
      magnified = state === 'yes';
      show();
    });
    const onPinchStart = () => { pinching = true; show(); };
    const onPinchEnd = () => { pinching = false; show(); };
    window.addEventListener('gesturestart', onPinchStart);
    window.addEventListener('gestureend', onPinchEnd);

    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      stopWatching();
      window.removeEventListener('gesturestart', onPinchStart);
      window.removeEventListener('gestureend', onPinchEnd);
      document.documentElement.removeAttribute(MAGNIFIED_ATTR);
    };
  }, []);
}
