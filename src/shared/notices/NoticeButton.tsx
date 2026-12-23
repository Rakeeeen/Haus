import React, { useLayoutEffect, useRef, useState } from 'react';
import { IconButton } from '@/ui/Button';
import { IconBell, IconBellFilled } from '@/ui/icons';
import type { ToldNotice } from '@/lib/noticeStore';
import { tr } from '@/lib/i18n';

const CLOSED = 52;
const WIDEST = 380;
/**
 * Open, it is a card with soft corners, not a pill. Closed, its radius is said as half its height rather than left as
 * `rounded-full` (9999px): a transition from 9999 stays round almost to the end and then snaps.
 */
const OPEN_RADIUS = 16;
/** Room left for the window's edges and the buttons beside the bell. */
const AROUND = 170;

/**
 * The bell itself, which opens where it stands to say what has just arrived (pushing what is beside it, on the same spring
 * as every button) and closes again. Full while something is unread.
 */
export const NoticeButton: React.FC<{
  shown: ToldNotice | null;
  unread: boolean;
  onPress: () => void;
  onHold: () => void;
  onRelease: () => void;
  expanded?: boolean;
}> = ({ shown, unread, onPress, onHold, onRelease, expanded }) => {
  const words = useRef<HTMLSpanElement>(null);
  // The words stay in place while it closes, so they don't vanish before the shape does.
  const [last, setLast] = useState(shown);
  const [width, setWidth] = useState<number | null>(null);
  if (shown && shown !== last) setLast(shown);
  useLayoutEffect(() => {
    if (!shown || !words.current) { setWidth(null); return; }
    setWidth(Math.max(CLOSED, Math.min(CLOSED + words.current.scrollWidth + 24, WIDEST, window.innerWidth - AROUND)));
  }, [shown]);
  const Bell = unread ? IconBellFilled : IconBell;

  return (
    <IconButton
      aria-label={shown ? `${shown.title} — ${shown.body}` : tr('Notifications')} data-tip={shown ? undefined : tr('Notifications')} aria-expanded={expanded}
      onClick={onPress} onPointerEnter={onHold} onPointerLeave={onRelease} onFocus={onHold} onBlur={onRelease}
      className="notice-bell normal-case tracking-normal" style={{ width: width ?? undefined, borderRadius: width ? OPEN_RADIUS : CLOSED / 2 }}
    >
      <span className="flex w-full h-full items-center overflow-hidden rounded-[inherit]">
        <span className="shrink-0 grid place-items-center w-[50px] h-full text-ink"><Bell size={20} /></span>
        <span aria-hidden className={`min-w-0 flex-1 pe-4 text-start transition-opacity duration-200 ${width ? 'opacity-100 delay-150' : 'opacity-0'}`}>
          <span ref={words} className="flex flex-col w-max font-sans-main leading-tight">
            <span dir="auto" className="truncate text-[14px] font-bold text-ink">{last?.title}</span>
            <span dir="auto" className="truncate text-[12px] text-ink-mute">{last?.body}</span>
          </span>
        </span>
      </span>
    </IconButton>
  );
};
