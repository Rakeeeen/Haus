import React from 'react';
import { AutoHeight } from '@/ui/AutoHeight';
import { projectLabel } from '@/domain/work/projects';
import { dayKey, isOpen, isOverdue, sortTasks } from '@/domain/work/tasks';
import { durationLabel, type TaskTime } from '@/domain/focus/taskTime';
import type { Task, TaskStatus } from '@/domain/work/types';
import { Avatar } from '@/ui/Avatar';
import type { PersonOf } from '@/features/work/components/TaskBoard';
import { StatusPicker } from '@/features/work/components/StatusPicker';
import { DoneTick } from '@/ui/DoneTick';
import { PriorityChip, shortDate } from '@/features/work/components/chips';
import { BlockMark } from '@/shared/work/BlockMark';
import type { DayBlocks } from '@/shared/work/useDayBlocks';
import { tr } from '@/lib/i18n';
import { EmptyLine } from '@/ui/EmptyLine';
import { TaskTitle } from '@/shared/work/TaskTitle';

/** The tasks as rows: the tick, the title, and what each is about. Opens a task on click. */
/** A wide screen's columns, said once for the head and each row. */
const COLUMNS = 'md:grid-cols-[28px_minmax(0,1.6fr)_minmax(0,1fr)_150px_96px_80px_96px]';

export const TaskTable: React.FC<{
  tasks: readonly Task[];
  /** One day's blocks: the rows go in their order and say which each is in. */
  blocks?: DayBlocks;
  projectName: (id: string | null) => string | null;
  canEdit?: (task: Task) => boolean;
  onOpen: (task: Task) => void;
  personOf?: PersonOf;
  onSetStatus?: (task: Task, status: TaskStatus) => void;
  onToggleDone: (task: Task) => void;
  /** A right click on a row (the screen's task menu). */
  onContextMenu?: (e: React.MouseEvent, task: Task) => void;
  /** The focus spent on each task. */
  time: TaskTime;
}> = ({ tasks, time, blocks, projectName, personOf, canEdit = () => true, onOpen, onToggleDone, onSetStatus, onContextMenu }) => {
  const today = dayKey(new Date());
  const sorted = sortTasks(tasks);
  const rows = blocks?.order(sorted) ?? sorted;
  if (rows.length === 0) return <EmptyLine>{tr('Nothing here.')}</EmptyLine>;
  return (
    <AutoHeight>
    <div className="card !p-0 overflow-hidden">
      <div className={`hidden md:grid ${COLUMNS} gap-4 px-5 py-3 border-b border-ink/10 font-mono-main text-[12px] uppercase tracking-[0.2em] text-ink-mute`}>
        <span /> <span>{tr('Task')}</span> <span>{tr('Project')}</span> <span>{tr('Status')}</span> <span>{tr('Date')}</span> <span>{tr('Priority')}</span> <span>{tr('Focus')}</span>
      </div>
      {rows.map((task) => {
        const place = blocks?.placeOf(task);
        const spent = time[task.id] ? durationLabel(time[task.id].minutes) : null;
        return (
        <div
          key={task.id}
          onClick={() => onOpen(task)}
          onContextMenu={(e) => onContextMenu?.(e, task)}
          // audit-disable-line class-soup — a one-off: used here only
          className={`grid grid-cols-[28px_minmax(0,1fr)] ${COLUMNS} items-center gap-x-4 gap-y-1 px-5 py-3 border-b border-ink/6 cursor-pointer bg-paper-dark hover:bg-ink/4 transition-colors`}
        >
          {canEdit(task) ? <DoneTick done={task.status === 'done'} onToggle={() => onToggleDone(task)} /> : <span />}
          <span className="flex items-center justify-between gap-2 min-w-0">
            <span dir="auto" className={`font-sans-main text-[16px] font-semibold leading-relaxed truncate title-fit text-start min-w-0 ${task.status === 'done' || task.status === 'dropped' ? 'line-through text-ink-faint' : ''}`}><TaskTitle task={task} /></span>
            {blocks && <BlockMark place={place ?? null} open={isOpen(task)} />}
          </span>
          <span dir="auto" className="col-start-2 md:col-start-auto font-mono-main text-[12px] leading-relaxed text-ink-mute truncate text-start">{projectLabel(task, projectName) ?? '—'}</span>
          {/* On a phone the columns have no room, so what they say sits under the title. */}
          <span className="col-start-2 flex md:hidden flex-wrap items-center gap-2">
            <StatusPicker status={task.status} editable={!!onSetStatus && canEdit(task)} onPick={(next) => onSetStatus?.(task, next)} />
            {task.date && <span className={`font-mono-main text-[12px] uppercase tracking-wider ${isOverdue(task, today) ? 'text-rust' : 'text-ink-mute'}`}>{shortDate(task.date)}</span>}
            <PriorityChip priority={task.priority} />
            {spent && <span className="font-mono-main text-[12px] text-ink-mute tabular-nums">{spent}</span>}
          </span>
          <span className="hidden md:flex items-center gap-2">
            <StatusPicker status={task.status} editable={!!onSetStatus && canEdit(task)} onPick={(next) => onSetStatus?.(task, next)} />
            {(personOf?.(task) ?? []).slice(0, 2).map((p) => <Avatar key={p.key} name={p.name} photoUrl={p.photoUrl} size={20} />)}
          </span>
          <span className={`hidden md:block font-mono-main text-[12px] uppercase tracking-wider ${isOverdue(task, today) ? 'text-rust' : 'text-ink-mute'}`}>{shortDate(task.date) || '—'}</span>
          <span className="hidden md:block"><PriorityChip priority={task.priority} /></span>
          <span className="hidden md:block font-mono-main text-[12px] text-ink-mute tabular-nums">{spent ?? '—'}</span>
        </div>
        );
      })}
    </div>
    </AutoHeight>
  );
};
