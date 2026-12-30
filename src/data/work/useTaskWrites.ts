import { tr } from '@/lib/i18n';
import { bringBackLatest, forgetTrash, keepInTrash } from '@/data/trash';
import { useCallback, useEffect, useRef } from 'react';
import { collection, deleteDoc, doc, getDocFromServer, setDoc } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { logActivity } from '@/data/activityLog';
import { markDeleted } from '@/data/deltaSync';
import { pushUndo, setUndoFallback, type Step } from '@/lib/undoStack';
import { playTaskDone } from '@/lib/sound';
import { tellSlack } from '@/data/slackRelay';
import { broughtBack, forget as forgetDeleted, isDeletedList, remember as rememberDeleted, restorable as restorableDeleted, type DeletedEntry } from '@/domain/work/deletedTasks';
import { createdText, deletedText, statusChangeText, type ActivityType } from '@/domain/activity';
import { becomesDoingOnFocus, statusLabel } from '@/domain/work/tasks';
import { blankTask, moveToStatus, nextTaskNo } from '@/domain/work/taskRecord';
import { adminProjectOf, assignableIn, canEditAsGuest, isAdminOf, OWNER_KEY, viewersOf } from '@/domain/work/sharing';
import type { Project, Task, TaskStatus } from '@/domain/work/types';
import { ADMIN_TASK_FIELDS, GUEST_TASK_FIELDS, TASKS, clean, projectsIn, type NewTask, type Ref } from '@/data/work/contract';

type Source = { uid: string | null; guestName: string | null; tasksRef: Ref<Task[]>; projectsRef: Ref<Project[]> };

