import { useCallback } from 'react';
import { deleteToTrash } from '@/data/trash';
import { tr } from '@/lib/i18n';
import { collection, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { isAdminOf } from '@/domain/work/sharing';
import { isOpen } from '@/domain/work/tasks';
import { canStart, followingDates, followingSprint, newSprint, sprintProgress, sprintTitle, tasksOfSprint, type SprintFields } from '@/domain/work/sprints';
import type { Project, Sprint, Task } from '@/domain/work/types';
import { SPRINTS, TASKS, clean, type CloseSprint, type Ref } from '@/data/work/contract';

type Source = { uid: string | null; tasksRef: Ref<Task[]>; projectsRef: Ref<Project[]>; sprintsRef: Ref<Sprint[]> };

/** Planning, starting, closing and removing sprints. */
export function useSprintWrites({ uid, tasksRef, projectsRef, sprintsRef }: Source) {
  const projectOf = useCallback((id: string) => projectsRef.current.find((p) => p.id === id) ?? null, [projectsRef]);
  const canPlanSprints = useCallback((projectId: string) => !uid || isAdminOf(projectOf(projectId), uid), [uid, projectOf]);

  const addSprint = useCallback(async (projectId: string, fields: SprintFields) => {
    const project = projectOf(projectId);
    if (!project) throw new Error('No such project');
    const ref = doc(collection(db, SPRINTS));
    await setDoc(ref, clean(newSprint(project, sprintsRef.current, fields)));
    return ref.id;
  }, [projectOf, sprintsRef]);

  const patch = useCallback(async (id: string, body: Partial<Sprint>) => {
    await setDoc(doc(db, SPRINTS, id), clean({ ...body, updatedAt: new Date().toISOString() }), { merge: true });
  }, []);

  const updateSprint = useCallback((id: string, fields: Partial<SprintFields>) => patch(id, fields), [patch]);

  const startSprint = useCallback(async (sprint: Sprint) => {
    if (canStart(sprint, sprintsRef.current)) await patch(sprint.id, { status: 'active' });
  }, [patch, sprintsRef]);

  /** The tasks this person may move out of a sprint: a project's admin can't change a task that is in several projects. */
  const movable = useCallback((sprint: Sprint) => tasksOfSprint(tasksRef.current, sprint)
    .filter((t) => !uid || t.projectIds.length <= 1), [uid, tasksRef]);

  /** `sprintId` onto a task, stamped as every change to a task is. */
  const moveBody = useCallback((sprintId: string | null) => ({ sprintId, updatedAt: new Date().toISOString(), updatedByUid: uid }), [uid]);

  const closeSprint = useCallback(async (sprint: Sprint, { carry, learned, minutes }: CloseSprint) => {
    const project = projectOf(sprint.projectId);
    if (!project) return;
    const at = new Date().toISOString();
    const batch = writeBatch(db);
    const open = movable(sprint).filter(isOpen);
    let target: string | null = null;
    if (carry === 'next' && open.length) {
      target = followingSprint(sprint, sprintsRef.current)?.id ?? null;
      if (!target) {
        const ref = doc(collection(db, SPRINTS));
        batch.set(ref, clean(newSprint(project, sprintsRef.current, { name: '', goal: '', ...followingDates(sprint) })));
        target = ref.id;
      }
    }
    const result = { ...sprintProgress(sprint, tasksRef.current), minutes };
    batch.set(doc(db, SPRINTS, sprint.id), { status: 'done', learned: learned.trim(), result, closedAt: at, updatedAt: at }, { merge: true });
    for (const task of open) batch.set(doc(db, TASKS, task.id), moveBody(target), { merge: true });
    await batch.commit();
  }, [projectOf, movable, moveBody, sprintsRef, tasksRef]);

  const removeSprint = useCallback(async (sprint: Sprint) => {
    const name = sprintTitle(sprint);
    await deleteToTrash({
      kind: 'sprint', name, label: tr('Deleted “{title}”', { title: name }), paths: [`${SPRINTS}/${sprint.id}`],
      changes: movable(sprint).map((task) => ({ path: `${TASKS}/${task.id}`, patch: moveBody(null) })),
    });
  }, [movable, moveBody]);

  return { canPlanSprints, addSprint, updateSprint, startSprint, closeSprint, removeSprint };
}
