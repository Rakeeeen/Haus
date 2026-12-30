import { useCallback } from 'react';
import { forgetTrash, keepInTrash } from '@/data/trash';
import { collection, doc, getDoc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { markDeleted } from '@/data/deltaSync';
import { broughtBack } from '@/domain/work/deletedTasks';
import { splitTasks } from '@/domain/work/projectRemoval';
import { viewersOf } from '@/domain/work/sharing';
import { sprintsOfProject } from '@/domain/work/sprints';
import type { Project, Sprint, Task } from '@/domain/work/types';
import { NOTES, PRIVATES, PROJECTS, SPRINTS, TASKS, clean, projectsIn, type Ref } from '@/data/work/contract';
import { pushUndo, type Step } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

type Source = { tasksRef: Ref<Task[]>; projectsRef: Ref<Project[]>; sprintsRef: Ref<Sprint[]> };

/** A project and all that goes with it, as it was just before it was deleted. */
interface Taken {
  project: Project;
  client: Record<string, unknown> | undefined;
  deleted: Task[];
  unlinked: Task[];
  sprints: Sprint[];
  /** As stored, to be written back as they were. */
  notes: { id: string; data: Record<string, unknown> }[];
}

/**
 * Deleting a project (Hamed's alone): everything that is its own goes — the tasks only it has, its sprints, its notes and
 * its client record; a task that is in another project too stays there. ⌘Z puts every one of them back as it was.
 */
export function useProjectRemoval({ tasksRef, projectsRef, sprintsRef }: Source) {
  const takeOut = useCallback(async (taken: Taken) => {
    const { project, client, deleted, unlinked, sprints, notes } = taken;
    const bare = <T extends { id: string }>(path: string, { id, ...fields }: T) => ({ path: `${path}/${id}`, fields: fields as Record<string, unknown> });
    await keepInTrash({
      kind: 'project', name: project.name,
      docs: [bare(PROJECTS, project), ...(client ? [{ path: `${PRIVATES}/${project.id}`, fields: client }] : []), ...deleted.map((t) => bare(TASKS, t)),
        ...sprints.map((s) => bare(SPRINTS, s)), ...notes.map((n) => ({ path: `${NOTES}/${n.id}`, fields: n.data }))],
      changed: unlinked.map((t) => bare(TASKS, t)),
    });
    const batch = writeBatch(db);
    const updatedAt = new Date().toISOString();
    deleted.forEach((task) => batch.delete(doc(db, TASKS, task.id)));
    for (const task of unlinked) {
      const projectIds = task.projectIds.filter((p) => p !== project.id);
      const viewerUids = viewersOf(task, projectsIn(projectsRef.current, projectIds));
      batch.set(doc(db, TASKS, task.id), { projectIds, projectId: projectIds[0] ?? null, viewerUids, updatedAt }, { merge: true });
    }
    sprints.forEach((sprint) => batch.delete(doc(db, SPRINTS, sprint.id)));
    notes.forEach((note) => batch.delete(doc(db, NOTES, note.id)));
    batch.delete(doc(db, PROJECTS, project.id));
    batch.delete(doc(db, PRIVATES, project.id));
    await batch.commit();
    void markDeleted(PROJECTS, project.id);
    void markDeleted(PRIVATES, project.id);
    deleted.forEach((task) => void markDeleted(TASKS, task.id));
    sprints.forEach((sprint) => void markDeleted(SPRINTS, sprint.id));
    notes.forEach((note) => void markDeleted(NOTES, note.id));
  }, []);

  /** Under the ids they had, stamped now: later than the markers of their deletion (domain/sync). */
  const putBack = useCallback(async ({ project, client, deleted, unlinked, sprints, notes }: Taken) => {
    const batch = writeBatch(db);
    const updatedAt = new Date().toISOString();
    const { id, ...body } = project;
    batch.set(doc(db, PROJECTS, id), clean({ ...body, updatedAt }));
    if (client) batch.set(doc(db, PRIVATES, id), clean({ ...client, updatedAt }));
    deleted.forEach((task) => batch.set(doc(db, TASKS, task.id), clean(broughtBack(task))));
    unlinked.forEach((task) => batch.set(doc(db, TASKS, task.id),
      { projectIds: task.projectIds, projectId: task.projectId, viewerUids: task.viewerUids, updatedAt }, { merge: true }));
    sprints.forEach(({ id: sprintId, ...sprint }) => batch.set(doc(db, SPRINTS, sprintId), clean({ ...sprint, updatedAt })));
    notes.forEach((note) => batch.set(doc(db, NOTES, note.id), { ...note.data, updatedAt }));
    await batch.commit();
    forgetTrash(`${PROJECTS}/${project.id}`);
  }, []);

  const removeProject = useCallback(async (id: string) => {
    const project = projectsRef.current.find((p) => p.id === id);
    if (!project) return;
    const [client, noteSnap] = await Promise.all([
      getDoc(doc(db, PRIVATES, id)),
      getDocs(query(collection(db, NOTES), where('projectId', '==', id))),
    ]);
    const taken: Taken = {
      project,
      client: client.data(),
      ...splitTasks(tasksRef.current, id),
      sprints: sprintsOfProject(sprintsRef.current, id),
      notes: noteSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
    };
    const gone = (): Step => async () => { await takeOut(taken); return back(); };
    const back = (): Step => async () => { await putBack(taken); return gone(); };
    const done = takeOut(taken);
    pushUndo({ label: tr('Deleted “{title}”', { title: project.name }), undo: back() });
    await done;
  }, [takeOut, putBack]);

  return { removeProject };
}
