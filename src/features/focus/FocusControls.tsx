import React from 'react';
import { Button, IconButton } from '@/ui/Button';
import { IconPause as Pause, IconPlay as Play, IconRotateCcw as RotateCcw } from '@/ui/icons';
import { FilterSelect } from '@/ui/FilterSelect';
import { useFocusLock } from '@/data/useFocusLock';
import { usePomodoro } from '@/data/usePomodoro';
import { FOCUS_PACKAGES, packageOf } from '@/domain/focus/packages';
import { sessionCaption } from '@/domain/focus/sessionCaption';
import { tr } from '@/lib/i18n';

const PACKAGE_OPTIONS = FOCUS_PACKAGES.map((p) => ({ value: p.id, label: p.label }));

/** Start or pause, drawn large in the middle. New sessions can't start between Isha and Fajr, nor on an uncounted Friday. */
const PlayButton: React.FC = () => {
  const { running, start, pause } = usePomodoro();
  const { fridayLocked, nightLocked } = useFocusLock();
  const label = running ? tr('Pause') : tr('Start');
  const locked = !running && (fridayLocked || nightLocked);
  return (
    <IconButton tone="ink" size="xl" onClick={running ? pause : start} disabled={locked} aria-label={label}
      data-tip={running ? label : fridayLocked ? tr('Include today from the Water page first') : nightLocked ? tr('Reopens at Fajr') : label}>
      {running ? <Pause size={24} /> : <Play size={24} />}
    </IconButton>
  );
};

/** Beside the play button: the length before a session, "Done" during one, and otherwise what this stretch is. */
const EndSlot: React.FC = () => {
  const { timeLeft, running, mode, focusDuration, breakDuration, packageId, choosePackage, saveProgress, skipBreak } = usePomodoro();
  if (mode === 'break') return <Button tone="ghost" size="sm" onClick={skipBreak}>{tr('Skip Break')}</Button>;
  if (running) return <Button tone="outline" size="sm" onClick={saveProgress}>{tr('Done')}</Button>;
  if (timeLeft >= focusDuration * 60) return <FilterSelect label={tr('Length')} options={PACKAGE_OPTIONS} value={packageId} onChange={choosePackage} />;
  return <span className="text-[12px] font-bold text-ink-mute text-start">{sessionCaption(mode, { focus: focusDuration, rest: breakDuration, packageBreak: packageOf(packageId).breakMinutes })}</span>;
};

/** What can be pressed once a stretch has run out: take a break or start over, after overtime or a break. */
const EndControls: React.FC = () => {
  const { isOvertime, running, start, pause, startBreak, startNewSession } = usePomodoro();
  const label = running ? tr('Stop') : tr('Resume');
  return (
    <div className="spring-group flex justify-center items-center gap-3">
      {isOvertime && (
        <IconButton size="lg" onClick={running ? pause : start} data-tip={label} aria-label={label}>{running ? <Pause size={18} /> : <Play size={18} />}</IconButton>
      )}
      <Button onClick={isOvertime ? startBreak : startNewSession} className="min-w-[180px] !min-h-16">
        <RotateCcw size={14} /><span>{isOvertime ? tr('Take a break') : tr('Start new session')}</span>
      </Button>
      {isOvertime && (
        <IconButton size="lg" onClick={startNewSession} data-tip={tr('Restart from the beginning')} aria-label={tr('Restart from the beginning')}><RotateCcw size={18} /></IconButton>
      )}
    </div>
  );
};

/** The one row that runs the timer: reset, play, and what goes with them. The play button stays dead centre. */
export const FocusControls: React.FC = () => {
  const { timeLeft, isOvertime, mode, reset } = usePomodoro();
  if (isOvertime || (mode === 'break' && timeLeft === 0)) return <EndControls />;
  return (
    <div className="w-full max-w-[480px] grid grid-cols-[1fr_auto_1fr] items-center gap-4">
      <div className="justify-self-end">
        <IconButton size="lg" onClick={reset} data-tip={tr('Reset')} aria-label={tr('Reset')}><RotateCcw size={18} /></IconButton>
      </div>
      <PlayButton />
      <div className="justify-self-start"><EndSlot /></div>
    </div>
  );
};
