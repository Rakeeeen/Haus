import React from 'react';
import { drawnIconName } from '@/domain/work/pageIcons';
import { useIconSet } from '@/features/work/components/pageIconSet';

/** A page's mark at `size` px: its drawn icon (its room is kept while the set arrives), or an older page's emoji. */
export const PageIcon: React.FC<{ value: string; size?: number; className?: string }> = ({ value, size = 20, className = '' }) => {
  const name = drawnIconName(value);
  const set = useIconSet(name !== null);
  if (name === null) return <span aria-hidden className={`shrink-0 text-center leading-none ${className}`} style={{ fontSize: size }}>{value}</span>;
  return <IconDrawing path={set?.path(name)} size={size} className={className} />;
};

/** One icon of the set, drawn. */
export const IconDrawing: React.FC<{ path?: string; size?: number; className?: string }> = ({ path, size = 20, className = '' }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 256 256" fill="currentColor" className={`shrink-0 ${className}`}>
    {path && <path d={path} />}
  </svg>
);
