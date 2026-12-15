import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { useWorkOptional } from '@/data/useWork';
import { focusTaskOptions } from '@/domain/focus/taskTime';
import { SelectMenu } from '@/ui/Form';
import { useNow } from '@/ui/useNow';
import { tr } from '@/lib/i18n';

/** Which of today's tasks the session is on — the page's heading, changeable at any time. Nothing where there is no work side. */
export const FocusTaskPicker: React.FC = () => {
  const { taskId, setTask } = usePomodoro();
  const work = useWorkOptional();
  const now = useNow(); // the list turns over at midnight on a page left open
  if (!work) return null;
  return (
    <div className="w-full max-w-[420px] text-start">
      <SelectMenu
        ariaLabel={tr('Task for this session')}
        value={taskId ?? ''}
        onChange={(v) => setTask(v || undefined)}
        options={[{ value: '', label: tr('No task') }, ...focusTaskOptions(work.tasks, work.me, taskId, now)]}
      />
    </div>
  );
};
