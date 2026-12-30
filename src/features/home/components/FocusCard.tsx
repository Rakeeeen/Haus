import { FOCUS_ICON } from '@/ui/sketchIcons.data';
import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import { CardFoot } from '@/features/home/components/CardFoot';
import React from 'react';
import { Button } from '@/ui/Button';
import { hourglassSand } from '@/domain/focus/hourglass';
import { candleAt } from '@/domain/focus/candle';
import { TimerFaces } from '@/ui/TimerFaces';
import { FocusVector } from '@/features/home/components/visuals';
import { byLang, tr } from '@/lib/i18n';
import { spokenFocus } from '@/domain/arabicCount';
import { NightOpen } from '@/shared/focus/NightOpen';

/** The big card's body for Focus: live session (ring + digits, swipeable) when one is running or
 *  paused, otherwise today's total and the Start Focus action. */
export const FocusCardBody: React.FC<{
  running: boolean;
  overtime: boolean;
  paused: boolean;
  mode: 'focus' | 'break';
  overtimeSeconds: number;
  timeLeft: number;
  totalSecs: number;
  focusMinutes: number;
  focusHours: string;
  nightLocked: boolean;
  fridayLocked: boolean;
  onStart: (e: React.MouseEvent) => void;
}> = ({
  running, overtime, paused, mode, overtimeSeconds, timeLeft, totalSecs,
  focusMinutes, focusHours, nightLocked, fridayLocked, onStart,
}) => {
  const accent = overtime ? 'var(--pomo-overtime)' : mode === 'break' ? 'var(--pomo-break)' : 'var(--pomo-focus)';

  if (running || overtime || paused) {
    const elapsed = overtime ? totalSecs + overtimeSeconds : totalSecs - timeLeft;
    return (
      <div className="flex-1 flex flex-col justify-between">
        {/* Top — status strip; a phone's card is named like the others above it. Pressing the card goes to Focus. */}
        <div className="sm:hidden">
          <BigCardHeader title={tr('YOUR FOCUS')} drawing={FOCUS_ICON} icon={(size) => <FocusVector size={size} paused={paused} />} />
        </div>
        <div className="flex justify-between items-start max-sm:justify-center max-sm:mt-4">
          <span className="font-mono-main text-[10px] font-bold tracking-[0.25em] uppercase"
            style={{ color: accent, opacity: paused ? 0.4 : 1 }}>
            ● {overtime ? tr('OVERTIME') : paused ? tr('PAUSED') : mode === 'break' ? tr('BREAK') : tr('FOCUS')}
          </span>
        </div>

        {/* Middle — the countdown beside the pixel clock, swipeable to the hourglass */}
        <div className="flex-1 flex items-center justify-center w-full">
          <TimerFaces
            size="card"
            color={accent}
            reading={{
              seconds: overtime ? overtimeSeconds : timeLeft,
              elapsed,
              total: totalSecs,
              sand: hourglassSand(timeLeft, totalSecs, mode, overtime),
              candle: candleAt({ elapsed, total: totalSecs, mode, running, overtime }),
              mode, running, overtime,
            }}
          />
        </div>
        <CardFoot label={tr('Open Focus')} />
      </div>
    );
  }

  // Arabic says the day's focus as it is spoken ("٦ ونص"), the number large and the words after it.
  const spoken = spokenFocus(focusMinutes);
  return (
    <div className="flex-1 flex flex-col justify-between">
      <BigCardHeader title={tr('YOUR FOCUS')} drawing={FOCUS_ICON} icon={(size) => <FocusVector size={size} paused={false} />} />

      <div className="flex flex-wrap items-center justify-between gap-4 max-sm:flex-1 max-sm:flex-col max-sm:flex-nowrap max-sm:items-stretch">
        <div className="flex flex-wrap items-baseline gap-2 max-sm:flex-1 max-sm:content-center max-sm:justify-center">
          <span className="font-mono-main text-5xl sm:text-7xl lg:text-8xl font-black text-ink leading-none numeral-box">
            {byLang(focusMinutes > 0 ? focusHours : '0', spoken.lead)}
          </span>
          {byLang('h', spoken.tail) && <span className="font-mono-main text-3xl font-bold text-ink-mute">{byLang('h', spoken.tail)}</span>}
        </div>

        <NightOpen>
          {(ask) => (
            <Button
              onClick={(e) => { if (nightLocked && !fridayLocked) { e.stopPropagation(); ask(); } else onStart(e); }}
              disabled={fridayLocked}
              aria-disabled={nightLocked && !fridayLocked ? true : undefined}
              data-tip={fridayLocked ? tr('Include today from the Water page first') : nightLocked ? tr('Reopens at Fajr') : undefined}
              className="shrink-0 max-sm:justify-center"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
                <polygon points="2,1 9,5 2,9" />
              </svg>
              {nightLocked ? tr('REOPENS AT FAJR') : tr('START FOCUS')}
            </Button>
          )}
        </NightOpen>
      </div>
    </div>
  );
};
