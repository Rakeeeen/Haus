import type { Invitation } from '@/domain/access';
import { OWNER_KEY } from '@/domain/work/sharing';
import type { Priority, Project, ProjectStatus } from '@/domain/work/types';

export type ProjectEditing = { kind: 'edit'; project: Project; client: string | null } | { kind: 'new'; client: string | null };

export interface ProjectDraft {
  name: string;
  status: ProjectStatus;
  priority: Priority | null;
  /** The project's leads as names, joined (what cards and tables show); written from `leads` and `leadExtra` on save. */
  lead: string | null;
  /** Who leads it: Hamed (`OWNER_KEY`) and guests by uid. Every guest here also runs the project (is an admin) and is on it. */
  leads: string[];
  /** Names in an older project's `lead` that match nobody Hamed has invited: kept as they were. */
  leadExtra: string[];
  date: string | null;
  endDate: string | null;
  client: string | null;
  /** The guests on the project, and whether they see everyone's tasks in it. */
  memberUids: string[];
  guestsSeeAll: boolean;
  /** The members who run the project with Hamed: the guests among the leads (each is also in `memberUids`). */
  adminUids: string[];
  /** The names and photos of the members (and Hamed), written onto the project so a guest can name who a task is for. */
  memberProfiles: Project['memberProfiles'];
}

interface Owner { name: string; photoUrl: string | null }

const nameOfGuest = (guest: Invitation) => guest.name || guest.email;

/** The guests who have signed in (so have a uid) and have not been turned off: the ones who can be put on a project. */
export const signedInGuests = (guests: readonly Invitation[]) => guests.filter((g) => !!g.uid && g.active !== false);

/** What the form starts with: the project being changed, or a new one (led by Hamed unless told otherwise). */
export function projectDraftOf(editing: ProjectEditing, owner: Pick<Owner, 'name'>, guests: readonly Invitation[]): ProjectDraft {
  const p = editing.kind === 'edit' ? editing.project : null;
  // The leads: the project's admins, Hamed if his name is in `lead`; a new project is led by Hamed. Other names in an older `lead` are kept as text.
  const named = (p?.lead ?? '').split(',').map((n) => n.trim()).filter(Boolean);
  const knownNames = new Map<string, string>([[owner.name, OWNER_KEY], ...guests.filter((g) => g.uid).map((g) => [nameOfGuest(g), g.uid as string] as const)]);
  const fromNames = named.map((n) => knownNames.get(n)).filter((k): k is string => !!k);
  return {
    name: p?.name ?? '', status: p?.status ?? 'active', priority: p?.priority ?? null,
    lead: p?.lead ?? owner.name, leads: p ? [...new Set([...fromNames, ...(p.adminUids ?? [])])] : [OWNER_KEY],
    leadExtra: named.filter((n) => !knownNames.has(n)), date: p?.date ?? null, endDate: p?.endDate ?? null, client: editing.client,
    memberUids: p?.memberUids ?? [], guestsSeeAll: p?.guestsSeeAll ?? false, adminUids: p?.adminUids ?? [], memberProfiles: p?.memberProfiles ?? {},
  };
}

/** New leads: every guest among them runs the project and is on it. */
export function withLeads(draft: ProjectDraft, leads: string[]): ProjectDraft {
  const guestLeads = leads.filter((k) => k !== OWNER_KEY);
  return { ...draft, leads, adminUids: guestLeads, memberUids: [...new Set([...draft.memberUids, ...guestLeads])] };
}

/** New members: a guest who leads can't be taken off the project without ceasing to lead first. */
export const withMembers = (draft: ProjectDraft, members: string[]): ProjectDraft => (
  { ...draft, memberUids: [...new Set([...members, ...draft.leads.filter((k) => k !== OWNER_KEY)])] }
);

/** Why a draft can't be saved yet, or null when it can. */
export function projectDraftProblem(draft: ProjectDraft): 'no-name' | 'ends-before-start' | null {
  if (!draft.name.trim()) return 'no-name';
  if (draft.date && draft.endDate && draft.endDate < draft.date) return 'ends-before-start';
  return null;
}

/**
 * The draft as it is saved. Who is on the project is written with their names and photos, so a guest (who can't read the
 * guest list) can name them; `lead` is the leads' names, joined.
 */
export function finishedProjectDraft(draft: ProjectDraft, owner: Owner, guests: readonly Invitation[]): ProjectDraft {
  const signedIn = signedInGuests(guests);
  const nameOf = (key: string) => {
    const guest = signedIn.find((g) => g.uid === key);
    return key === OWNER_KEY ? owner.name : guest ? nameOfGuest(guest) : '';
  };
  const memberProfiles = Object.fromEntries([
    [OWNER_KEY, { name: owner.name, photoUrl: owner.photoUrl }],
    ...signedIn.filter((g) => draft.memberUids.includes(g.uid as string)).map((g) => [g.uid as string, { name: nameOfGuest(g), photoUrl: g.photoUrl ?? null }] as const),
  ]);
  return {
    ...draft,
    name: draft.name.trim(),
    lead: [...draft.leads.map(nameOf).filter(Boolean), ...draft.leadExtra].join(', ') || null,
    adminUids: draft.leads.filter((k) => k !== OWNER_KEY && draft.memberUids.includes(k)),
    memberProfiles,
  };
}
