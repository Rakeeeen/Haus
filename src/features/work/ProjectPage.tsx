import React, { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useProjectUse } from '@/features/work/useProjectUse';
import { useTaskMenu } from '@/shared/work/useTaskMenu';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import { countTasks, progressOf } from '@/domain/work/projects';
import { dayKey } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';
import { Button } from '@/ui/Button';
import { IconPlus as Plus } from '@/ui/icons';
import { ProgressBar } from '@/ui/ProgressBar';
import { PriorityChip, ProjectStatusChip, shortDate } from '@/features/work/components/chips';
import { useEveryonesTaskTime } from '@/data/useEveryonesTaskTime';
import { sharesOn } from '@/domain/focus/everyone';
import { durationLabel, minutesOnTasks } from '@/domain/focus/taskTime';
import { TimeByPerson } from '@/features/work/components/TimeByPerson';
import { sortNotes } from '@/domain/work/notes';
import { ProjectModal } from '@/features/work/components/ProjectModal';
import { NoteRow } from '@/features/work/Notes';
import { SprintSection } from '@/features/work/components/SprintSection';
import { TaskBoard } from '@/features/work/components/TaskBoard';
import { useTaskEditor } from '@/features/work/components/useTaskEditor';
import { WorkLoading } from '@/features/work/components/WorkLoading';
import { WorkShell } from '@/features/work/components/WorkShell';
import { useProjectEditing } from '@/features/work/Projects';
import { tr, shownName } from '@/lib/i18n';

const Property: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <p className="font-mono-main text-[12px] uppercase tracking-[0.2em] text-ink-mute mb-1.5">{label}</p>
    <div className="font-mono-main text-[14px] min-h-[20px] flex items-center">{children}</div>
  </div>
);

