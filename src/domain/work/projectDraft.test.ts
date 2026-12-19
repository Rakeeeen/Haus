import { describe, expect, it } from 'vitest';
import type { Invitation } from '@/domain/access';
import { finishedProjectDraft, projectDraftOf, projectDraftProblem, withLeads, withMembers } from '@/domain/work/projectDraft';
import { OWNER_KEY } from '@/domain/work/sharing';
import type { Project } from '@/domain/work/types';

const owner = { name: 'Hamed', photoUrl: null };
const guests = [{ uid: 'u1', name: 'Nour', email: 'n@example.com' }, { uid: 'u2', name: '', email: 'o@example.com', active: false }] as Invitation[];
const blank = projectDraftOf({ kind: 'new', client: null }, owner, guests);

describe('a project draft', () => {
  it('starts as an active project Hamed leads', () => {
    expect(blank).toMatchObject({ status: 'active', leads: [OWNER_KEY], lead: 'Hamed', memberUids: [] });
  });

  it('reads an older project\'s lead: the people it names, and the names it does not know', () => {
    const project = { name: 'p', lead: 'Hamed, Nour, Someone' } as Project;
    expect(projectDraftOf({ kind: 'edit', project, client: null }, owner, guests)).toMatchObject({ leads: [OWNER_KEY, 'u1'], leadExtra: ['Someone'] });
  });

  it('puts a guest who leads on the project, and keeps them on it', () => {
    const led = withLeads(blank, [OWNER_KEY, 'u1']);
    expect(led).toMatchObject({ adminUids: ['u1'], memberUids: ['u1'] });
    expect(withMembers(led, []).memberUids).toEqual(['u1']);
  });

  it('needs a name and an end that is not before its start', () => {
    expect(projectDraftProblem(blank)).toBe('no-name');
    expect(projectDraftProblem({ ...blank, name: 'a', date: '2026-02-02', endDate: '2026-02-01' })).toBe('ends-before-start');
    expect(projectDraftProblem({ ...blank, name: 'a' })).toBeNull();
  });

  it('is saved with its leads\' names and its members\' profiles', () => {
    const saved = finishedProjectDraft({ ...withLeads(blank, [OWNER_KEY, 'u1']), name: ' p ', leadExtra: ['Old'] }, owner, guests);
    expect(saved).toMatchObject({ name: 'p', lead: 'Hamed, Nour, Old', adminUids: ['u1'] });
    expect(Object.keys(saved.memberProfiles ?? {})).toEqual([OWNER_KEY, 'u1']);
  });
});
