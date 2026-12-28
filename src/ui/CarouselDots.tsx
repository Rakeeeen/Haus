import React from 'react';
import { tr } from '@/lib/i18n';

/** A carousel's page dots: the one in view is long and solid, and pressing one goes to its page. */
export const CarouselDots: React.FC<{ count: number; index: number; color?: string; onPick: (index: number) => void }> = ({ count, index, color, onPick }) => (
  <div data-dots className="flex items-center gap-1.5">
    {Array.from({ length: count }, (_, i) => (
      <button
        key={i} // audit-disable-line index-key — a dot is its place in the row, and they are never reordered
        onClick={() => onPick(i)}
        aria-label={tr('View {n}', { n: i + 1 })}
        className="cursor-pointer p-1 -m-1"
      >
        <span
          className="block rounded-full transition-all duration-300 ease-out"
          style={{ width: i === index ? 14 : 5, height: 5, backgroundColor: color ?? 'var(--ink)', opacity: i === index ? 0.9 : 0.25 }}
        />
      </button>
    ))}
  </div>
);