/** One project: what it is, how far along, and its tasks in columns. */
export const ProjectPage: React.FC<{ navigate: (to: string, replace?: boolean) => void; author: string; authorPhoto?: string | null }> = ({ navigate, author, authorPhoto = null }) => {
  const { id } = useParams<{ id: string }>();
  const { role, tasks, notes, privates, ready, loadNotes, canEditTask, isProjectAdmin, setTaskStatus, toggleTaskDone, addNote } = useWork();
  useEffect(() => { loadNotes?.(); }, [loadNotes]);
  const { guests, projects, clients, editing: projectEditing, setEditing: setProjectEditing, save, remove, tasksLost } = useProjectEditing();
  const editor = useTaskEditor(author, authorPhoto);
  const work = useWork();
  const { onContextMenu, menu } = useTaskMenu(work, (task) => editor.open({ kind: 'edit', task }));

  const project = projects.find((p) => p.id === id) ?? null;
  const { total: focusTime, people } = useEveryonesTaskTime();
  const mine = useMemo(() => tasks.filter((t) => t.projectId === id), [tasks, id]);
  const client = id ? privates[id]?.client ?? null : null;

  useEffect(() => { document.title = `${NAME} — ${project?.name ?? tr('Project')}`; }, [project?.name]);
  // Opening a project counts as using it: the lists put the ones opened most first.
  const { markUsed } = useProjectUse();
  const openedId = project?.id;
  useEffect(() => { if (openedId) markUsed(openedId); }, [openedId, markUsed]);
  // A project that is gone (deleted, then Back pressed) sends you to the list, replacing this entry so Back doesn't return here.
  useEffect(() => { if (ready && !project) navigate('work/projects', true); }, [ready, project, navigate]);

  if (ready && !project) {
    return (
      <WorkShell navigate={navigate} crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('Projects'), to: 'work/projects' }]} title={tr('Not found')}>
        <p className="font-mono-main text-[14px] text-ink-mute">{tr('There is no such project — it may have been deleted.')}</p>
      </WorkShell>
    );
  }
  if (!project) {
    return <WorkShell navigate={navigate} crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('Projects'), to: 'work/projects' }]} title="…"><span /></WorkShell>;
  }

  const counts = countTasks(mine);
  const worked = minutesOnTasks(focusTime, mine);
  const shares = sharesOn(people, mine.map((t) => t.id));
  const openNew = (status: Task['status'] = 'todo') => editor.open({ kind: 'new', defaults: { projectId: project.id, status, date: dayKey(new Date()) } });

  return (
    <WorkShell
      navigate={navigate}
      crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('Projects'), to: 'work/projects' }, { label: project.name }]}
      title={project.name}
      actions={<>
        {(role === 'owner' || isProjectAdmin(project.id)) && <Button tone="outline" onClick={() => setProjectEditing({ kind: 'edit', project, client })}>{tr('Edit')}</Button>}
        <Button onClick={() => openNew()}><Plus size={16} />{tr('New task')}</Button>
      </>}
    >
      <div className="card flex flex-col gap-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-5">
          <Property label={tr('Status')}><ProjectStatusChip status={project.status} /></Property>
          <Property label={tr('Priority')}>{project.priority ? <PriorityChip priority={project.priority} /> : '—'}</Property>
          {role === 'owner' && <Property label={tr('Client')}><span dir="auto">{client ?? '—'}</span></Property>}
          <Property label={tr('Lead')}><span dir="auto">{shownName(project.lead ?? '—')}</span></Property>
          <Property label={tr('Date')}>{shortDate(project.date) || '—'}</Property>
          <Property label={tr('Time worked')}>{worked ? durationLabel(worked) : '—'}</Property>
        </div>
        <div>
          <ProgressBar value={progressOf(mine)} showValue />
          <p className="font-mono-main text-[12px] text-ink-mute mt-2">{counts.done} {tr('of')} {counts.total} {tr('tasks done ·')} {counts.open} {tr('open')}</p>
        </div>
        {shares.some((share) => share.key !== 'me') && <TimeByPerson shares={shares} />}
      </div>

      {ready && (
        <SprintSection projectId={project.id} title={tr('Sprints')} actions={{
          personOf: editor.personOf,
          onOpen: (task) => editor.open({ kind: 'edit', task }),
          onNewTask: (sprint) => editor.open({ kind: 'new', defaults: { projectId: project.id, projectIds: [project.id], sprintId: sprint.id, date: dayKey(new Date()) } }),
          onContextMenu,
        }} />
      )}

      {!ready ? (
        <WorkLoading />
      ) : (
        <TaskBoard
          tasks={mine}
          projectName={() => null}
          personOf={editor.personOf}
          showDropped={mine.some((t) => t.status === 'dropped')}
          onOpen={(task) => editor.open({ kind: 'edit', task })}
          canEdit={canEditTask}
          onMove={setTaskStatus}
          onToggleDone={toggleTaskDone}
          onContextMenu={onContextMenu}
          onAdd={openNew}
        />
      )}

      {(
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-sans-main text-lg font-black uppercase tracking-tight">{tr('Notes')}</h2>
            <Button tone="outline" size="sm" onClick={async () => navigate(`work/notes/${await addNote(project.id)}`)}><Plus size={12} />{tr('New note')}</Button>
          </div>
          {notes.filter((n) => n.projectId === project.id).length === 0 ? (
            <p className="font-mono-main text-[14px] text-ink-mute">{tr('No notes on this project yet.')}</p>
          ) : (
            <div className="card !p-0 overflow-hidden">
              {sortNotes(notes.filter((n) => n.projectId === project.id)).map((note) => (
                <NoteRow key={note.id} note={note} projectName={null} onOpen={() => navigate(`work/notes/${note.id}`)} />
              ))}
            </div>
          )}
        </section>
      )}

      {editor.modal}
      {menu}
      <ProjectModal
        editing={projectEditing}
        clients={clients}
        guests={guests}
        owner={{ name: author, photoUrl: authorPhoto }}
        limited={role !== 'owner'}
        onClose={() => setProjectEditing(null)}
        onSave={save}
        onDelete={async (p) => { await remove(p); navigate('work/projects', true); }} tasksLost={tasksLost}
      />
    </WorkShell>
  );
};
