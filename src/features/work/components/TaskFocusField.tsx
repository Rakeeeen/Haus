import React from 'react';
import { useFocusLock } from '@/data/useFocusLock';
import { useEveryonesTaskTime } from '@/data/useEveryonesTaskTime';
import { usePomodoroOptional } from '@/data/usePomodoro';
import { useWorkOptional } from '@/data/useWork';
import { sharesOn } from '@/domain/focus/everyone';
import { taskTimeLabel } from '@/domain/focus/taskTime';
import { TimeByPerson } from '@/features/work/components/TimeByPerson';
import { NightOpen } from '@/shared/focus/NightOpen';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Form';
import { tr } from '@/lib/i18n';

type Timer = NonNullable<ReturnType<typeof usePomodoroOptional>>;

const FocusOnTask: React.FC<{ taskId: string; timer: Timer; startable: boolean }> = ({ taskId, timer, startable }) => {
  const { total, people } = useEveryonesTaskTime();
  const shares = sharesOn(people, [taskId]);
  const others = shares.some((share) => share.key !== 'me');
  const { fridayLocked, nightLocked } = useFocusLock();
  const started = timer.running || timer.isOvertime || timer.mode === 'break' || timer.timeLeft < timer.focusDuration * 60;
  const closedForNight = nightLocked && !fridayLocked;
  const done = useWorkOptional()?.tasks.find((t) => t.id === taskId)?.status === 'done';

  return (
    <Field label={tr('Focus')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono-main text-[14px] text-ink-mute">{taskTimeLabel(total[taskId])}</span>
        {/* Only a start: with a session already going, the task's time is all there is to say here. */}
        {startable && !done && !started && (
          <NightOpen>
            {(ask) => (
              <Button
                tone="outline"
                size="sm"
                disabled={fridayLocked}
                aria-disabled={closedForNight ? true : undefined}
                data-tip={fridayLocked ? tr('Include today from the Water page first') : closedForNight ? tr('Reopens at Fajr') : undefined}
                onClick={() => (closedForNight ? ask() : timer.startOnTask(taskId))}
              >
                {tr('Start focus')}
              </Button>
            )}
          </NightOpen>
        )}
      </div>
      {others && <div className="mt-2"><TimeByPerson shares={shares} /></div>}
    </Field>
  );
};

/**
 * The focus spent on this task (to Hamed: by whom), and on a task that is yours (`startable`) a way to start a session on
 * it when none is going. Nothing where there is no timer.
 */
export const TaskFocusField: React.FC<{ taskId: string; startable: boolean }> = ({ taskId, startable }) => {
  const timer = usePomodoroOptional();
  return timer ? <FocusOnTask taskId={taskId} timer={timer} startable={startable} /> : null;
};
