import { swipeSign } from '@/lib/lang';
import React from 'react';
import { TrashGlyph } from '@/ui/TrashGlyph';
import { useSwipeRow } from '@/ui/useSwipeRow';
import { tr } from '@/lib/i18n';

/**
 * Swipe a row to the left to delete it. A red "Delete" is uncovered behind the row as it follows the hand; let go past the
 * halfway mark (or flick it) and the row slides out and `onDelete` runs; let go before that and it eases back.
 *
 * Two ways in, both on the row itself:
 *  - the trackpad: a two-finger swipe sideways. It moves the row 1:1 with the fingers and is decided where they stop — the
 *    momentum the Mac adds after the fingers lift is not counted, so the row lets go where the hand did. It works anywhere,
 *    so a board card can use it too.
 *  - pressing and dragging sideways with the mouse or a finger (`drag`). Off for the board's cards, where a sideways drag
 *    already means "move this to another column".
 * Over such a row a sideways swipe is the row's alone: the browser's "back" and "forward" swipes are held off, either way.
 * Controls inside the row (the tick, a status picker) and text fields are left alone, and a swipe never counts as a click.
 * Grabbing a row that is still easing back picks it up where it is.
 *
 * It moves the row with a transform written straight to its style each frame — no React render per frame — and clips only
 * while it is moving, so popovers and tooltips on the row still show at rest.
 */
export const SwipeRow: React.FC<{
  onDelete: () => void;
  enabled?: boolean;
  /** Also swipe by pressing and dragging (mouse, touch). */
  drag?: boolean;
  /** The row's corner radius class, so the red layer behind it matches. */
  radius?: string;
  /** Close the gap the row leaves by shrinking its height (a row in a list). Off for something that goes away whole, like a dialog. */
  collapse?: boolean;
  children: React.ReactNode;
}> = ({ onDelete, enabled = true, drag = true, radius = 'rounded-box', collapse = true, children }) => {
  const { root, slide, reveal, mark, word } = useSwipeRow(onDelete, { enabled, drag, collapse });

  return (
    <div ref={root} className="relative" style={{ touchAction: enabled && drag ? 'pan-y' : undefined }}>
      {/* Its own direction: the red opens on the side the row leaves, which under a finger is the same in both languages. */}
      {enabled && (
        <div ref={reveal} aria-hidden dir={swipeSign() === 1 ? 'ltr' : 'rtl'} className={`absolute inset-0 ${radius} bg-rust text-white items-center justify-end pe-5`} style={{ display: 'none', opacity: 0 }}>
          <span ref={mark} className="flex items-center gap-2 font-mono-main text-[12px] font-bold uppercase tracking-widest" style={{ transformOrigin: swipeSign() === -1 ? 'left center' : 'right center', transition: 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1)' }}>
            <span ref={word} style={{ transition: 'opacity 120ms ease-out' }}>{tr('Delete')}</span> <TrashGlyph size={20} />
          </span>
        </div>
      )}
      <div ref={slide} className={`relative ${radius} bg-paper-dark`}>{children}</div>
    </div>
  );
};
