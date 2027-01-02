import { useCallback } from 'react';
import { collection, deleteDoc, doc, getDocs, query, setDoc, where, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { markDeleted } from '@/data/deltaSync';
import { normalizeNote, staleNoteViewers } from '@/domain/work/notes';
import { guestProject } from '@/domain/work/projects';
import { isInProject, OWNER_KEY, staleViewers } from '@/domain/work/sharing';
import { staleSprintViewers } from '@/domain/work/sprints';
import type { Note, Project, Sprint, Task } from '@/domain/work/types';
import { ADMIN_PROJECT_FIELDS, NOTES, PRIVATES, PROJECTS, SPRINTS, TASKS, clean, type NewProject, type Ref } from '@/data/work/contract';

type Source = { uid: string | null; guestName: string | null; tasksRef: Ref<Task[]>; projectsRef: Ref<Project[]>; sprintsRef: Ref<Sprint[]> };

/** Making, changing and sharing projects (removing one: useProjectRemoval). */
export function useProjectWrites({ uid, guestName, tasksRef, projectsRef, sprintsRef }: Source) {
  const addProject = useCallback(async (input: NewProject, client: string | null = null) => {
    const ref = doc(collection(db, PROJECTS));
    const at = new Date().toISOString();
    // A guest makes one for themself alone; a client is Hamed's to write.
    const project: Omit<Project, 'id'> = uid ? guestProject({ uid, name: guestName ?? 'Guest' }, input, at) : {
      status: 'active', priority: null, lead: null, date: null, endDate: null, memberUids: [], guestsSeeAll: false, adminUids: [], memberProfiles: {}, createdAt: at, updatedAt: at, ...input,
    };
    await setDoc(ref, clean(project));
    if (client && !uid) await setDoc(doc(db, PRIVATES, ref.id), { client, updatedAt: at });
    return ref.id;
  }, [uid, guestName]);

  const updateProject = useCallback(async (id: string, patch: Partial<Omit<Project, 'id'>>) => {
    const stamped = { ...patch, updatedAt: new Date().toISOString() };
    // A project's admin changes only what firestore.rules lets them: its name, status, priority and dates.
    const body = uid ? Object.fromEntries(Object.entries(stamped).filter(([k]) => (ADMIN_PROJECT_FIELDS as readonly string[]).includes(k))) : stamped;
    await setDoc(doc(db, PROJECTS, id), clean(body), { merge: true });
  }, [uid]);

  const setSharing = useCallback(async (projectId: string, memberUids: string[], guestsSeeAll: boolean, requestedAdmins: string[] = [], memberProfiles: Project['memberProfiles'] = {}) => {
    const batch = writeBatch(db);
    // An admin is a member; a name is kept only for someone who is on the project (and for Hamed).
    const adminUids = requestedAdmins.filter((who) => memberUids.includes(who));
    const profiles = Object.fromEntries(Object.entries(memberProfiles).filter(([who]) => who === OWNER_KEY || memberUids.includes(who)));
    batch.set(doc(db, PROJECTS, projectId), { memberUids, guestsSeeAll, adminUids, memberProfiles: profiles, updatedAt: new Date().toISOString() }, { merge: true });
    const inProject = tasksRef.current.filter((t) => isInProject(t, projectId));
    const sharingOf = (id: string) => projectsRef.current.find((p) => p.id === id) ?? null;
    for (const { id, viewerUids } of staleViewers(inProject, { id: projectId, memberUids, guestsSeeAll, adminUids }, sharingOf)) {
      // Stamped like every other change to a task, so a device reading the tasks by their changes sees it.
      batch.set(doc(db, TASKS, id), { viewerUids, updatedAt: new Date().toISOString() }, { merge: true });
    }
    // So are its sprints.
    for (const { id, viewerUids } of staleSprintViewers(sprintsRef.current, { id: projectId, memberUids })) {
      batch.set(doc(db, SPRINTS, id), { viewerUids, updatedAt: new Date().toISOString() }, { merge: true });
    }
    // The project's notes are read by its members, so they follow the members too.
    const noteSnap = await getDocs(query(collection(db, NOTES), where('projectId', '==', projectId)));
    const here = noteSnap.docs.map((d) => normalizeNote({ ...(d.data() as Partial<Note>), id: d.id }));
    for (const { id, viewerUids, editorUids } of staleNoteViewers(here, { id: projectId, memberUids })) {
      batch.set(doc(db, NOTES, id), { viewerUids, editorUids, updatedAt: new Date().toISOString() }, { merge: true });
    }
    await batch.commit();
  }, []);

  const setClient = useCallback(async (projectId: string, client: string | null) => {
    // Stamped, and its deletion marked, so a device reading these by their changes only (data/deltaSync.ts) sees it.
    if (client?.trim()) await setDoc(doc(db, PRIVATES, projectId), { client: client.trim(), updatedAt: new Date().toISOString() });
    else { await deleteDoc(doc(db, PRIVATES, projectId)); void markDeleted(PRIVATES, projectId); }
  }, []);

  return { addProject, updateProject, setSharing, setClient };
}
