import { useEffect } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePomodoro } from '@/data/usePomodoro';
import { useWork } from '@/data/useWork';
import type { TaskStatus } from '@/domain/work/types';

/** How long before asking again, while the session of a finished task could not be saved yet. */
const RETRY_MS = 5_000;

/**
 * Keeps the task and the timer in step, from anywhere (this screen, another device, the bot): a focus session running on a
 * waiting task moves it to Doing, and a session that ends with the task unfinished moves it back; finishing the task ends
 * its session.
 */
export const FocusTaskWatcher: React.FC = () => {
  const { taskId, running, mode, isOvertime, timeLeft, focusDuration, hydrated, endForTask } = usePomodoro();
  const { tasks, ready, startTask, stopTask } = useWork();
  // What the timer moved, and from where: kept with the account, so a session ended on another device puts it back too.
  const [moved, setMoved, movedReady] = useFirebaseSync<{ id: string; from: TaskStatus } | null>('focus_task_moved', null);

  // Once per start (or change of task): moved back by hand while the timer runs, it stays where it was put.
  const working = ready && running && mode === 'focus' ? taskId : undefined;
  useEffect(() => {
    if (!working) return;
    void startTask(working).then((from) => { if (from) setMoved({ id: working, from }); });
  }, [working, startTask, setMoved]);

  // A pause is still the session; its end (into the break, a reset) or another task on the timer is not.
  const underWay = mode === 'focus' && (running || isOvertime || timeLeft < focusDuration * 60) ? taskId : undefined;
  const left = ready && hydrated && movedReady && moved && moved.id !== underWay ? moved : null;
  useEffect(() => {
    if (!left) return;
    void stopTask(left.id, left.from);
    setMoved(null);
  }, [left, stopTask, setMoved]);

  const done = ready && !!taskId && tasks.find((t) => t.id === taskId)?.status === 'done';
  useEffect(() => {
    if (!done) return;
    endForTask();
    const again = window.setInterval(endForTask, RETRY_MS);
    return () => window.clearInterval(again);
  }, [done, endForTask]);
  return null;
};
