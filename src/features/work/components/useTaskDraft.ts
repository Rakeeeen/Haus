import { useEffect, useState } from 'react';
import { taskDraftOf, type TaskDraft, type TaskEditing } from '@/domain/work/taskDraft';
import { clearDraft, loadDraft, saveDraft } from '@/lib/draftMemory';

const DRAFT_KEY = 'work_task_draft';

/**
 * The task editor's form, started afresh each time it opens. A new task closed by accident (Escape, a click beside it)
 * comes back as it was left, for a few minutes (`restored`).
 */
export function useTaskDraft(editing: TaskEditing | null) {
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [restored, setRestored] = useState(false);
  /** The block of the day chosen here ('' for none), or null while the field has not been touched. */
  const [block, setBlock] = useState<string | null>(null);

  useEffect(() => {
    const fresh = editing ? taskDraftOf(editing) : null;
    const saved = editing?.kind === 'new' ? loadDraft<TaskDraft>(DRAFT_KEY) : null;
    const keep = !!saved && !!(saved.title.trim() || saved.description.trim());
    setDraft(fresh && keep && saved ? { ...fresh, ...saved } : fresh);
    setRestored(keep);
    setBlock(null);
  }, [editing]);

  // Remembered as it is typed (a new task only).
  useEffect(() => {
    if (editing?.kind === 'new' && draft && (draft.title.trim() || draft.description.trim())) saveDraft(DRAFT_KEY, draft);
  }, [draft, editing]);

  const set = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const forget = () => clearDraft(DRAFT_KEY);
  const startOver = () => {
    forget();
    setRestored(false);
    setDraft(editing ? taskDraftOf(editing) : null);
  };

  return { draft, set, restored, startOver, forget, block, setBlock };
}
