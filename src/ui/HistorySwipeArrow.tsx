import React from 'react';
import { IconArrowLeft as ArrowLeft } from '@/ui/icons';
import { useHistorySwipeView } from '@/ui/historySwipeView';

/** The bubble's width, and how far from the screen's edge it rests when the swipe counts. */
const SIZE = 44;
const REST = 22;

/**
 * The arrow that comes in from the side while two fingers swipe back or forward, as Chrome's does: it follows the fingers,
 * turns solid once they have pulled far enough to go, and leaves when they lift. Drawn only while a swipe is under way.
 * It never takes the pointer.
 */
export const HistorySwipeArrow: React.FC = () => {
  const { way, amount, phase, went } = useHistorySwipeView();
  if (way === null) return null;
  const forward = way === 'forward';
  const pulling = phase === 'pulling';
  // Pulling: in from beyond the edge toward its resting place. Ended: it goes back out (a swipe that counted fades and
  // grows a little instead, as the page changes).
  const along = pulling ? amount : went ? 1 : 0;
  const x = (-SIZE - 8) + along * (SIZE + 8 + REST);
  const counts = amount >= 1;
  const scale = pulling ? 0.72 + 0.28 * amount : went ? 1.18 : 0.72;
  const opacity = pulling ? Math.min(1, amount * 2.2) : 0;
  return (
    <div
      aria-hidden
      className="fixed top-1/2 z-[99999] pointer-events-none"
      style={{ [forward ? 'right' : 'left']: 0, width: SIZE, height: SIZE }}
    >
      <div
        className={`w-full h-full rounded-full border flex items-center justify-center ${counts ? 'bg-ink border-ink text-paper-dark' : 'bg-paper-dark border-ink/14 text-ink'}`}
        style={{
          transform: `translate3d(${forward ? -x : x}px, -50%, 0) scale(${scale})`,
          opacity,
          transition: pulling ? 'background-color 120ms, color 120ms, border-color 120ms' : 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease-out, background-color 120ms, color 120ms',
          willChange: 'transform, opacity',
        }}
      >
        <ArrowLeft size={20} className={forward ? '-scale-x-100' : ''} />
      </div>
    </div>
  );
};
