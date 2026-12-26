import React from 'react';

/** How far along something is: one round line, filled in ink, purple once it is all there. */
export const ShareBar: React.FC<{ share: number }> = ({ share }) => (
  <div aria-hidden className="h-4 rounded-full bg-ink/10 overflow-hidden">
    <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(1, share) * 100}%`, background: share >= 1 ? 'var(--sepia-mark)' : 'var(--ink)' }} />
  </div>
);
