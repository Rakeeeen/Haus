import React, { useState } from 'react';
import { useWork } from '@/data/useWork';
import { durationLabel } from '@/domain/focus/taskTime';
import { progressLabel, sortSprints, sprintMinutes, sprintTitle } from '@/domain/work/sprints';
import type { Sprint } from '@/domain/work/types';
import { useEveryonesTaskTime } from '@/data/useEveryonesTaskTime';
import { Button, IconButton } from '@/ui/Button';
import { IconPencil as Pencil, IconPlus as Plus } from '@/ui/icons';
import { CloseSprintModal } from '@/features/work/components/CloseSprintModal';
import { SprintCard, type SprintTaskActions } from '@/features/work/components/SprintCard';
import { SprintDeleteButton } from '@/features/work/components/SprintDeleteButton';
import { SprintModal, type SprintEditing } from '@/features/work/components/SprintModal';
import { shortDate } from '@/features/work/components/chips';
import { tr } from '@/lib/i18n';
import { Linked } from '@/shared/text/Linked';

/** A closed sprint: what it managed, and what was learned — with the way to change or remove it for whoever plans this project's sprints. */
const DoneSprint: React.FC<{ sprint: Sprint; projectName: string | null; onEdit?: () => void; onDelete?: (sprint: Sprint) => Promise<void> }> = ({ sprint, projectName, onEdit, onDelete }) => (
  <li className="px-5 py-3 border-b border-ink/6 last:border-b-0 flex flex-col gap-1">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-sans-main text-[16px] font-semibold leading-relaxed flex flex-wrap items-baseline gap-x-3">
        <span dir="auto">{sprintTitle(sprint)}</span>
        {projectName && <span dir="auto" className="font-mono-main text-[12px] font-normal text-ink-mute">{projectName}</span>}
      </p>
      {onEdit && onDelete && (
        <div className="spring-group flex flex-wrap items-center gap-2">
          <IconButton tone="ghost" size="sm" aria-label={tr('Edit')} data-tip={tr('Edit')} onClick={onEdit}><Pencil size={14} /></IconButton>
          <SprintDeleteButton sprint={sprint} onDelete={onDelete} />
        </div>
      )}
    </div>
    <p className="font-mono-main text-[12px] text-ink-mute flex flex-wrap gap-x-3">
      <span>{shortDate(sprint.start)} – {shortDate(sprint.end)}</span>
      {sprint.result && <span>{progressLabel(sprint.result)}</span>}
      {sprint.result && <span>{durationLabel(sprint.result.minutes)}</span>}
    </p>
    {sprint.learned && <p dir="auto" className="font-sans-main text-[14px] leading-relaxed whitespace-pre-wrap text-start">{tr('Learned')}: <Linked text={sprint.learned} /></p>}
  </li>
);

/** The sprints of one project, or of all of them: the running and planned as cards, the finished as a list. */
export const SprintSection: React.FC<{
  /** Only this project's; without it, every project's, each naming its own. */
  projectId?: string;
  title?: string;
  actions: SprintTaskActions;
}> = ({ projectId, title, actions }) => {
  const { sprints, projects, tasks, canPlanSprints, addSprint, updateSprint, closeSprint, removeSprint } = useWork();
  const time = useEveryonesTaskTime().total;
  const [editing, setEditing] = useState<SprintEditing | null>(null);
  const [closing, setClosing] = useState<Sprint | null>(null);
  const nameOf = (id: string) => (projectId ? null : projects.find((p) => p.id === id)?.name ?? null);
  const shown = sortSprints(sprints.filter((s) => !projectId || s.projectId === projectId));
  const open = shown.filter((s) => s.status !== 'done');
  const done = shown.filter((s) => s.status === 'done');
  const plannable = projects.filter((p) => (!projectId || p.id === projectId) && canPlanSprints(p.id));

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-sans-main text-lg font-black uppercase tracking-tight">{title}</h2>
        {plannable.length > 0 && (
          <Button tone="outline" size="sm" onClick={() => setEditing({ kind: 'new', projectId: projectId ?? '' })}><Plus size={12} />{tr('New sprint')}</Button>
        )}
      </div>
      {shown.length === 0 && <p className="font-mono-main text-[14px] text-ink-mute">{tr('No sprints yet.')}</p>}
      {open.map((sprint) => (
        <SprintCard key={sprint.id} sprint={sprint} projectName={nameOf(sprint.projectId)} actions={actions}
          onEdit={() => setEditing({ kind: 'edit', sprint })} onClose={() => setClosing(sprint)} onDelete={removeSprint} />
      ))}
      {done.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-mono-main text-[12px] uppercase tracking-[0.2em] text-ink-mute">{tr('Finished sprints')}</p>
          <ul className="card !p-0 overflow-hidden">{done.map((s) => (
            <DoneSprint key={s.id} sprint={s} projectName={nameOf(s.projectId)}
              onEdit={canPlanSprints(s.projectId) ? () => setEditing({ kind: 'edit', sprint: s }) : undefined}
              onDelete={canPlanSprints(s.projectId) ? removeSprint : undefined} />
          ))}</ul>
        </div>
      )}
      <SprintModal editing={editing} projects={plannable.map((p) => ({ value: p.id, label: p.name }))} onClose={() => setEditing(null)}
        onSave={async (id, fields) => { if (editing?.kind === 'edit') await updateSprint(editing.sprint.id, fields); else await addSprint(id, fields); }}
        onDelete={removeSprint} />
      <CloseSprintModal sprint={closing} tasks={tasks} onClose={() => setClosing(null)}
        onConfirm={(sprint, choice) => closeSprint(sprint, { ...choice, minutes: sprintMinutes(sprint, tasks, time) })} />
    </section>
  );
};
