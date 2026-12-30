import type { PageRole } from '@/domain/work/pageShare';
import type { Note, NoteEditRequest, Page, Project, ProjectPrivate, Sprint, Task, TaskStatus } from '@/domain/work/types';
import type { SprintFields } from '@/domain/work/sprints';

/** The shape of the work data (data/useWork.tsx provides it) and the names the files under data/work share. */
export const PROJECTS = 'work_projects';
export const PRIVATES = 'work_projects_private';
export const TASKS = 'work_tasks';
export const SPRINTS = 'work_sprints';
export const NOTES = 'work_notes';
export const NOTE_REQUESTS = 'note_edit_requests';

/** Firestore refuses `undefined`; a field that is not there is simply left out. */
export const clean = <T extends object>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** The fields a guest may change on a task (firestore.rules allows exactly these). */
export const GUEST_TASK_FIELDS = ['title', 'status', 'priority', 'date', 'endDate', 'description', 'tags', 'doneAt', 'updatedAt'] as const;
/** What a project's admin may change on a task of that project: the same, and who it is for (with who may then see it, and who changed it). */
export const ADMIN_TASK_FIELDS = [...GUEST_TASK_FIELDS, 'assignee', 'assigneeUid', 'assigneeUids', 'viewerUids', 'updatedByUid', 'sprintId'] as const;
/** What a project's admin may change on the project itself (never who is on it). */
export const ADMIN_PROJECT_FIELDS = ['name', 'status', 'priority', 'date', 'endDate', 'updatedAt'] as const;

export type WorkScope = { kind: 'owner' } | { kind: 'guest'; uid: string; name: string };
export type NewTask = Partial<Omit<Task, 'id' | 'no'>> & { title: string };
export type NewProject = Partial<Omit<Project, 'id'>> & { name: string };

