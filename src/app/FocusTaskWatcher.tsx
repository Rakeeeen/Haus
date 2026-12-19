import { useEffect } from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { useWork } from '@/data/useWork';

/** How long before asking again, while the session of a finished task could not be saved yet. */
const RETRY_MS = 5_000;

/** Finishing the task the timer is on, from anywhere (this screen, another device, the bot), ends its session. */
export const FocusTaskWatcher: React.FC = () => {
  const { taskId, endForTask } = usePomodoro();
  const { tasks, ready } = useWork();
  const done = ready && !!taskId && tasks.find((t) => t.id === taskId)?.status === 'done';
  useEffect(() => {
    if (!done) return;
    endForTask();
    const again = window.setInterval(endForTask, RETRY_MS);
    return () => window.clearInterval(again);
  }, [done, endForTask]);
  return null;
};
