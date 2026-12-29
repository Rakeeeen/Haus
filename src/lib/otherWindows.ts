import { noticesChangedElsewhere } from '@/lib/noticeStore';
import { applyPerformance } from '@/lib/performanceMode';
import { snowChangedElsewhere } from '@/lib/snowChoice';
import { themeChangedElsewhere } from '@/lib/theme';

/** This device's settings, by the key each is kept under, and how a window takes a change another one made. */
const FOLLOW: Record<string, () => void> = {
  theme: themeChangedElsewhere,
  haus_perf: applyPerformance,
  haus_snow: snowChangedElsewhere,
  'haus.notices': noticesChangedElsewhere,
};

/**
 * One system across windows (the Mac app's torn-off tabs, a browser's tabs): a setting changed in one is in all at once.
 * The language is loaded again, as in the window that changed it: words, directions and measurements are worked out once.
 * Returns how to stop.
 */
export function followOtherWindows(reload: () => void = () => window.location.reload()): () => void {
  const hear = (e: StorageEvent) => {
    if (e.key === 'haus_lang') reload();
    else if (e.key) FOLLOW[e.key]?.();
  };
  window.addEventListener('storage', hear);
  return () => window.removeEventListener('storage', hear);
}
