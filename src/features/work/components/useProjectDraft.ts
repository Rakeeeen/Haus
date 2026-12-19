import { useEffect, useState } from 'react';
import type { Invitation } from '@/domain/access';
import { projectDraftOf, withLeads, withMembers, type ProjectDraft, type ProjectEditing } from '@/domain/work/projectDraft';
import { clearDraft, loadDraft, saveDraft } from '@/lib/draftMemory';

const DRAFT_KEY = 'work_project_draft';

/** The project form, started afresh each time it opens; a new project closed by accident comes back for a few minutes. */
export function useProjectDraft(editing: ProjectEditing | null, owner: { name: string }, guests: readonly Invitation[]) {
  const [draft, setDraft] = useState<ProjectDraft | null>(null);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    if (!editing) { setDraft(null); return; }
    const fresh = projectDraftOf(editing, owner, guests);
    const saved = editing.kind === 'new' ? loadDraft<ProjectDraft>(DRAFT_KEY) : null;
    const keep = !!saved && !!saved.name.trim();
    setDraft(keep ? { ...fresh, ...saved } : fresh);
    setRestored(keep);
  }, [editing]);

  // Remembered as it is typed (a new project only).
  useEffect(() => {
    if (editing?.kind === 'new' && draft && (draft.name.trim() || draft.client)) saveDraft(DRAFT_KEY, draft);
  }, [draft, editing]);

  const set = <K extends keyof ProjectDraft>(key: K, value: ProjectDraft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const setLeads = (leads: string[]) => setDraft((d) => (d ? withLeads(d, leads) : d));
  const setMembers = (members: string[]) => setDraft((d) => (d ? withMembers(d, members) : d));
  const forget = () => clearDraft(DRAFT_KEY);
  const startOver = () => {
    forget();
    setRestored(false);
    setDraft(editing ? projectDraftOf(editing, owner, guests) : null);
  };

  return { draft, set, setLeads, setMembers, restored, startOver, forget };
}
