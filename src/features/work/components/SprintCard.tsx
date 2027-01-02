import React from 'react';
import { useWork } from '@/data/useWork';
import { useEveryonesTaskTime } from '@/data/useEveryonesTaskTime';
import { durationLabel } from '@/domain/focus/taskTime';
import {
  averageLabel, backlogOf, canStart, daysLeftLabel, progressLabel, recentAverage, sprintMinutes, sprintProgress, sprintTitle,
  SPRINT_STATUS_LABEL, tasksOfSprint,
} from '@/domain/work/sprints';
import type { Sprint, Task } from '@/domain/work/types';
import { Button, IconButton } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { SelectMulti } from '@/ui/SelectMenu';
import { IconPencil as Pencil, IconPlus as Plus } from '@/ui/icons';
import { ProgressBar } from '@/ui/ProgressBar';
import { SprintDeleteButton } from '@/features/work/components/SprintDeleteButton';
import { TaskTable } from '@/features/work/components/TaskTable';
import { shortDate } from '@/features/work/components/chips';
import type { PersonOf } from '@/features/work/components/TaskBoard';
import { tr } from '@/lib/i18n';
import { Linked } from '@/shared/text/Linked';

/** What a page gives its sprint cards so their tasks open and behave as everywhere else. */
export interface SprintTaskActions {
  personOf: PersonOf;
  onOpen: (task: Task) => void;
  onNewTask: (sprint: Sprint) => void;
  onContextMenu: (e: React.MouseEvent, task: Task) => void;
}

const useSprintFigures = (sprint: Sprint) => {
  const { tasks, sprints } = useWork();
  const time = useEveryonesTaskTime().total;
  return {
    progress: sprintProgress(sprint, tasks),
    minutes: sprintMinutes(sprint, tasks, time),
    average: recentAverage(sprints, sprint.projectId),
  };
};

/** How far along, the focus time put into it, and what the project usually gets done. No bar at nought of nought. */
const SprintFigures: React.FC<{ sprint: Sprint }> = ({ sprint }) => {
  const { progress, minutes, average } = useSprintFigures(sprint);
  if (!progress.total && !average) return null;
  return (
    <div className="flex flex-col gap-2">
      {progress.total > 0 && <ProgressBar value={progress.done / progress.total} showValue />}
      <p className="font-mono-main text-[12px] text-ink-mute flex flex-wrap gap-x-3">
        {progress.total > 0 && <span>{progressLabel(progress)}</span>}
        {minutes > 0 && <span>{tr('Focus time')}: {durationLabel(minutes)}</span>}
        {average && <span>{averageLabel(average)}</span>}
      </p>
    </div>
  );
};

/** Name, days, goal and how far along, with what can be done to it. */
const SprintHead: React.FC<{ sprint: Sprint; projectName: string | null; onEdit: () => void; onClose: () => void; onDelete: (sprint: Sprint) => Promise<void> }> = ({ sprint, projectName, onEdit, onClose, onDelete }) => {
  const { sprints, canPlanSprints, startSprint } = useWork();
  const running = sprint.status === 'active';
  const blocked = !canStart(sprint, sprints);
  return (
    <div className="card flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 dir="auto" className="font-sans-main text-[16px] font-black leading-relaxed text-start">{sprintTitle(sprint)}</h3>
            <Chip tone={running ? 'sepia' : 'neutral'}>{SPRINT_STATUS_LABEL[sprint.status]}</Chip>
          </div>
          <p className="font-mono-main text-[12px] text-ink-mute flex flex-wrap gap-x-2">
            {projectName && <span dir="auto">{projectName}</span>}
            <span>{shortDate(sprint.start)} – {shortDate(sprint.end)}</span>
            {running && <span className="text-ink font-bold">{daysLeftLabel(sprint)}</span>}
          </p>
        </div>
        {canPlanSprints(sprint.projectId) && (
          <div className="spring-group flex flex-wrap items-center gap-2">
            <IconButton tone="ghost" size="sm" aria-label={tr('Edit')} data-tip={tr('Edit')} onClick={onEdit}><Pencil size={14} /></IconButton>
            <SprintDeleteButton sprint={sprint} onDelete={onDelete} />
            {running
              ? <Button tone="ink" size="sm" onClick={onClose}>{tr('Close sprint')}</Button>
              : <Button tone="outline" size="sm" disabled={blocked} data-tip={blocked ? tr('Another sprint of this project is running') : undefined} onClick={() => startSprint(sprint)}>{tr('Start sprint')}</Button>}
          </div>
        )}
      </div>
      {sprint.goal && <p dir="auto" className="font-sans-main text-[16px] leading-relaxed whitespace-pre-wrap text-start"><Linked text={sprint.goal} /></p>}
      <SprintFigures sprint={sprint} />
    </div>
  );
};

/** Putting tasks into the sprint: from the project's backlog, or new. */
const SprintAdd: React.FC<{ sprint: Sprint; onNewTask: () => void }> = ({ sprint, onNewTask }) => {
  const { role, tasks, sprints, canPlanSprints, updateTask } = useWork();
  if (!canPlanSprints(sprint.projectId)) return null;
  // A project's admin can't change a task that is in several projects (firestore.rules), so it is not offered to them.
  const backlog = backlogOf(tasks, sprint.projectId, sprints).filter((t) => role === 'owner' || t.projectIds.length <= 1);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {backlog.length > 0 && (
        <div className="w-full sm:w-80">
          <SelectMulti ariaLabel={tr('Add tasks')} empty={tr('Add from the backlog ({n})', { n: backlog.length })} values={[]}
            onChange={(ids) => ids.forEach((id) => void updateTask(id, { sprintId: sprint.id }))}
            options={backlog.map((t) => ({ value: t.id, label: t.title || tr('Untitled') }))} />
        </div>
      )}
      <Button tone="ghost" size="sm" onClick={onNewTask}><Plus size={14} /> {tr('New task')}</Button>
    </div>
  );
};

/** A running or planned sprint: its figures, its tasks and the way to add more. */
export const SprintCard: React.FC<{
  sprint: Sprint;
  projectName: string | null;
  actions: SprintTaskActions;
  onEdit: () => void;
  onClose: () => void;
  onDelete: (sprint: Sprint) => Promise<void>;
}> = ({ sprint, projectName, actions, onEdit, onClose, onDelete }) => {
  const { tasks, canEditTask, toggleTaskDone, setTaskStatus } = useWork();
  const mine = tasksOfSprint(tasks, sprint);
  const time = useEveryonesTaskTime().total;
  return (
    <article className="flex flex-col gap-3">
      <SprintHead sprint={sprint} projectName={projectName} onEdit={onEdit} onClose={onClose} onDelete={onDelete} />
      {mine.length === 0 ? <p className="font-mono-main text-[14px] text-ink-mute">{tr('No tasks in this sprint yet.')}</p> : (
        <TaskTable tasks={mine} time={time} projectName={() => projectName} personOf={actions.personOf} canEdit={canEditTask} onOpen={actions.onOpen}
          onToggleDone={toggleTaskDone} onSetStatus={setTaskStatus} onContextMenu={actions.onContextMenu} />
      )}
      <SprintAdd sprint={sprint} onNewTask={() => actions.onNewTask(sprint)} />
    </article>
  );
};
