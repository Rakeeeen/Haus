import { TASKS_ICON } from '@/ui/sketchIcons.data';
import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import { CardFoot } from '@/features/home/components/CardFoot';
import React from 'react';
import { Chip } from '@/ui/Chip';
import { Avatar } from '@/ui/Avatar';
import { statusLabel } from '@/domain/work/tasks';
import { TASK_TONE } from '@/shared/work/taskTone';
import type { Person } from '@/domain/work/people';
import { projectLabel } from '@/domain/work/projects';
import type { Task } from '@/domain/work/types';
import { CheerVector, TasksVector } from '@/features/home/components/visuals';
import { BlockMark } from '@/shared/work/BlockMark';
import type { BlockPlace } from '@/domain/work/blocks';
import { tr } from '@/lib/i18n';

type RowProps = {
  task: Task;
  onContextMenu?: (e: React.MouseEvent, task: Task) => void;
  projectName: (id: string | null) => string | null;
  peopleOf: (task: Task) => Person[];
  onFinish: (task: Task) => void;
  /** Where the task falls in today's blocks (null: in none); left out when there are no blocks to show. */
  place?: BlockPlace | null;
};

/** One task: a tick to finish it, its title, its status, who it is for and its project. */
const TaskRow: React.FC<RowProps> = ({ task, projectName, peopleOf, onFinish, onContextMenu, place }) => {
  const project = projectLabel(task, projectName);
  const people = peopleOf(task);
  return (
    <div className="flex items-center gap-3 min-w-0 rounded-box bg-ink/5 px-3.5 py-2.5" onContextMenu={(e) => onContextMenu?.(e, task)}>
      <button
        type="button"
        aria-label={tr('Mark as done')}
        data-tip={tr('Done')}
        onClick={(e) => { e.stopPropagation(); onFinish(task); }}
        className="shrink-0 w-5 h-5 rounded-full border border-ink/30 hover:border-ink hover:bg-ink/10 transition-colors"
      />
      <span dir="auto" className="font-sans-main text-[16px] font-semibold truncate title-fit text-start min-w-0 flex-1">{task.title || tr('Untitled')}</span>
      <Chip tone={TASK_TONE[task.status]} className="shrink-0">{statusLabel(task.status)}</Chip>
      {people.length > 0 && (
        <span className={`flex shrink-0 -space-x-1.5 ${people.length < 2 ? 'max-sm:hidden' : ''}`} aria-label={people.map((p) => p.name).join(', ')}>
          {people.slice(0, 3).map((p) => <Avatar key={p.key} name={p.name} photoUrl={p.photoUrl} size={22} className="ring-2 ring-[var(--paper-dark)]" />)}
        </span>
      )}
      {project && <Chip tone="neutral" className="max-sm:!hidden shrink-0 max-w-[160px] !normal-case !tracking-normal"><span dir="auto" className="truncate">{project}</span></Chip>}
      {place !== undefined && <BlockMark place={place} open />}
    </div>
  );
};

/**
 * The big card's body for Tasks: what is still to do today, with a tick to finish each. When today is clear it shows the
 * oldest task still waiting from before (labelled, so it reads as an old one) — and when there is none of those either,
 * an apple and a line of encouragement. Clicking the card opens the work side.
 */
export const TasksCardBody: React.FC<{
  today: readonly Task[];
  /** The task that has waited longest, when today has nothing left. */
  oldTask: Task | null;
  /** The tasks have loaded — until then an empty list says nothing, rather than "all done". */
  ready: boolean;
  /** What to say when there is nothing at all left to do. */
  cheer: string;
  projectName: (id: string | null) => string | null;
  /** Who a task is for; only their photos are shown. */
  peopleOf: (task: Task) => Person[];
  onFinish: (task: Task) => void;
  onContextMenu?: (e: React.MouseEvent, task: Task) => void;
  /** Where each of today's tasks falls in today's blocks. */
  blockOf?: (task: Task) => BlockPlace | null;
}> = ({ today, oldTask, ready, cheer, projectName, peopleOf, onFinish, onContextMenu, blockOf }) => (
  <div className="flex-1 flex flex-col justify-between">
    <BigCardHeader title={tr('TASKS')} drawing={TASKS_ICON} icon={(size) => <TasksVector size={size} />} />

    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8 mt-6 max-sm:flex-1 max-sm:justify-center max-sm:mt-4">
      <div className="flex flex-col gap-3 min-w-0 flex-1">
        {today.length > 0 ? (
          <>
            {today.slice(0, 5).map((task) => <TaskRow key={task.id} task={task} place={blockOf ? blockOf(task) : undefined} projectName={projectName} peopleOf={peopleOf} onFinish={onFinish} onContextMenu={onContextMenu} />)}
            {today.length > 5 && <span className="font-mono-main text-[12px] text-ink-mute">+{today.length - 5} {tr('more today')}</span>}
          </>
        ) : oldTask ? (
          <>
            <span className="font-mono-main text-[12px] font-bold uppercase tracking-widest text-ink-mute">{tr('Old task — from before')}</span>
            <TaskRow task={oldTask} projectName={projectName} peopleOf={peopleOf} onFinish={onFinish} onContextMenu={onContextMenu} />
          </>
        ) : !ready ? null : (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="shrink-0 text-ink"><CheerVector size={52} /></div>
            <p key={cheer} className="font-sans-main text-[18px] sm:text-[20px] font-semibold leading-snug text-ink-soft min-w-0">{cheer}</p>
          </div>
        )}
      </div>
    </div>
    <CardFoot label={tr('All tasks')} />
  </div>
);
