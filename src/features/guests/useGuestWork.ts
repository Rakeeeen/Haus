import { useEffect, useMemo } from 'react';
import { useWork } from '@/data/useWork';
import { guestTasks } from '@/domain/guests/tasks';
import { noteTitle, sortNotes } from '@/domain/work/notes';
import { dayKey } from '@/domain/work/tasks';

/** A guest's part of the work, live: their tasks, the projects they are on, the notes they see. */
export function useGuestWork(uid: string, time: Record<string, unknown>) {
  const { tasks, projects, notes, loadNotes, ready, notesReady } = useWork();
  useEffect(() => { loadNotes?.(); }, [loadNotes]);
  const today = dayKey(new Date());
  const theirs = useMemo(() => guestTasks(tasks, uid, today, time), [tasks, uid, today, time]);
  return {
    ...theirs,
    everything: tasks,
    ready,
    notesReady,
    projects: projects.filter((p) => p.memberUids.includes(uid)),
    notes: sortNotes(notes.filter((n) => n.authorUid === uid || n.viewerUids.includes(uid))).map((n) => ({ ...n, title: noteTitle(n) })),
  };
}

export type GuestWork = ReturnType<typeof useGuestWork>;
