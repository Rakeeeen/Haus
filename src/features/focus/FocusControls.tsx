import React from 'react';
import { useFocusLock } from '@/data/useFocusLock';
import { usePomodoro } from '@/data/usePomodoro';
import { FOCUS_PACKAGES } from '@/domain/focus/packages';
import { NightStart } from '@/shared/focus/NightStart';
import { Button } from '@/ui/Button';
import { FilterSelect } from '@/ui/FilterSelect';
import { tr } from '@/lib/i18n';

const PACKAGE_OPTIONS = FOCUS_PACKAGES.map((p) => ({ value: p.id, label: p.label }));

/** Every control in the row is the same button: one height, an equal share of the width. The first is the purple one. */
const ROW = 'spring-group w-full grid grid-flow-col auto-cols-fr gap-2';
const SAME = '!min-h-[52px] w-full max-sm:[--pad:0.5rem]';

const Action: React.FC<React.ComponentProps<typeof Button>> = ({ tone = 'outline', ...props }) => (
  <Button {...props} tone={tone} className={SAME} />
);

/**
 * Start, pause or resume. A new session can't start on an uncounted Friday. Between Isha and Fajr the button looks closed but can
 * be pressed: it asks, and a yes starts a session that counts toward the day that closed.
 */
const PlayAction: React.FC<{ started: boolean }> = ({ started }) => {
  const { running, start, pause } = usePomodoro();
  const { fridayLocked, nightLocked } = useFocusLock();
  const closed = !running && nightLocked;
  return (
    <NightStart>
      {(ask) => (
        <Action
          tone="primary"
          onClick={running ? pause : closed ? () => ask(start) : start}
          disabled={!running && fridayLocked}
          aria-disabled={closed && !fridayLocked ? true : undefined}
        >
          {running ? tr('Pause') : started ? tr('Resume') : tr('Start')}
        </Action>
      )}
    </NightStart>
  );
};

/** Once the session has run out: take the break, carry on or stop, or start over. */
const OvertimeRow: React.FC = () => {
  const { running, start, pause, startBreak, startNewSession } = usePomodoro();
  return (
    <div className={ROW}>
      <Action tone="primary" onClick={startBreak}>{tr('Take a break')}</Action>
      <Action onClick={running ? pause : start}>{running ? tr('Stop') : tr('Resume')}</Action>
      <Action onClick={startNewSession}>{tr('Restart')}</Action>
    </div>
  );
};

/** The row under the clock: the one thing to do now, then what else can be done with it. */
export const FocusControls: React.FC = () => {
  const { timeLeft, running, mode, isOvertime, focusDuration, breakDuration, packageId, choosePackage, saveProgress, skipBreak, reset, startNewSession } = usePomodoro();

  if (isOvertime) return <OvertimeRow />;
  if (mode === 'break' && timeLeft === 0) {
    return <div className={ROW}><Action tone="primary" onClick={startNewSession}>{tr('Start new session')}</Action></div>;
  }

  const started = running || timeLeft < (mode === 'focus' ? focusDuration : breakDuration) * 60;
  return (
    <div className={ROW}>
      <PlayAction started={started} />
      {mode === 'focus' && running && <Action onClick={saveProgress}>{tr('Done')}</Action>}
      {mode === 'break' && <Action onClick={skipBreak}>{tr('Skip Break')}</Action>}
      {started
        ? <Action onClick={reset}>{tr('Reset')}</Action>
        : mode === 'focus' && <FilterSelect label={tr('Length')} options={PACKAGE_OPTIONS} value={packageId} onChange={choosePackage} triggerClassName={SAME} />}
    </div>
  );
};
