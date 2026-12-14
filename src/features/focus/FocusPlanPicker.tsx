import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { useWorkOptional } from '@/data/useWork';
import { FOCUS_PACKAGES } from '@/domain/focus/packages';
import { focusTaskOptions } from '@/domain/focus/taskTime';
import { SelectMenu } from '@/ui/Form';
import { Segmented } from '@/ui/Segmented';

const PACKAGE_OPTIONS = FOCUS_PACKAGES.map((p) => ({ value: p.id, label: p.label }));

/** How the session runs (picked before it starts) and which task it is on (picked at any time). */
export const FocusPlanPicker: React.FC<{ started: boolean }> = ({ started }) => {
  const { packageId, choosePackage, taskId, setTask } = usePomodoro();
  const work = useWorkOptional();

  return (
    <div className="w-full max-w-[360px] mx-auto flex flex-col gap-3">
      {!started && <Segmented options={PACKAGE_OPTIONS} value={packageId} onChange={choosePackage} />}
      {work && (
        <div className="text-left">
          <SelectMenu
            ariaLabel="Task for this session"
            value={taskId ?? ''}
            onChange={(v) => setTask(v || undefined)}
            options={[{ value: '', label: 'No task' }, ...focusTaskOptions(work.tasks, work.me, taskId)]}
          />
        </div>
      )}
    </div>
  );
};
