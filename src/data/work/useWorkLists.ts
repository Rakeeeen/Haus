import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, doc, onSnapshot, query, where, writeBatch, type Query } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { metered } from '@/data/readMeter';
import { syncCollection } from '@/data/deltaSync';
import { normalizeNote, staleNoteViewers } from '@/domain/work/notes';
import { isPage, normalizePage } from '@/domain/work/pages';
import { normalizeProject, normalizeTask } from '@/domain/work/sharing';
import { normalizeSprint } from '@/domain/work/sprints';
import type { Note, NoteEditRequest, Page, Project, ProjectPrivate, Sprint, Task } from '@/domain/work/types';
import { NOTES, NOTE_REQUESTS, PRIVATES, PROJECTS, SPRINTS, TASKS, type DocList } from '@/data/work/contract';

/** Everything read from Firestore, kept live: what this person may see, as lists. */
export function useWorkLists(uid: string | null) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [privates, setPrivates] = useState<Record<string, ProjectPrivate>>({});
  const [notes, setNotes] = useState<Note[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [notesWanted, setNotesWanted] = useState(false);
  const [notesReady, setNotesReady] = useState(false);
  const [requestLists, setRequestLists] = useState<{ toAnswer: NoteEditRequest[]; mine: NoteEditRequest[] }>({ toAnswer: [], mine: [] });
  const loadNotes = useCallback(() => setNotesWanted(true), []);
  const [answered, setAnswered] = useState({ projects: false, tasks: false });
  // The mutations below read the latest data without being rebuilt every time it changes.
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const projectsRef = useRef(projects);
  projectsRef.current = projects;
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const sprintsRef = useRef(sprints);
  sprintsRef.current = sprints;
  useEffect(() => {
    const fail = (name: string) => (error: Error) => console.warn(`Could not listen to ${name}:`, error.message);
    const mine = (name: string, field: string): Query => (uid ? query(collection(db, name), where(field, 'array-contains', uid)) : collection(db, name));
    const showProjects = (docs: DocList) => {
      setProjects(docs.map((d) => normalizeProject({ ...(d.data() as Partial<Project>), id: d.id })));
      setAnswered((a) => ({ ...a, projects: true }));
    };
    // Hamed's projects, like his tasks, are read by their changes only; a guest's are the few they are on.
    const stops = [uid
      ? onSnapshot(mine(PROJECTS, 'memberUids'), metered(PROJECTS, (snap) => showProjects(snap.docs)), fail(PROJECTS))
      : syncCollection(PROJECTS, showProjects, fail(PROJECTS))];
    const showTasks = (docs: DocList) => {
      setTasks(docs.map((d) => normalizeTask({ ...(d.data() as Partial<Task>), id: d.id })));
      setAnswered((a) => ({ ...a, tasks: true }));
    };
    // Hamed's tasks are all of them, his biggest list: read by its changes only (data/deltaSync.ts), so a cold start costs what
    // changed, not every task. A guest's are only those they may see, and are listened to whole.
    stops.push(uid
      ? onSnapshot(mine(TASKS, 'viewerUids'), metered(TASKS, (snap) => showTasks(snap.docs)), fail(TASKS))
      : syncCollection(TASKS, showTasks, fail(TASKS)));
    // Sprints are few; Hamed's are read by their changes too, a guest's are those of the projects they are on.
    const showSprints = (docs: DocList) => setSprints(docs.map((d) => normalizeSprint({ ...(d.data() as Partial<Sprint>), id: d.id })));
    stops.push(uid
      ? onSnapshot(mine(SPRINTS, 'viewerUids'), metered(SPRINTS, (snap) => showSprints(snap.docs)), fail(SPRINTS))
      : syncCollection(SPRINTS, showSprints, fail(SPRINTS)));
    // Who each project is for, and the notes, are Hamed's alone.
    if (!uid) {
      stops.push(syncCollection(PRIVATES, (docs) => {
        setPrivates(Object.fromEntries(docs.map((d) => [d.id, { ...(d.data() as Omit<ProjectPrivate, 'id'>), id: d.id }])));
      }, fail(PRIVATES)));
    }
    return () => stops.forEach((stop) => stop());
  }, [uid]);

  // Notes are the heaviest thing to read (whole pages of text), so they are listened to only after a screen that shows them asks.
  useEffect(() => {
    if (!notesWanted) return;
    const show = (docs: DocList) => {
      // Pages live in the same collection (domain/work/pages.ts): one listener reads both, and each goes to its own list.
      const [pageDocs, noteDocs] = [docs.filter((d) => isPage(d.data() as object)), docs.filter((d) => !isPage(d.data() as object))];
      setNotes(noteDocs.map((d) => normalizeNote({ ...(d.data() as Partial<Note>), id: d.id })));
      setPages(pageDocs.map((d) => normalizePage({ ...(d.data() as Partial<Page>), id: d.id })));
      setNotesReady(true);
    };
    const fail = (error: Error) => { console.warn(`Could not listen to ${NOTES}:`, error.message); setNotesReady(true); };
    // A guest's are the notes that list them (their projects' and their own); Hamed's are all of them, read by their changes only, like the tasks.
    return uid
      ? onSnapshot(query(collection(db, NOTES), where('viewerUids', 'array-contains', uid)), metered(NOTES, (snap) => show(snap.docs)), fail)
      : syncCollection(NOTES, show, fail);
  }, [uid, notesWanted]);

  // The requests for permission to change a note: for Hamed all of them; for a guest those they can answer and those they made.
  useEffect(() => {
    if (!notesWanted) return;
    const fail = (error: Error) => console.warn(`Could not listen to ${NOTE_REQUESTS}:`, error.message);
    const read = (docs: DocList) => docs.map((d) => ({ ...(d.data() as Omit<NoteEditRequest, 'id'>), id: d.id }));
    if (!uid) return onSnapshot(collection(db, NOTE_REQUESTS), metered(NOTE_REQUESTS, (snap) => setRequestLists({ toAnswer: read(snap.docs), mine: [] })), fail);
    const stops = [
      onSnapshot(query(collection(db, NOTE_REQUESTS), where('authorKey', '==', uid)), metered(NOTE_REQUESTS, (snap) => setRequestLists((l) => ({ ...l, toAnswer: read(snap.docs) }))), fail),
      onSnapshot(query(collection(db, NOTE_REQUESTS), where('requesterUid', '==', uid)), metered(NOTE_REQUESTS, (snap) => setRequestLists((l) => ({ ...l, mine: read(snap.docs) }))), fail),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid, notesWanted]);

  // Notes written before they were shared, or whose project's members changed, have out-of-date readers: Hamed's app brings them
  // up to date. Not stamped with a new `updatedAt` — nothing about the page changed, so it must not jump to the top of "Recent";
  // the readers are only ever read by the rules, never by a screen.
  useEffect(() => {
    if (uid || !notesReady || !answered.projects) return;
    const batch = writeBatch(db);
    let count = 0;
    for (const project of projects) {
      for (const { id, viewerUids, editorUids } of staleNoteViewers(notes, project)) { batch.set(doc(db, NOTES, id), { viewerUids, editorUids }, { merge: true }); count += 1; }
    }
    if (count > 0) batch.commit().catch((error) => console.warn('Could not update who reads the notes:', error.message));
  }, [uid, notes, notesReady, projects, answered.projects]);

  return { projects, tasks, sprints, privates, notes, pages, pagesRef, notesReady, loadNotes, requestLists, answered, tasksRef, projectsRef, notesRef, sprintsRef };
}