export interface WorkContextType {
  role: WorkScope['kind'];
  /** A guest's own uid (null for Hamed). */
  guestUid: string | null;
  /** How this person stands in a task's `assigneeUids`: `OWNER_KEY` for Hamed, the uid for a guest. */
  me: string;
  projects: Project[];
  tasks: Task[];
  /** Every sprint this person may see: all for Hamed, those of a guest's projects. */
  sprints: Sprint[];
  /** Who each project is for — Hamed's only. */
  privates: Record<string, ProjectPrivate>;
  /** Notes: all of them for Hamed; for a guest those of their projects and their own. Read from Firestore only once a screen asks (`loadNotes`): a page that does not show notes never pays for them. */
  notes: Note[];
  /** The notes have arrived (always false until `loadNotes` is called). */
  notesReady: boolean;
  /** Hamed's pages (domain/work/pages.ts): read with the notes (`loadNotes`, `notesReady`), never a guest's. */
  pages: Page[];
  /** Starts reading the notes (idempotent; they stay live for the rest of the visit). */
  loadNotes: () => void;
  /** The first answer from Firestore has arrived (before it, lists are empty rather than missing). */
  ready: boolean;
  /** May this person change this task? Hamed any; a guest the ones that are theirs, and any of a project they run. */
  canEditTask: (task: Task) => boolean;
  /** May this person delete it? Hamed any; a guest the ones they made, and any of a project they run. */
  canDeleteTask: (task: Task) => boolean;
  /** Does this guest run the project (are they one of its admins)? Always false for Hamed's own screens — he can do everything. */
  isProjectAdmin: (projectId: string | null | undefined) => boolean;
  /** `record: false` leaves it out of what ⌘Z can undo (for what an undo itself does). */
  addTask: (input: NewTask, options?: { record?: boolean }) => Promise<string>;
  updateTask: (id: string, patch: Partial<Omit<Task, 'id'>>, options?: { record?: boolean }) => Promise<void>;
  /** Moves a task to a status (when the person may change it), stamping when it was finished or reopened. */
  setTaskStatus: (task: Task, status: TaskStatus) => Promise<void>;
  /** A focus session started on this task: a waiting one moves to Doing. Gives where it was, when it moved. */
  startTask: (id: string) => Promise<TaskStatus | null>;
  /** The session ended with the task unfinished: back to where the timer took it from. */
  stopTask: (id: string, from: TaskStatus) => Promise<void>;
  /** The tick: finishes an open task, reopens a finished one. */
  toggleTaskDone: (task: Task) => Promise<void>;
  removeTask: (id: string, options?: { record?: boolean; remember?: boolean }) => Promise<void>;
  /**
   * Deleting with a way back: the task leaves every list at once, and is really deleted `UNDO_MS` later unless `undoDelete` is
   * called first. (A swipe is quick and can be wrong; the delete button's own confirmation stays as it was.)
   */
  deleteTaskWithUndo: (task: Task) => void;
  undoDelete: () => void;
  /** The task waiting to be deleted for real — what the "Undo" bar offers to bring back. */
  pendingDelete: { id: string; title: string } | null;
  addProject: (input: NewProject, client?: string | null) => Promise<string>;
  updateProject: (id: string, patch: Partial<Omit<Project, 'id'>>) => Promise<void>;
  /** Who is on a project, and whether they see every task of it: also brings each task's viewers up to date. */
  setSharing: (projectId: string, memberUids: string[], guestsSeeAll: boolean, adminUids?: string[], memberProfiles?: Project['memberProfiles']) => Promise<void>;
  setClient: (projectId: string, client: string | null) => Promise<void>;
  /** Removes the project with the tasks only it has, its sprints, notes and client record; ⌘Z puts it all back. Hamed's alone. */
  removeProject: (id: string) => Promise<void>;
  /** May this person plan this project's sprints? Hamed any; a guest the projects they run. */
  canPlanSprints: (projectId: string) => boolean;
  addSprint: (projectId: string, fields: SprintFields) => Promise<string>;
  updateSprint: (id: string, fields: Partial<SprintFields>) => Promise<void>;
  /** Starts a planned sprint, unless another of its project is running. */
  startSprint: (sprint: Sprint) => Promise<void>;
  /** Closes it: what is unfinished moves to the next sprint (made if there is none) or back to the backlog. */
  closeSprint: (sprint: Sprint, options: CloseSprint) => Promise<void>;
  /** Removes the sprint; its tasks stay, in none. */
  removeSprint: (sprint: Sprint) => Promise<void>;
  addNote: (projectId?: string | null, markdown?: string) => Promise<string>;
  /** A guest changes only the text and title (a note's project is Hamed's to move). */
  updateNote: (id: string, patch: Partial<Pick<Note, 'title' | 'markdown' | 'projectId' | 'wide'>>) => Promise<void>;
  removeNote: (id: string, title?: string) => Promise<void>;
  /** A new empty page inside `parentId` (null: at the top); resolves to its id. */
  /** Makes a page (inside `parentId`, about `projectId`) and gives its id at once; the write goes on in the background. */
  addPage: (parentId?: string | null, projectId?: string | null) => string;
  updatePage: (id: string, patch: Partial<Pick<Page, 'title' | 'icon' | 'markdown' | 'projectId' | 'wide'>>) => Promise<void>;
  /** Deletes the page and every page inside it. */
  removePage: (id: string, parent?: { id: string; markdown: string }) => Promise<void>;
  /** Invites an e-mail to a page and everything inside it, or changes what they may do there. */
  sharePage: (page: Page, email: string, role: PageRole) => Promise<void>;
  unsharePage: (page: Page, email: string) => Promise<void>;
  /** Hamed any note; a guest the ones they wrote and the ones they were given permission for. */
  canEditNote: (note: Note) => boolean;
  /** Hamed any note; a guest only their own. */
  canDeleteNote: (note: Note) => boolean;
  /** A guest who can read a note but not change it may ask. */
  canRequestEdit: (note: Note) => boolean;
  /** Requests for permission this person can answer (all of them for Hamed). */
  requestsToAnswer: NoteEditRequest[];
  /** The requests this guest has made and that are still waiting. */
  myRequests: NoteEditRequest[];
  requestEdit: (note: Note) => Promise<void>;
  /** Answers a request: yes puts the guest among the note's editors; either way the request is taken away. */
  answerEdit: (request: NoteEditRequest, allow: boolean) => Promise<void>;
}

export interface CloseSprint {
  carry: 'next' | 'backlog';
  /** "What did you learn?" */
  learned: string;
  /** The focus spent on the sprint, by whoever closes it. */
  minutes: number;
}

/** How long a swiped-away task can still be brought back. */
export const UNDO_MS = 6000;

export type DocList = ReadonlyArray<{ id: string; data: () => unknown }>;
export type Ref<T> = { readonly current: T };

/** The sharing of each of the projects a task is in (the ones that exist), for working out who may see it. */
export const projectsIn = (all: Project[], ids: readonly string[]) => ids.map((id) => all.find((p) => p.id === id)).filter((p): p is Project => !!p);
