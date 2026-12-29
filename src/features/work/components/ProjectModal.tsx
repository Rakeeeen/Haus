import React, { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { DatePicker } from '@/ui/DatePicker';
import { ChooseRow, Field, TextInput } from '@/ui/Form';
import { SelectMenu, SelectMulti } from '@/ui/SelectMenu';
import { PRIORITY_COLOR } from '@/features/work/components/chips';
import { PROJECT_STATUSES } from '@/domain/work/projects';
import { PRIORITIES } from '@/domain/work/tasks';
import type { Invitation } from '@/domain/access';
import { OWNER_KEY } from '@/domain/work/sharing';
import type { Priority, Project, ProjectStatus } from '@/domain/work/types';
import { finishedProjectDraft, projectDraftProblem, signedInGuests, type ProjectDraft, type ProjectEditing } from '@/domain/work/projectDraft';
import { useProjectDraft } from '@/features/work/components/useProjectDraft';
import { tr, byLang, shownName } from '@/lib/i18n';
import { arabicCount, TASK } from '@/domain/arabicCount';
import { ModalActions } from '@/ui/ModalActions';

export type { ProjectDraft, ProjectEditing };

const NEW = '__new__';

/** What deleting takes with it, said in words before the second press. */
const lostLine = (n: number) => (n === 0
  ? tr('Its sprints and notes are deleted with it.')
  : byLang(`${n === 1 ? 'Its task' : `Its ${n} tasks`}, sprints and notes are deleted with it. Tasks in other projects stay.`,
    `${arabicCount(n, TASK)} وسبرنتاته ونوتسه هيتمسحوا معاه. اللي في مشروع تاني بيفضل.`));

/** Making or changing a project. Who it is for (the client) is written to the owner-only record, never to the project. */
export const ProjectModal: React.FC<{
  editing: ProjectEditing | null;
  clients: readonly string[];
  /** The guests Hamed has invited; the ones who have signed in (so have a uid) can be put on a project. */
  guests: readonly Invitation[];
  /** Hamed himself, who can lead a project too. */
  owner: { name: string; photoUrl: string | null };
  /** A project's admin (a guest) changes only its name, status, priority and dates — no client, lead, guests or deleting. */
  limited?: boolean;
  onClose: () => void;
  onSave: (editing: ProjectEditing, draft: ProjectDraft) => Promise<void>;
  onDelete: (project: Project) => Promise<void>;
  /** How many tasks would be deleted with it: said before asking to confirm. */
  tasksLost?: (project: Project) => number;
}> = ({ editing, clients, guests, owner, limited = false, onClose, onSave, onDelete, tasksLost }) => {
  const { draft, set, setLeads, setMembers, restored, startOver, forget } = useProjectDraft(editing, owner, guests);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState('');
  /** Typing the name of a client who is not in the list yet. */
  const [newClient, setNewClient] = useState(false);

  useEffect(() => { setSure(false); setError(''); setNewClient(false); }, [editing]);

  // Who can lead: Hamed and the guests who have signed in. A guest who leads is on the project and runs it.
  const signedIn = signedInGuests(guests);
  const leadOptions = [
    { value: OWNER_KEY, label: shownName(owner.name), photoUrl: owner.photoUrl, withAvatar: true },
    ...signedIn.map((g) => ({ value: g.uid as string, label: g.name || g.email, photoUrl: g.photoUrl, withAvatar: true })),
  ];

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await job(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };

  const save = () => {
    if (!draft || !editing) return;
    const problem = projectDraftProblem(draft);
    if (problem) { setError(problem === 'no-name' ? tr('Give the project a name') : tr('The end is before the start')); return; }
    run(async () => { await onSave(editing, finishedProjectDraft(draft, owner, guests)); forget(); onClose(); });
  };

  return (
    <AppModal isOpen={editing !== null} onClose={onClose} title={editing?.kind === 'edit' ? tr('Project') : tr('New project')}>
      {draft && editing && (
        <div className="flex flex-col gap-5 sm:max-h-[72vh] sm:overflow-y-auto sm:pe-1">
          {restored && (
            <div className="flex items-center justify-between gap-3 rounded-box bg-ink/5 px-4 py-2.5 font-mono-main text-[14px] text-ink-mute">
              <span>{tr('Picked up where you left off.')}</span>
              <Button tone="ghost" size="sm" onClick={startOver}>{tr('Start over')}</Button>
            </div>
          )}
          <Field label={tr('Name')}>
            <TextInput font="sans" dir="auto" autoFocus={editing.kind === 'new'} value={draft.name} onChange={(e) => set('name', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />
          </Field>
          <Field label={tr('Status')}><ChooseRow<ProjectStatus> options={PROJECT_STATUSES} value={draft.status} onChange={(v) => set('status', v)} /></Field>
          <Field label={tr('Priority')}>
            <ChooseRow<Priority | 'none'> options={[...PRIORITIES, { value: 'none', label: tr('None') }]} colors={PRIORITY_COLOR} value={draft.priority ?? 'none'} onChange={(v) => set('priority', v === 'none' ? null : v)} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!limited && <Field label={tr('Client')}>
              <SelectMenu
                ariaLabel={tr('Client')}
                value={newClient ? NEW : draft.client ?? ''}
                onChange={(v) => { if (v === NEW) { setNewClient(true); set('client', null); } else { setNewClient(false); set('client', v || null); } }}
                options={[{ value: '', label: tr('No client') }, ...clients.map((c) => ({ value: c, label: c })), ...(draft.client && !clients.includes(draft.client) && !newClient ? [{ value: draft.client, label: draft.client }] : []), { value: NEW, label: tr('+ New client…') }]}
              />
              {newClient && <TextInput font="sans" dir="auto" autoFocus className="mt-2" value={draft.client ?? ''} onChange={(e) => set('client', e.target.value || null)} placeholder={tr('The new client\'s name')} />}
            </Field>}
            {!limited && <Field label={tr('Lead')}>
              <SelectMulti ariaLabel={tr('Lead')} empty={tr('No lead')} values={draft.leads} onChange={setLeads} options={leadOptions} />
            </Field>}
            <Field label={tr('Start')}><DatePicker flow ariaLabel={tr('Start')} value={draft.date} onChange={(d) => set('date', d)} /></Field>
            <Field label={tr('End')}><DatePicker flow ariaLabel={tr('End')} value={draft.endDate} onChange={(d) => set('endDate', d)} /></Field>
          </div>

          {!limited && <Field label={tr('Guests on this project')}>
            {guests.length === 0 ? (
              <p className="font-mono-main text-[12px] text-ink-mute">{tr('Invite someone from the Guests list on Home first.')}</p>
            ) : (
              <div className="flex flex-col gap-3">
                <SelectMulti
                  ariaLabel={tr('Guests on this project')}
                  empty={tr('Nobody')}
                  values={draft.memberUids}
                  onChange={setMembers}
                  options={signedIn.map((g) => ({ value: g.uid as string, label: g.name || g.email, photoUrl: g.photoUrl, withAvatar: true }))}
                />
                <div className="spring-group flex gap-2">
                  <Button size="sm" tone={draft.guestsSeeAll ? 'outline' : 'ink'} onClick={() => set('guestsSeeAll', false)}>{tr('Only their own tasks')}</Button>
                  <Button size="sm" tone={draft.guestsSeeAll ? 'ink' : 'outline'} onClick={() => set('guestsSeeAll', true)}>{tr('Everyone\'s tasks')}</Button>
                </div>
              </div>
            )}
          </Field>}
          {sure && editing.kind === 'edit' && (
            <p className="font-mono-main text-[12px] text-rust">{lostLine(tasksLost?.(editing.project) ?? 0)}</p>
          )}
          {error && <p className="font-mono-main text-[12px] text-rust">{error}</p>}
          <ModalActions>
            {editing.kind === 'edit' && !limited && (
              <Button tone="danger" disabled={busy}
                onClick={() => (sure ? run(async () => { await onDelete(editing.project); onClose(); }) : setSure(true))}>
                {sure ? tr('Sure? Delete') : tr('Delete')}
              </Button>
            )}
            <Button disabled={busy} onClick={save}>{editing.kind === 'edit' ? tr('Save') : tr('Add project')}</Button>
          </ModalActions>
        </div>
      )}
    </AppModal>
  );
};
