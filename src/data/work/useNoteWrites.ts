import { deleteToTrash } from '@/data/trash';
import { tr } from '@/lib/i18n';
import { useCallback, useMemo } from 'react';
import { arrayUnion, collection, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { blankNote, canDeleteNote as mayDeleteNote, canEditNote as mayEditNote, canRequestEdit as mayRequestEdit, noteAuthorKey, noteTitle, requestId, type NoteViewer } from '@/domain/work/notes';
import { viewersOfNote } from '@/domain/work/sharing';
import type { Note, NoteEditRequest, Project } from '@/domain/work/types';
import { NOTES, NOTE_REQUESTS, clean, type Ref } from '@/data/work/contract';

type Source = { uid: string | null; guestName: string | null; projectsRef: Ref<Project[]>; notesRef: Ref<Note[]> };

/** Writing notes, and asking for and giving permission to change one. */
export function useNoteWrites({ uid, guestName, projectsRef, notesRef }: Source) {
  const noteViewer = useMemo<NoteViewer>(() => (uid ? { role: 'guest', uid } : { role: 'owner' }), [uid]);
  const canEditNote = useCallback((n: Note) => mayEditNote(n, noteViewer), [noteViewer]);
  const canDeleteNote = useCallback((n: Note) => mayDeleteNote(n, noteViewer), [noteViewer]);
  const canRequestEdit = useCallback((n: Note) => mayRequestEdit(n, noteViewer), [noteViewer]);

  const addNote = useCallback(async (projectId: string | null = null, markdown = '') => {
    const ref = doc(collection(db, NOTES));
    // Whoever makes it is its author; the project's members (or the author alone, with no project) are who can read it.
    const note = blankNote(projectId, uid ? { uid, name: guestName ?? 'Guest' } : null, viewersOfNote(projectId, uid ?? undefined, projectsRef.current));
    await setDoc(ref, clean({ ...note, markdown }));
    return ref.id;
  }, [uid, guestName]);

  const updateNote = useCallback(async (id: string, patch: Partial<Pick<Note, 'title' | 'markdown' | 'projectId' | 'wide'>>) => {
    const body: Record<string, unknown> = { ...patch, updatedAt: new Date().toISOString() };
    if (uid) delete body.projectId;
    else if ('projectId' in patch) {
      // Moving a note changes who reads it, and nobody but its author may keep permission to change it.
      const now = notesRef.current.find((n) => n.id === id);
      body.viewerUids = viewersOfNote(patch.projectId ?? null, now?.authorUid, projectsRef.current);
      body.editorUids = (now?.editorUids ?? []).filter((who) => (body.viewerUids as string[]).includes(who));
    }
    await setDoc(doc(db, NOTES, id), clean(body), { merge: true });
  }, [uid]);

  const removeNote = useCallback(async (id: string, title = '') => {
    const name = title || tr('Untitled');
    await deleteToTrash({ kind: 'note', name, label: tr('Deleted “{title}”', { title: name }), paths: [`${NOTES}/${id}`] });
  }, []);

  const requestEdit = useCallback(async (target: Note) => {
    if (!uid) return;
    await setDoc(doc(db, NOTE_REQUESTS, requestId(target.id, uid)), {
      noteId: target.id, noteTitle: noteTitle(target).slice(0, 300), requesterUid: uid, requesterName: guestName ?? 'Guest',
      authorKey: noteAuthorKey(target), at: new Date().toISOString(),
    });
  }, [uid, guestName]);

  const answerEdit = useCallback(async (request: NoteEditRequest, allow: boolean) => {
    const batch = writeBatch(db);
    if (allow) batch.set(doc(db, NOTES, request.noteId), { editorUids: arrayUnion(request.requesterUid), updatedAt: new Date().toISOString() }, { merge: true });
    batch.delete(doc(db, NOTE_REQUESTS, request.id));
    await batch.commit();
  }, []);

  return { addNote, updateNote, removeNote, canEditNote, canDeleteNote, canRequestEdit, requestEdit, answerEdit };
}
