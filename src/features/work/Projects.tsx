import React, { useEffect, useMemo, useState } from 'react';
import { manyOf, oneOf } from '@/lib/useStoredState';
import { usePreference } from '@/data/usePreference';
import { NAME } from '@/constants/brand';
import { useGuests } from '@/data/useMembers';
import { useWork } from '@/data/useWork';
import { splitTasks } from '@/domain/work/projectRemoval';
import { filterProjectsByStatus, PROJECT_STATUSES, tasksByProject } from '@/domain/work/projects';
import type { Project, ProjectStatus, Task } from '@/domain/work/types';
import { Button } from '@/ui/Button';
import { FilterMulti } from '@/ui/FilterSelect';
import { IconPlus as Plus } from '@/ui/icons';
import { Tabs } from '@/ui/Tabs';
import { ProjectModal, type ProjectDraft, type ProjectEditing } from '@/features/work/components/ProjectModal';
import { ProjectCards } from '@/features/work/components/ProjectCards';
import { ProjectTable } from '@/features/work/components/ProjectTable';
import { ProjectTimeline } from '@/features/work/components/ProjectTimeline';
import { WorkLoading } from '@/features/work/components/WorkLoading';
import { WorkShell } from '@/features/work/components/WorkShell';
import { tr } from '@/lib/i18n';
import { SectionRule } from '@/ui/SectionRule';

type View = 'cards' | 'table' | 'timeline';

const VIEWS = [{ value: 'cards', label: tr('Cards') }, { value: 'table', label: tr('Table') }, { value: 'timeline', label: tr('Timeline') }] as const;
const isView = oneOf<View>(['cards', 'table', 'timeline']);

/** Shared by the Projects page and a project's page: how to make or change one. */
export function useProjectEditing() {
  const { role, projects, tasks, privates, addProject, updateProject, setSharing, setClient, removeProject } = useWork();
  const { guests } = useGuests(role === 'owner');
  const [editing, setEditing] = useState<ProjectEditing | null>(null);
  const clients = useMemo(() => [...new Set(Object.values(privates).map((p) => p.client).filter((c): c is string => !!c))].sort(), [privates]);

  const save = async (target: ProjectEditing, draft: ProjectDraft) => {
    const { client, memberUids, guestsSeeAll, adminUids, memberProfiles, leads: _leads, leadExtra: _extra, ...fields } = draft;
    // A guest makes a project of their own, and a project's admin changes only what the rules let them: its name, status, priority and dates.
    if (role !== 'owner') {
      const basics = { name: fields.name, status: fields.status, priority: fields.priority, date: fields.date, endDate: fields.endDate };
      if (target.kind === 'edit') await updateProject(target.project.id, basics);
      else await addProject(basics);
      return;
    }
    let id: string;
    if (target.kind === 'edit') {
      id = target.project.id;
      await updateProject(id, fields);
      await setClient(id, client);
    } else {
      id = await addProject(fields, client);
    }
    // Sharing changes who may see the project's tasks, so it is written on its own, with the tasks' viewers.
    const before = target.kind === 'edit' ? target.project : null;
    const sharingChanged = memberUids.length || before?.memberUids.length || guestsSeeAll !== (before?.guestsSeeAll ?? false)
      || [...adminUids].sort().join() !== [...(before?.adminUids ?? [])].sort().join();
    if (sharingChanged) await setSharing(id, memberUids, guestsSeeAll, adminUids, memberProfiles);
  };

  /** How many tasks go when this project is deleted (those in another project too stay). */
  const tasksLost = (p: Project) => splitTasks(tasks, p.id).deleted.length;

  return { role, projects, clients, guests, editing, setEditing, save, remove: (p: Project) => removeProject(p.id), tasksLost };
}

export const Projects: React.FC<{ navigate: (to: string) => void; author: string; authorPhoto?: string | null }> = ({ navigate, author, authorPhoto = null }) => {
  const { tasks, privates, ready, setClient, updateProject } = useWork();
  const { role, projects, clients, guests, editing, setEditing, save, remove, tasksLost } = useProjectEditing();
  const [view, setView] = usePreference<View>('work_projects_view', 'cards', isView);
  const [statuses, setStatuses] = usePreference<ProjectStatus[]>('work_projects_statuses', [], manyOf(PROJECT_STATUSES.map((p) => p.value)));

  useEffect(() => { document.title = `${NAME} — ${tr('Projects')}`; }, []);

  const byProject = useMemo(() => tasksByProject(tasks), [tasks]);
  const tasksOf = (id: string): readonly Task[] => byProject.get(id) ?? [];
  const clientOf = (id: string) => privates[id]?.client ?? null;
  const shown = filterProjectsByStatus(projects, statuses);
  const common = { projects: shown, tasksOf, clientOf, onOpen: (id: string) => navigate(`work/projects/${id}`) };

  return (
    <WorkShell
      navigate={navigate}
      crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('Projects') }]}
      title={tr('Projects')}
      actions={<Button onClick={() => setEditing({ kind: 'new', client: null })}><Plus size={16} />{tr('New project')}</Button>}
    >
      <Tabs options={VIEWS} value={view} onChange={setView} layoutId="work-projects-view" ruled />
      <div className="spring-group flex flex-wrap items-center gap-3">
        <FilterMulti label={tr('Show')} options={PROJECT_STATUSES} values={statuses} onChange={setStatuses} />
      </div>
      <SectionRule />

      {!ready ? (
        <WorkLoading />
      ) : view === 'cards' ? (
        <ProjectCards {...common} clients={clients} onNew={role === 'owner' ? (client) => setEditing({ kind: 'new', client }) : undefined} onMoveClient={role === 'owner' ? setClient : undefined} onMoveStatus={role === 'owner' ? (id, status) => updateProject(id, { status }) : undefined} />
      ) : view === 'table' ? (
        <ProjectTable {...common} />
      ) : (
        <ProjectTimeline {...common} />
      )}

      <ProjectModal editing={editing} limited={role !== 'owner'} clients={clients} guests={guests} owner={{ name: author, photoUrl: authorPhoto }} onClose={() => setEditing(null)} onSave={save} onDelete={remove} tasksLost={tasksLost} />
    </WorkShell>
  );
};
