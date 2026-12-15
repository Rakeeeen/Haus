import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { useWorkOptional } from '@/data/useWork';
import { focusTaskOptions } from '@/domain/focus/taskTime';
import { SelectMenu } from '@/ui/Form';
import { useNow } from '@/ui/useNow';
import { tr } from '@/lib/i18n';

/** Which of today's tasks the session is on — the timer card's first band, changeable at any time. Nothing where there is no work side. */
export const FocusTaskPicker: React.FC = () => {
  const { taskId, setTask } = usePomodoro();
  const work = useWorkOptional();
  const now = useNow(); // the list turns over at midnight on a page left open
  if (!work) return null;
  return (
    <div className="flex items-center gap-4 text-start">
      <span className="shrink-0 font-mono-main text-[12px] text-ink-mute">{tr('Task')}</span>
      <div className="flex-1 min-w-0"><SelectMenu
        ariaLabel={tr('Task for this session')}
        value={taskId ?? ''}
        onChange={(v) => setTask(v || undefined)}
        options={[{ value: '', label: tr('No task') }, ...focusTaskOptions(work.tasks, work.me, taskId, now)]}
      /></div>
    </div>
  );
};
