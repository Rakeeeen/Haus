import React, { lazy, Suspense } from 'react';
import { FocusCarousel } from '@/ui/FocusCarousel';
import { HourglassFace } from '@/ui/HourglassFace';
import { PixelClock } from '@/ui/PixelClock';
import { digitsBoxWidth, PixelDigits } from '@/ui/PixelDigits';
import { CANDLE_BOX } from '@/ui/candleBox';
import { useMediaQuery } from '@/ui/useElementHeight';

// Fetched when a timer is first on screen, not with the page's first load.
const CandleFace = lazy(() => import('@/ui/CandleFace').then((m) => ({ default: m.CandleFace })));

/** What a running timer shows, worked out by whoever owns it. */
export interface TimerReading {
  /** Seconds on the clock: what's left, or the overtime so far. */
  seconds: number;
  /** Seconds into the whole stretch, for the dial's hand. */
  elapsed: number;
  /** The session's length in seconds: the dial goes round once over it (then counts seconds in overtime). */
  total: number;
  /** How much of the hourglass's sand is in each chamber, 0–1. */
  sand: { upper: number; lower: number };
  /** How much of the candle stands, and what it is doing. */
  candle: { wax: number; lit: boolean; gathering: boolean };
  mode: 'focus' | 'break';
  running: boolean;
  overtime: boolean;
}

/**
 * `page` is the Focus page's clock, side by side at every width; `full` the same once it has the page; `card` the one inside
 * Home's card, larger on a phone to balance the stacked digits. `standing`: the candle's width on a phone where the faces
 * stand over the digits (null where they stand beside them).
 */
const SIZES = {
  page: {
    // Close: the Arabic digits keep room for their widest (PixelDigits), so part of the space beside the dial is theirs already.
    face: 'w-full min-h-[120px] flex items-center justify-center gap-0',
    // Arabic digits keep room for their widest, so nothing may be drawn into it: the face would be touched whenever the
    // numbers are wide ones. The English squares fill their box to the edge, so there the gap is made.
    near: 'ltr:me-3 ltr:sm:me-5',
    digits: 'shrink-0 w-[184px] sm:w-[304px]',
    dial: { wide: '128px', phone: '76px' },
    glass: { wide: '136px', phone: '84px' },
    candle: 'w-[224px] sm:w-[370px]',
    standing: null,
  },
  /** The page given over to the clock. */
  full: {
    face: 'w-full flex items-center justify-center max-sm:flex-col gap-4 sm:gap-0',
    near: 'ltr:sm:me-6',
    digits: 'shrink-0 w-[220px] sm:w-[400px]',
    dial: { wide: '176px', phone: '136px' },
    glass: { wide: '188px', phone: '144px' },
    candle: 'w-[268px] sm:w-[486px]',
    standing: '108px',
  },
  card: {
    face: 'w-full flex items-center justify-center max-sm:flex-col gap-4 sm:gap-0',
    near: 'ltr:sm:me-6',
    digits: 'min-w-0 flex-1 max-w-[300px] max-sm:flex-none max-sm:w-full',
    dial: { wide: 'clamp(84px, 14vw, 128px)', phone: '148px' },
    glass: { wide: 'clamp(104px, 14vw, 140px)', phone: '156px' },
    candle: 'w-full max-w-[366px]',
    standing: '116px',
  },
};

/** Three faces of the same clock — the pixel dial, the hourglass and the candle — each beside the digits, swiped between. */
export const TimerFaces: React.FC<{ reading: TimerReading; color: string; size: keyof typeof SIZES }> = ({ reading, color, size }) => {
  const { seconds, elapsed, total, sand, candle, mode, running, overtime } = reading;
  const look = SIZES[size];
  const at = useMediaQuery('(max-width: 639px)') ? 'phone' : 'wide';
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const digits = <div className={look.digits}><PixelDigits mm={mm} ss={ss} color={color} maxWidth="100%" /></div>;
  const standing = at === 'phone' ? look.standing : null;
  const candleFace = (
    // Its place is held while its code comes, so nothing beside it moves.
    <Suspense fallback={<div style={{ aspectRatio: `${CANDLE_BOX.width} / ${CANDLE_BOX.height}` }} />}>
      <CandleFace wax={candle.wax} lit={candle.lit} inBreak={mode === 'break'} smoking={!candle.lit && !candle.gathering && elapsed > 0 && mode === 'focus'} color={color} />
    </Suspense>
  );

  return (
    <FocusCarousel
      persistKey="focus_face"
      dotColor={color}
      pages={[
        <div key="dial" className={look.face}>
          <div className={`shrink-0 ${look.near}`}>
            <PixelClock elapsedSeconds={elapsed} sessionSeconds={total} mode={mode} running={running} isOvertime={overtime} width={look.dial[at]} />
          </div>
          {digits}
        </div>,
        <div key="hourglass" className={`${look.face} text-ink`}>
          <div className={`shrink-0 ${look.near}`}>
            <HourglassFace {...sand} mode={mode} running={running} overtime={overtime} color={color} size={look.glass[at]} />
          </div>
          {digits}
        </div>,
        // Beside its numbers, the candle shares their row and their scale; on a phone it stands over them, like the others.
        <div key="candle" className={`${look.face} text-ink`}>
          {standing ? (
            <>
              <div className="shrink-0" style={{ width: standing }}>{candleFace}</div>
              {digits}
            </>
          ) : (
            <div className={`flex items-end ${look.candle}`}>
              <div style={{ flex: `${CANDLE_BOX.width} 1 0` }}>{candleFace}</div>
              <div style={{ flex: `${digitsBoxWidth(mm, ss)} 1 0` }}><PixelDigits mm={mm} ss={ss} color={color} maxWidth="100%" /></div>
            </div>
          )}
        </div>,
      ]}
    />
  );
};
