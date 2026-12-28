import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { useWorkOptional } from '@/data/useWork';
import { focusTaskOptions } from '@/domain/focus/taskTime';
import { OWNER_KEY } from '@/domain/work/sharing';
import { useHubTasks } from '@/shared/work/useHubTasks';
import { SelectMenu } from '@/ui/SelectMenu';
import { tr } from '@/lib/i18n';

/** Which task the session is on, changeable at any time. Nothing where there is no work side. */
export const FocusTaskPicker: React.FC = () => {
  const { taskId, setTask } = usePomodoro();
  const work = useWorkOptional();
  // The Tasks page's own list, filters and order.
  const { list } = useHubTasks(work?.tasks ?? [], work?.me ?? OWNER_KEY, work?.role === 'owner');
  if (!work) return null;
  return (
    <div className="flex-1 min-w-48 text-start">
      <div className="min-w-0"><SelectMenu
        ariaLabel={tr('Task for this session')}
        value={taskId ?? ''}
        onChange={(v) => setTask(v || undefined)}
        options={[{ value: '', label: tr('No task') }, ...focusTaskOptions(list, work.tasks, taskId)]}
      /></div>
    </div>
  );
};
