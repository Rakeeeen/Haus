import { BigCardTitle } from '@/features/home/components/BigCardTitle';
import React from 'react';
import { Button, IconButton } from '@/ui/Button';
import { IconPlay as Play } from '@/ui/icons';
import { hourglassSand } from '@/domain/focus/hourglass';
import { TimerFaces } from '@/ui/TimerFaces';
import { FocusVector } from '@/features/home/components/visuals';
import { byLang, tr } from '@/lib/i18n';
import { spokenFocus } from '@/domain/arabicCount';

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
  onResume: (e: React.MouseEvent) => void;
  focusMinutes: number;
  focusHours: string;
  nightLocked: boolean;
  fridayLocked: boolean;
  onStart: (e: React.MouseEvent) => void;
}> = ({
  running, overtime, paused, mode, overtimeSeconds, timeLeft, totalSecs, onResume,
  focusMinutes, focusHours, nightLocked, fridayLocked, onStart,
}) => {
  const accent = overtime ? 'var(--pomo-overtime)' : mode === 'break' ? 'var(--pomo-break)' : 'var(--pomo-focus)';

  if (running || overtime || paused) {
    return (
      <div className="flex-1 flex flex-col justify-between">
        {/* Top — status strip, mirrors idle header. Paused gets its own dimmed label —
            the resume control sits below, under the timer. */}
        <div className="flex justify-between items-start">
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
              elapsed: overtime ? totalSecs + overtimeSeconds : totalSecs - timeLeft,
              sand: hourglassSand(timeLeft, totalSecs, mode, overtime),
              mode, running, overtime,
            }}
          />
        </div>

        {paused && (
          <div className="flex justify-center">
            <IconButton tone="ink" size="lg" onClick={onResume} data-tip={tr('Resume')} aria-label={tr('Resume')}>
              <Play size={18} />
            </IconButton>
          </div>
        )}
      </div>
    );
  }

  // Arabic says the day's focus as it is spoken ("٦ ونص"), the number large and the words after it.
  const spoken = spokenFocus(focusMinutes);
  return (
    <div className="flex-1 flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div>
          <BigCardTitle>{tr('YOUR FOCUS')}</BigCardTitle>
        </div>
        <div className="text-ink">
          <FocusVector size={36} paused={false} />
        </div>
      </div>


      <div className="flex flex-wrap items-end justify-between gap-4 max-sm:my-auto max-sm:flex-col max-sm:items-center max-sm:gap-8">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-mono-main text-5xl sm:text-7xl lg:text-8xl font-black text-ink leading-none">
            {byLang(focusMinutes > 0 ? focusHours : '0', spoken.lead)}
          </span>
          {byLang('h', spoken.tail) && <span className="font-mono-main text-3xl font-bold text-ink-mute">{byLang('h', spoken.tail)}</span>}
          <span className="font-sans-main text-xs font-bold uppercase tracking-wider text-ink-mute ms-1">{tr('focused today')}</span>
        </div>

        <Button
          onClick={onStart}
          disabled={nightLocked || fridayLocked}
          data-tip={nightLocked ? tr('Reopens at Fajr') : fridayLocked ? tr('Include today from the Water page first') : undefined}
          className="shrink-0"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
            <polygon points="2,1 9,5 2,9" />
          </svg>
          {nightLocked ? tr('REOPENS AT FAJR') : tr('START FOCUS')}
        </Button>
      </div>
    </div>
  );
};
