import React from 'react';
import { useFocusLock } from '@/data/useFocusLock';
import { useTaskFocusTime } from '@/data/useFocusRecord';
import { usePomodoroOptional } from '@/data/usePomodoro';
import { useWorkOptional } from '@/data/useWork';
import { taskTimeLabel } from '@/domain/focus/taskTime';
import { NightStart } from '@/shared/focus/NightStart';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Form';
import { tr } from '@/lib/i18n';

type Timer = NonNullable<ReturnType<typeof usePomodoroOptional>>;

const FocusOnTask: React.FC<{ taskId: string; timer: Timer }> = ({ taskId, timer }) => {
  const spent = useTaskFocusTime()[taskId];
  const { fridayLocked, nightLocked } = useFocusLock();
  const started = timer.running || timer.isOvertime || timer.mode === 'break' || timer.timeLeft < timer.focusDuration * 60;
  const linked = started && timer.taskId === taskId;
  const closedForNight = !started && nightLocked && !fridayLocked;
  const done = useWorkOptional()?.tasks.find((t) => t.id === taskId)?.status === 'done';

  return (
    <Field label={tr('Focus')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono-main text-[14px] text-ink-mute">{taskTimeLabel(spent)}</span>
        {!done && (
          <NightStart>
            {(ask) => (
              <Button
                tone="outline"
                size="sm"
                disabled={linked || (!started && fridayLocked)}
                aria-disabled={closedForNight ? true : undefined}
                data-tip={!started && fridayLocked ? tr('Include today from the Water page first') : closedForNight ? tr('Reopens at Fajr') : undefined}
                onClick={() => (closedForNight ? ask(() => timer.startOnTask(taskId)) : timer.startOnTask(taskId))}
              >
                {linked ? tr('On the timer') : !started ? tr('Start focus') : timer.mode === 'break' ? tr('Use for the next session') : tr('Move the timer here')}
              </Button>
            )}
          </NightStart>
        )}
      </div>
    </Field>
  );
};

/** The focus spent on this task, and a way to start a session on it. Nothing where there is no timer. */
export const TaskFocusField: React.FC<{ taskId: string }> = ({ taskId }) => {
  const timer = usePomodoroOptional();
  return timer ? <FocusOnTask taskId={taskId} timer={timer} /> : null;
};
