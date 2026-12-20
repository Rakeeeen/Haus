import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import type { PageComment } from '@/domain/work/pageShare';
import { CommentComposer } from '@/features/work/components/comments/CommentComposer';
import { CommentItem } from '@/features/work/components/comments/CommentItem';
import { useDismiss } from '@/ui/useDismiss';
import { LIST_PANEL } from '@/ui/menuStyle';
import { tr } from '@/lib/i18n';

const WIDTH = 360;
const ROOM = 300;

/** Under the words (over them near the window's foot), inside the window, and moving with the page as it scrolls. */
function placeBy(at: DOMRect): React.CSSProperties {
  const width = Math.min(WIDTH, window.innerWidth - 16);
  const left = Math.max(8, Math.min(at.left + at.width / 2 - width / 2, window.innerWidth - width - 8)) + window.scrollX;
  return at.bottom + ROOM < window.innerHeight
    ? { left, width, top: at.bottom + window.scrollY + 8 }
    : { left, width, top: at.top + window.scrollY - 8, transform: 'translateY(-100%)' };
}

/** The comments on one stretch of words, opened from its bubble: the words, what was said, and the box to answer in. */
export const CommentPopover: React.FC<{
  at: DOMRect;
  quote: string;
  comments: readonly PageComment[];
  canWrite: boolean;
  pictureOf: (comment: PageComment) => string | null;
  canRemove: (comment: PageComment) => boolean;
  onAdd: (text: string) => Promise<void>;
  onRemove: (id: string) => void;
  onClose: () => void;
}> = ({ at, quote, comments, canWrite, pictureOf, canRemove, onAdd, onRemove, onClose }) => {
  const box = useRef<HTMLDivElement>(null);
  useDismiss(true, onClose, [box]);

  return createPortal(
    <div ref={box} role="dialog" aria-label={tr('Comments')} style={placeBy(at)} className={`absolute z-[10001] flex flex-col gap-5 p-5 max-h-[60vh] overflow-y-auto ${LIST_PANEL}`}>
      {/* The words it is on, with room of their own, and a line under them before what was said. */}
      <div className="shrink-0 pb-4 border-b border-ink/10">
        <div className="border-s-2 border-sepia ps-4 py-1">
          <p dir="auto" className="font-sans-main text-[14px] leading-6 text-ink-mute line-clamp-2">{quote}</p>
        </div>
      </div>
      {comments.map((c) => <CommentItem key={c.id} comment={c} picture={pictureOf(c)} onRemove={canRemove(c) ? () => onRemove(c.id) : undefined} />)}
      {canWrite && <CommentComposer autoFocus={comments.length === 0} onSend={onAdd} />}
    </div>,
    document.body,
  );
};
