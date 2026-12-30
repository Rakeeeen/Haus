import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { deleteToTrash } from '@/data/trash';
import { tr } from '@/lib/i18n';
import { collection, doc, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { logActivity } from '@/data/activityLog';
import { metered } from '@/data/readMeter';
import { commentedText } from '@/domain/activity';
import { OWNER_KEY } from '@/domain/work/sharing';
import type { TaskComment } from '@/domain/work/types';
import { TASKS, type WorkContextType, type WorkScope } from '@/data/work/contract';
import { useWorkLists } from '@/data/work/useWorkLists';
import { useTaskWrites } from '@/data/work/useTaskWrites';
import { useProjectWrites } from '@/data/work/useProjectWrites';
import { useProjectRemoval } from '@/data/work/useProjectRemoval';
import { useSprintWrites } from '@/data/work/useSprintWrites';
import { useNoteWrites } from '@/data/work/useNoteWrites';
import { usePageWrites } from '@/data/work/usePageWrites';
import { usePageShare } from '@/data/work/usePageShare';
import { useDeleteWithUndo } from '@/data/work/useDeleteWithUndo';

export { UNDO_MS } from '@/data/work/contract';
export type { CloseSprint, WorkScope } from '@/data/work/contract';

/**
 * Projects, tasks and comments, kept live from Firestore. Each kind is its own collection (a task or a project is a
 * document, not a row in one big value), so edits don't overwrite each other and there is room to grow.
 * `WorkProvider` listens once; every work screen reads from `useWork()`.
 *
 * Hamed reads all of it. A guest's queries ask only for what is theirs — the projects they are a member of and the tasks
 * that list them as a viewer — which is also exactly what firestore.rules lets them read.
 */
const WorkContext = createContext<WorkContextType | null>(null);

export const WorkProvider: React.FC<{ scope: WorkScope; children: React.ReactNode }> = ({ scope, children }) => {
  const uid = scope.kind === 'guest' ? scope.uid : null;
  const guestName = scope.kind === 'guest' ? scope.name : null;
  const { projects, tasks, sprints, privates, notes, pages, pagesRef, notesReady, loadNotes, requestLists, answered, tasksRef, projectsRef, notesRef, sprintsRef } = useWorkLists(uid);
  const { canEditTask, canDeleteTask, isProjectAdmin, addTask, updateTask, setTaskStatus, startTask, stopTask, toggleTaskDone, removeTask, stepsRef } = useTaskWrites({ uid, guestName, tasksRef, projectsRef });
  const { addProject, updateProject, setSharing, setClient } = useProjectWrites({ uid, tasksRef, projectsRef, sprintsRef });
  const { removeProject } = useProjectRemoval({ tasksRef, projectsRef, sprintsRef });
  const { canPlanSprints, addSprint, updateSprint, startSprint, closeSprint, removeSprint } = useSprintWrites({ uid, tasksRef, projectsRef, sprintsRef });
  const { addNote, updateNote, removeNote, canEditNote, canDeleteNote, canRequestEdit, requestEdit, answerEdit } = useNoteWrites({ uid, guestName, projectsRef, notesRef });
  const { addPage, updatePage, removePage } = usePageWrites(pagesRef);
  const { sharePage, unsharePage } = usePageShare(pagesRef);
  const { hiddenIds, pendingDelete, deleteTaskWithUndo, undoDelete } = useDeleteWithUndo({ removeTask, stepsRef });
  const visibleTasks = useMemo(() => (hiddenIds.length ? tasks.filter((t) => !hiddenIds.includes(t.id)) : tasks), [tasks, hiddenIds]);

  const value = useMemo<WorkContextType>(() => ({
    role: scope.kind, guestUid: uid, me: uid ?? OWNER_KEY, projects, tasks: visibleTasks, sprints, canPlanSprints, addSprint, updateSprint, startSprint, closeSprint, removeSprint, privates, notes, notesReady, loadNotes, ready: answered.projects && answered.tasks, canEditTask, canDeleteTask, isProjectAdmin,
    addTask, updateTask, setTaskStatus, startTask, stopTask, toggleTaskDone, removeTask, deleteTaskWithUndo, undoDelete, pendingDelete, addProject, updateProject, setSharing, setClient, removeProject, addNote, updateNote, removeNote, pages, addPage, updatePage, removePage, sharePage, unsharePage,
    canEditNote, canDeleteNote, canRequestEdit, requestsToAnswer: requestLists.toAnswer, myRequests: requestLists.mine, requestEdit, answerEdit,
  }), [scope.kind, uid, projects, visibleTasks, sprints, canPlanSprints, addSprint, updateSprint, startSprint, closeSprint, removeSprint, privates, notes, notesReady, loadNotes, answered, canEditTask, canDeleteTask, isProjectAdmin, addTask, updateTask, setTaskStatus, startTask, stopTask, toggleTaskDone, removeTask, deleteTaskWithUndo, undoDelete, pendingDelete, addProject, updateProject, setSharing, setClient, removeProject, addNote, updateNote, removeNote, pages, addPage, updatePage, removePage, sharePage, unsharePage, canEditNote, canDeleteNote, canRequestEdit, requestLists, requestEdit, answerEdit]);

  return <WorkContext.Provider value={value}>{children}</WorkContext.Provider>;
};

/** The work data if a provider is above, else null — for screens that also show to someone who has none. */
export function useWorkOptional(): WorkContextType | null {
  return useContext(WorkContext);
}

export function useWork(): WorkContextType {
  const ctx = useContext(WorkContext);
  if (!ctx) throw new Error('useWork must be used inside a WorkProvider');
  return ctx;
}

/** A task's comments, oldest first, kept live while its editor is open. */
export function useComments(taskId: string | null) {
  const [comments, setComments] = useState<TaskComment[]>([]);

  useEffect(() => {
    if (!taskId) { setComments([]); return; }
    return onSnapshot(
      query(collection(db, TASKS, taskId, 'comments'), orderBy('at')),
      metered('work_tasks/{id}/comments', (snap) => setComments(snap.docs.map((d) => ({ ...(d.data() as Omit<TaskComment, 'id'>), id: d.id })))),
      (error) => console.warn('Could not listen to comments:', error.message),
    );
  }, [taskId]);

  /** `authorUid` is a guest's own uid (the rules require it of a guest); Hamed's comments have none. */
  const add = useCallback(async (author: string, text: string, authorUid?: string, taskTitle = '') => {
    if (!taskId || !text.trim()) return;
    await setDoc(doc(collection(db, TASKS, taskId, 'comments')), {
      author, text: text.trim(), at: new Date().toISOString(), ...(authorUid ? { authorUid } : {}),
    });
    if (authorUid) void logActivity({ uid: authorUid, name: author, type: 'comment', text: commentedText(taskTitle), taskId });
  }, [taskId]);

  const remove = useCallback(async (id: string) => {
    const name = comments.find((c) => c.id === id)?.text.slice(0, 60) ?? '';
    if (taskId) await deleteToTrash({ kind: 'comment', name, label: tr('Deleted a comment'), paths: [`${TASKS}/${taskId}/comments/${id}`] });
  }, [taskId, comments]);

  return { comments, add, remove };
}
