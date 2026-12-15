import { tr } from '@/lib/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { dropUndo, pushUndo, type Step, type UndoEntry } from '@/lib/undoStack';
import type { Task } from '@/domain/work/types';
import { UNDO_MS, type Ref } from '@/data/work/contract';

type Source = {
  removeTask: (id: string, options?: { record?: boolean; remember?: boolean }) => Promise<void>;
  stepsRef: Ref<{ addStep: (task: Task) => Step }>;
};

/** Deleting with a way back: the task is hidden at once and deleted for real after UNDO_MS. */
export function useDeleteWithUndo({ removeTask, stepsRef }: Source) {
  // ── Delete with a way back ──
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const pendingRef = useRef<{ id: string; title: string; timer: number } | null>(null);
  const commitRef = useRef<() => void>(() => {});
  commitRef.current = () => {
    const pending = pendingRef.current;
    if (!pending) return;
    window.clearTimeout(pending.timer);
    pendingRef.current = null;
    setPendingDelete(null);
    // If the delete is refused (the rules), the task comes back into the lists.
    removeTask(pending.id, { record: false }).catch((error) => console.warn('Could not delete the task:', error)).finally(() => setHiddenIds((ids) => ids.filter((id) => id !== pending.id)));
  };
  /** Hides a task and deletes it for good in `UNDO_MS`, unless it is cancelled before. */
  const startPending = useCallback((task: Task) => {
    commitRef.current();   // one still waiting is deleted now, so only the latest can be cancelled
    setHiddenIds((ids) => [...ids, task.id]);
    pendingRef.current = { id: task.id, title: task.title, timer: window.setTimeout(() => commitRef.current(), UNDO_MS) };
    setPendingDelete({ id: task.id, title: task.title });
  }, []);
  const cancelPending = useCallback(() => {
    const pending = pendingRef.current;
    if (!pending) return;
    window.clearTimeout(pending.timer);
    pendingRef.current = null;
    setPendingDelete(null);
    setHiddenIds((ids) => ids.filter((id) => id !== pending.id));
  }, []);
  /** ⌘Z on a delete: while the task is still waiting, just don't delete it; once it is gone, bring it back as a new one. Taken back, it deletes again. */
  const deleteUndoStep = useCallback((task: Task): Step => async () => {
    if (pendingRef.current?.id === task.id) {
      cancelPending();
      return () => { startPending(task); return deleteUndoStep(task); };
    }
    return stepsRef.current.addStep(task)();
  }, [cancelPending, startPending]);
  const pendingEntryRef = useRef<UndoEntry | null>(null);
  const deleteTaskWithUndo = useCallback((task: Task) => {
    startPending(task);
    pendingEntryRef.current = pushUndo({ label: tr('Deleted “{title}”', { title: task.title || tr('Untitled') }), undo: deleteUndoStep(task) });
  }, [startPending, deleteUndoStep]);
  /** The bar's "Undo": cancels the delete, and takes it off the pile of what ⌘Z undoes (it has been dealt with). */
  const undoDelete = useCallback(() => {
    cancelPending();
    dropUndo(pendingEntryRef.current);
    pendingEntryRef.current = null;
  }, [cancelPending]);
  // Leaving (signing out, say) with one still waiting: delete it, as was meant.
  useEffect(() => () => commitRef.current(), []);

  return { hiddenIds, pendingDelete, deleteTaskWithUndo, undoDelete };
}
