import React from 'react';
import { useHoldToConfirm } from '@/features/drill/useHoldToConfirm';

const HOLD_MS = 2000;

/**
 * The way out on a morning that can't wait: held for two seconds, it opens Haus and the day is kept as skipped
 * (the streak breaks). Quiet on purpose: it is there, not offered.
 */
export const SkipHold: React.FC<{ onSkip: () => void }> = ({ onSkip }) => {
  const { progress, handlers } = useHoldToConfirm(HOLD_MS, onSkip);
  return (
    <button
      type="button"
      {...handlers}
      className="ar relative overflow-hidden rounded-full px-4 py-1 text-[14px] text-ink/40 hover:text-ink/70 transition-colors select-none"
      aria-label="اضغط مطوّل عشان تتخطّى تمرين النهارده"
    >
      <span aria-hidden className="absolute inset-0 origin-right bg-ink/10" style={{ transform: `scaleX(${progress})` }} />
      <span className="relative">{progress > 0 ? 'كمّل ضاغط… والسلسلة هتتقطع' : 'اضغط مطوّل للتخطّي'}</span>
    </button>
  );
};