/** Making, changing and removing tasks, who may, and how each is taken back. */
export function useTaskWrites({ uid, guestName, tasksRef, projectsRef }: Source) {
  /** A guest's own actions are written to the log Hamed reads; Hamed's are not. */
  const note = useCallback((type: ActivityType, text: string, taskId?: string) => {
    if (uid) void logActivity({ uid, name: guestName ?? 'Guest', type, text, taskId });
  }, [uid, guestName]);

  const canEditTask = useCallback((task: Task) => !uid || canEditAsGuest(task, uid, projectsRef.current), [uid]);
  const canDeleteTask = useCallback((task: Task) => !uid || task.createdByUid === uid || adminProjectOf(task, projectsRef.current, uid) !== null, [uid]);
  const isProjectAdmin = useCallback((projectId: string | null | undefined) => !!uid && !!projectId && isAdminOf(projectsRef.current.find((p) => p.id === projectId), uid), [uid]);

  /** `as`: the id a task being brought back had, so it is the same one again. */
  const makeTask = useCallback(async (input: NewTask, as?: string) => {
    const ref = as ? doc(db, TASKS, as) : doc(collection(db, TASKS));
    const { title, ...rest } = input;
    // The project a guest is making a task in, if they run it: there they may give the task to any member.
    const wantedProject = rest.projectIds?.[0] ?? rest.projectId ?? null;
    const run = uid && wantedProject ? projectsRef.current.find((p) => p.id === wantedProject && isAdminOf(p, uid)) : undefined;
    if (uid && run) {
      const allowed = new Set(assignableIn(run));
      const wanted = (rest.assigneeUids ?? []).filter((who) => allowed.has(who));
      const assigneeUids = wanted.length ? wanted : [uid];
      const first = assigneeUids[0];
      const base = blankTask(0, run.id);
      const body = {
        ...base, ...rest, title, no: 0, projectId: run.id, createdByUid: uid, updatedByUid: uid,
        assigneeUids, assigneeUid: first === OWNER_KEY ? null : first, assignee: rest.assignee ?? guestName,
        viewerUids: viewersOf({ assigneeUids, createdByUid: uid }, [run]),
      };
      // The rules know no `projectIds` on a guest's task, nor an end date that is not set.
      const { projectIds: _ids, endDate, sprintId, ...others } = body;
      await setDoc(ref, clean({ ...others, ...(endDate ? { endDate } : {}), ...(sprintId ? { sprintId } : {}) }));
      note('task_created', createdText(title), ref.id);
      tellSlack(ref.id, null);
      return ref.id;
    }
    // A guest's task is for themself, made by themself, and numbered 0 (the numbers are Hamed's running count).
    const mine = uid ? { no: 0, createdByUid: uid, assigneeUid: uid, assigneeUids: [uid], assignee: guestName } : {};
    const base = { ...blankTask(nextTaskNo(tasksRef.current), null), ...rest, ...mine, title };
    // A task keeps its first project as `projectId` (older code reads that) and all of them in `projectIds`.
    const projectIds = base.projectIds.length ? base.projectIds : base.projectId ? [base.projectId] : [];
    const withProjects = { ...base, projectIds, projectId: projectIds[0] ?? null };
    const viewerUids = viewersOf(withProjects, projectsIn(projectsRef.current, projectIds));
    // A guest's task is in one project at most, and has no end date unless they set one: the rules know no other fields.
    const body = uid
      ? (({ projectIds: _ids, assigneeUids: _who, endDate, sprintId: _sprint, ...others }) => ({ ...others, ...(endDate ? { endDate } : {}) }))(withProjects)
      : withProjects;
    await setDoc(ref, clean({ ...body, viewerUids }));
    note('task_created', createdText(title), ref.id);
    tellSlack(ref.id, null);
    return ref.id;
  }, [uid, guestName, note]);

  const writeTask = useCallback(async (id: string, patch: Partial<Omit<Task, 'id'>>) => {
    const stamped = { ...patch, updatedAt: patch.updatedAt ?? new Date().toISOString() };
    // The one place every way of finishing a task passes through (the tick, a drag to Done, the editor, the Home card).
    if (stamped.status === 'done' && tasksRef.current.find((t) => t.id === id)?.status !== 'done') playTaskDone();
    if (uid) {
      // A guest changes only what firestore.rules lets them.
      const current = tasksRef.current.find((t) => t.id === id);
      const run = current ? adminProjectOf(current, projectsRef.current, uid) : null;
      // A project's admin may also change who a task is for (among the members and Hamed), and then who sees it.
      let fields: Partial<Task> = stamped;
      if (run && current) {
        fields = { ...stamped, updatedByUid: uid };
        if (stamped.assigneeUids) {
          const allowed = new Set(assignableIn(run));
          const assigneeUids = stamped.assigneeUids.filter((who) => allowed.has(who));
          const next = assigneeUids.length ? assigneeUids : current.assigneeUids;
          const first = next[0];
          fields = { ...fields, assigneeUids: next, assigneeUid: first === OWNER_KEY ? null : first, viewerUids: viewersOf({ assigneeUids: next, createdByUid: current.createdByUid }, [run]) };
        }
      }
      // An end date goes in only when it is set (or being cleared): sending an empty one would add a field the rules don't expect.
      const names: readonly string[] = run ? ADMIN_TASK_FIELDS : GUEST_TASK_FIELDS;
      const allowed = Object.fromEntries(Object.entries(fields)
        .filter(([k]) => names.includes(k) && (k !== 'endDate' || stamped.endDate || current?.endDate) && (k !== 'sprintId' || stamped.sprintId || current?.sprintId)));
      await setDoc(doc(db, TASKS, id), clean(allowed), { merge: true });
      if (current) tellSlack(id, current);
      if (current && stamped.status && stamped.status !== current.status) note('task_status', statusChangeText(current.title, current.status, stamped.status), id);
      return;
    }
    // Hamed moving a task to another project, or to someone else, changes who may see it.
    const current = tasksRef.current.find((t) => t.id === id);
    let next = current ? { ...current, ...stamped } : null;
    // Changing the projects keeps `projectId` as the first of them.
    if (next && 'projectIds' in stamped) {
      const ids = stamped.projectIds ?? [];
      next = { ...next, projectIds: ids, projectId: ids[0] ?? null };
    }
    const withViewers = next && ('projectIds' in stamped || 'projectId' in stamped || 'assigneeUid' in stamped || 'assigneeUids' in stamped)
      ? { ...stamped, projectIds: next.projectIds, projectId: next.projectId, viewerUids: viewersOf(next, projectsIn(projectsRef.current, next.projectIds)) }
      : stamped;
    // Hamed's own change: an earlier change by a project's admin must not be taken for this one.
    await setDoc(doc(db, TASKS, id), clean({ ...withViewers, updatedByUid: null }), { merge: true });
    if (current) tellSlack(id, current);
  }, [uid, note]);

  // ── Making, changing and removing tasks. Each is remembered for ⌘Z / ⌘⇧Z as a step that hands back the step that takes it back ──
  const stepsRef = useRef<{ removeStep: (id: string) => Step; addStep: (task: Task) => Step }>({ removeStep: () => async () => {}, addStep: () => async () => {} });
  const addTask = useCallback(async (input: NewTask, options?: { record?: boolean }) => {
    const id = await makeTask(input);
    if (options?.record !== false) pushUndo({ label: tr('Added “{title}”', { title: input.title || tr('Untitled') }), undo: stepsRef.current.removeStep(id) });
    return id;
  }, [makeTask]);
  /** Writes `put` over a task's fields, and hands back the step that writes `then` — and so on, back and forth. */
  const fieldsStep = useCallback((id: string, put: Partial<Omit<Task, 'id'>>, then: Partial<Omit<Task, 'id'>>): Step => async () => {
    await writeTask(id, put);
    return fieldsStep(id, then, put);
  }, [writeTask]);
  const updateTask = useCallback(async (id: string, patch: Partial<Omit<Task, 'id'>>, options?: { record?: boolean }) => {
    const before = tasksRef.current.find((t) => t.id === id);
    await writeTask(id, patch);
    if (options?.record === false || !before) return;
    const keys = Object.keys(patch).filter((k) => k !== 'updatedAt');
    const pick = (from: object) => Object.fromEntries(keys.map((k) => [k, (from as Record<string, unknown>)[k]])) as Partial<Omit<Task, 'id'>>;
    const name = before.title || tr('Untitled');
    pushUndo({
      label: patch.status && patch.status !== before.status ? tr('Moved “{title}” to {status}', { title: name, status: statusLabel(patch.status) }) : tr('Edited “{title}”', { title: name }),
      undo: fieldsStep(id, pick(before), pick(patch)),
    });
  }, [writeTask, fieldsStep]);

  const setTaskStatus = useCallback(async (task: Task, status: TaskStatus) => {
    if (canEditTask(task)) await updateTask(task.id, moveToStatus(task, status));
  }, [canEditTask, updateTask]);

  /** The task as the server has it: this device's copy may be old, and the task finished elsewhere since. */
  const savedStatus = useCallback(async (id: string) => ((await getDocFromServer(doc(db, TASKS, id))).data() as Pick<Task, 'status'> | undefined)?.status, []);

  /**
   * A focus session started on this task: one still waiting moves to Doing. Gives the status it moved from (null when it
   * didn't move). Not kept for ⌘Z: the timer moves it back by itself.
   */
  const startTask = useCallback(async (id: string): Promise<TaskStatus | null> => {
    const task = tasksRef.current.find((t) => t.id === id);
    if (!task || !becomesDoingOnFocus(task.status) || !canEditTask(task)) return null;
    try {
      const saved = await savedStatus(id);
      if (!saved || !becomesDoingOnFocus(saved)) return null;
      await updateTask(id, moveToStatus(task, 'doing'), { record: false });
      return saved;
    } catch (error) {
      console.warn('Could not move the task on the timer to Doing:', error);
      return null;
    }
  }, [canEditTask, savedStatus, updateTask]);

  /** The session on this task ended with it unfinished: it goes back where the timer took it from, unless moved since. */
  const stopTask = useCallback(async (id: string, from: TaskStatus) => {
    const task = tasksRef.current.find((t) => t.id === id);
    if (!task || !canEditTask(task)) return;
    try {
      if ((await savedStatus(id)) === 'doing') await updateTask(id, moveToStatus(task, from), { record: false });
    } catch (error) {
      console.warn('Could not move the task off the timer back:', error);
    }
  }, [canEditTask, savedStatus, updateTask]);

  const toggleTaskDone = useCallback((task: Task) => setTaskStatus(task, task.status === 'done' ? 'todo' : 'done'), [setTaskStatus]);

  // The tasks deleted lately, as they were, kept on this device (a copy per person) so ⌘Z can bring one back.
  const logKey = `work_deleted_tasks:${uid ?? 'owner'}`;
  const readLog = useCallback((): DeletedEntry[] => {
    try { const raw = JSON.parse(window.localStorage.getItem(logKey) ?? '[]'); return isDeletedList(raw) ? raw : []; } catch { return []; }
  }, [logKey]);
  const writeLog = useCallback((list: DeletedEntry[]) => {
    try { window.localStorage.setItem(logKey, JSON.stringify(list)); } catch { /* no storage: it just can't be brought back later */ }
  }, [logKey]);

  const removeTask = useCallback(async (id: string, options?: { record?: boolean; remember?: boolean }) => {
    const gone = tasksRef.current.find((t) => t.id === id);
    await deleteDoc(doc(db, TASKS, id));
    void markDeleted(TASKS, id);
    if (!gone) return;
    if (options?.remember !== false) {
      writeLog(rememberDeleted(readLog(), gone));
      const { id: _, ...fields } = gone;
      if (!uid) void keepInTrash({ kind: 'task', name: gone.title || tr('Untitled'), docs: [{ path: `${TASKS}/${id}`, fields }] });
    }
    note('task_deleted', deletedText(gone.title), id);
    if (options?.record !== false) pushUndo({ label: tr('Deleted “{title}”', { title: gone.title || tr('Untitled') }), undo: stepsRef.current.addStep(gone) });
  }, [note, readLog, writeLog]);

  /** Deletes a task for good, and hands back the step that brings it back, under its own id (`broughtBack`). */
  const removeStep = useCallback((id: string): Step => async () => {
    const gone = tasksRef.current.find((t) => t.id === id);
    await removeTask(id, { record: false, remember: false });
    return gone ? stepsRef.current.addStep(gone) : undefined;
  }, [removeTask]);
  /** Brings a task back, and hands back the step that deletes it again. */
  const addStep = useCallback((task: Task): Step => async () => {
    const id = await makeTask(broughtBack(task), task.id);
    writeLog(forgetDeleted(readLog(), task.id));
    if (!uid) forgetTrash(`${TASKS}/${task.id}`);
    return stepsRef.current.removeStep(id);
  }, [makeTask, readLog, writeLog]);
  stepsRef.current = { removeStep, addStep };

  // After a reload the pile of what can be undone is empty, but a task deleted before still can be brought back (kept on this device).
  useEffect(() => {
    setUndoFallback(async () => {
      // The trash holds everything deleted; the device's own list is what a guest has, and what was deleted before there was one.
      const kept = uid ? null : await bringBackLatest();
      if (kept) return kept;
      const entry = restorableDeleted(readLog())[0];
      if (!entry) return null;
      await addStep(entry.task)();
      return entry.task.title || tr('Untitled');
    });
    return () => setUndoFallback(null);
  }, [readLog, addStep]);

  return { canEditTask, canDeleteTask, isProjectAdmin, addTask, updateTask, setTaskStatus, startTask, stopTask, toggleTaskDone, removeTask, stepsRef };
}
