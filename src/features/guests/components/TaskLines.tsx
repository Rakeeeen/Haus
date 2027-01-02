import React from 'react';
import { durationLabel, type TaskTime } from '@/domain/focus/taskTime';
import { shortDate } from '@/domain/work/shortDate';
import { isOverdue, statusLabel, dayKey } from '@/domain/work/tasks';
import type { Project, Task } from '@/domain/work/types';
import { Lines } from '@/features/guests/components/Lines';
import { tr } from '@/lib/i18n';

/** Tasks as lines: the title, its project or how late it is, its status, and the time they have put into it. */
export const TaskLines: React.FC<{
  tasks: readonly Task[]; projects: readonly Project[]; time: TaskTime; empty: string; onOpen: (task: Task) => void;
}> = ({ tasks, projects, time, empty, onOpen }) => {
  const today = dayKey(new Date());
  return (
    <Lines empty={empty} lines={tasks.map((task) => ({
      key: task.id,
      title: task.title || tr('Untitled'),
      under: [projects.find((p) => task.projectIds.includes(p.id))?.name, isOverdue(task, today) ? shortDate(task.date) : ''].filter(Boolean).join(' · '),
      late: isOverdue(task, today),
      note: statusLabel(task.status),
      figure: time[task.id] ? durationLabel(time[task.id].minutes) : '—',
      onOpen: () => onOpen(task),
    }))} />
  );
};
