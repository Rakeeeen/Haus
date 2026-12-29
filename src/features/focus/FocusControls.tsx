import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import type { FocusStageState } from '@/domain/focus/stage';
import { NightOpen } from '@/shared/focus/NightOpen';
import { IconButton } from '@/ui/Button';
import { ControlBreak, ControlFinish, ControlPause, ControlPlay, ControlRestart, ControlSkip } from '@/ui/controlIcons';
import { tr } from '@/lib/i18n';

type Press = React.ButtonHTMLAttributes<HTMLButtonElement>;

/** A round button that is its icon alone. The one thing to do now is the purple one. */
const Round: React.FC<Press & { label: string; main?: boolean }> = ({ label, main, children, ...press }) => (
  <IconButton {...press} size="lg" tone={main ? 'primary' : 'outline'} aria-label={label} data-tip={label}>{children}</IconButton>
);

/**
 * Start, or resume. Between Isha and Fajr the button looks closed but can be pressed: it asks, and a yes opens focus for the
 * night — then it is the ordinary Start. An uncounted Friday is closed.
 */
const Begin: React.FC<{ state: FocusStageState }> = ({ state }) => {
  const { start } = usePomodoro();
  return (
    <NightOpen>
      {(ask) => (
        <Round main label={state === 'paused' ? tr('Resume') : tr('Start')} onClick={state === 'night' ? ask : start} disabled={state === 'friday'} aria-disabled={state === 'night' ? true : undefined}>
          <ControlPlay size={24} />
        </Round>
      )}
    </NightOpen>
  );
};

/** Stop or go on, for a stretch that is under way. `going` where the card's state already says it is running. */
const Toggle: React.FC<{ going?: boolean }> = ({ going }) => {
  const timer = usePomodoro();
  const { start, pause } = timer;
  const running = going ?? timer.running;
  return <Round main label={running ? tr('Pause') : tr('Resume')} onClick={running ? pause : start}>{running ? <ControlPause size={24} /> : <ControlPlay size={24} />}</Round>;
};

/** What can be done, for each state of the timer: the same row on the card and once the clock has the page. */
export const FocusControls: React.FC<{ state: FocusStageState; guard: (press: () => void) => () => void }> = ({ state, guard }) => {
  const { reset, mode, startBreak, startNewSession, saveProgress, skipBreak } = usePomodoro();
  // Starting over and resetting can lose focus that was never recorded: `guard` asks first (useDiscardWarning).
  const again = (press: () => void, label: string) => <Round label={label} onClick={guard(press)}><ControlRestart size={22} /></Round>;
  const actions: Partial<Record<FocusStageState, React.ReactNode>> = {
    overtime: <><Round label={tr('Take a break')} onClick={startBreak}><ControlBreak size={22} /></Round><Toggle />{again(startNewSession, tr('Restart'))}</>,
    'break-over': <Round main label={tr('Start new session')} onClick={startNewSession}><ControlPlay size={24} /></Round>,
    break: <><Round label={tr('Skip Break')} onClick={skipBreak}><ControlSkip size={22} className="rtl:-scale-x-100" /></Round><Toggle />{again(reset, tr('Reset'))}</>,
    running: <>{mode === 'focus' && <Round label={tr('Done')} onClick={saveProgress}><ControlFinish size={22} /></Round>}<Toggle going />{again(reset, tr('Reset'))}</>,
  };
  return (
    <div className="spring-group flex items-center justify-center gap-1.5">
      {actions[state] ?? <><Begin state={state} />{state === 'paused' && again(reset, tr('Reset'))}</>}
    </div>
  );
};
