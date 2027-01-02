import React, { useState } from 'react';
import type { TaskTime } from '@/domain/focus/taskTime';
import type { Task } from '@/domain/work/types';
import { Section } from '@/features/guests/components/Section';
import { TaskLines } from '@/features/guests/components/TaskLines';
import type { GuestWork } from '@/features/guests/useGuestWork';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

/** What today asks of them, late first; what they finished today; and, asked for, every task of theirs. */
export const TodayTasks: React.FC<{ work: GuestWork; time: TaskTime; onOpenTask: (task: Task) => void }> = ({ work, time, onOpenTask }) => {
  const [everything, setEverything] = useState(false);
  const shared = { projects: work.projects, time, onOpen: onOpenTask };
  const total = work.due.length + work.done.length;
  return (
    <Section title={tr('Today’s tasks')} figure={total ? tr('{n} of {of}', { n: work.done.length, of: total }) : undefined}>
      {/* Held open while the tasks are read: the empty line is said only once there is nothing. */}
      <div className="min-h-14">{work.ready && <TaskLines {...shared} tasks={work.due} empty={tr('Nothing on today.')} />}</div>
      {work.done.length > 0 && (
        <>
          <h3 className="text-[12px] font-bold text-ink-mute">{tr('Done today')}</h3>
          <TaskLines {...shared} tasks={work.done} empty="" />
        </>
      )}
      {everything && <TaskLines {...shared} tasks={work.all} empty={tr('Nothing here.')} />}
      {work.all.length > 0 && (
        <Button tone="ghost" size="sm" aria-expanded={everything} className="self-start" onClick={() => setEverything((open) => !open)}>
          {tr('Every task ({n})', { n: work.all.length })}
        </Button>
      )}
    </Section>
  );
};
