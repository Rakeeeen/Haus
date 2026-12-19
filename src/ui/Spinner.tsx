import React from 'react';

/** Something is on its way. `onFill` sits on a filled button, `ink` on the page. */
export const Spinner: React.FC<{ tone?: 'onFill' | 'ink' }> = ({ tone = 'onFill' }) => (
  <div className={`w-5 h-5 border-2 rounded-full animate-spin ${tone === 'ink' ? 'border-ink/20 border-t-ink' : 'border-white/30 border-t-white'}`} />
);
