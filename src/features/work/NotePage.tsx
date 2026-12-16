import React, { useEffect, useRef, useState } from 'react';
import { useSaveWhenIdle } from '@/features/work/useSaveWhenIdle';
import { useParams } from 'react-router-dom';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import { noteTitle } from '@/domain/work/notes';
import { projectChoices } from '@/domain/work/pages';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { SelectMenu } from '@/ui/Form';
import { IconFolder } from '@/ui/icons';
import { DocFrame } from '@/features/work/components/DocFrame';
import { DocHead, DocProperty } from '@/features/work/components/DocHead';
import { NoteEditor } from '@/features/work/components/NoteEditor';
import { shortDate } from '@/features/work/components/chips';
import { tr } from '@/lib/i18n';

/** One note, as a Notion page: its title, the project it is about, then its text. Every change is saved a moment after it stops. */
export const NotePage: React.FC<{ navigate: (to: string, replace?: boolean) => void }> = ({ navigate }) => {
  const { id } = useParams<{ id: string }>();
  const { role, notes, projects, ready, notesReady, loadNotes, updateNote, removeNote, canEditNote, canDeleteNote, canRequestEdit, myRequests, requestEdit } = useWork();
  useEffect(() => { loadNotes?.(); }, [loadNotes]);
  const note = notes.find((n) => n.id === id) ?? null;

  // What is on screen leads: the page is typed into, then written out, and the copy that comes back is not read again.
  const [title, setTitle] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [asking, setAsking] = useState(false);
  const loaded = useRef<string | null>(null);
  useEffect(() => { document.title = `${NAME} — ${note ? noteTitle(note) : tr('Note')}`; }, [note]);

  useEffect(() => {
    if (note && loaded.current !== note.id) { loaded.current = note.id; setTitle(note.title); }
  }, [note]);

  const { status: saveState, queue } = useSaveWhenIdle<{ title?: string; markdown?: string }>(id, updateNote);

  const editable = note ? canEditNote(note) : false;
  const asked = !!note && myRequests.some((r) => r.noteId === note.id);
  const author = note?.authorName ?? 'Hamed';

  const crumbs = [{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('Notes'), to: 'work/notes' }];

  if (!note) {
    return (
      <DocFrame crumbs={crumbs} navigate={navigate}>
        {ready && notesReady && <p className="font-sans-main text-[16px] text-ink-mute">{tr('There is no such note — it may have been deleted.')}</p>}
      </DocFrame>
    );
  }

  // How it stands: saved, and when it was last touched (and by whom, when that isn't you) — Notion's line at the top.
  const edited = note.updatedAt ? tr('Edited {when}', { when: shortDate(note.updatedAt.slice(0, 10)) }) : null;
  const status = [editable ? (saveState === 'saving' ? tr('Saving…') : tr('Saved')) : null, edited, note.authorName && !editable ? tr('by {name}', { name: note.authorName }) : null]
    .filter(Boolean).join(' · ');

  return (
    <DocFrame
      navigate={navigate}
      crumbs={[...crumbs, { label: noteTitle({ title }) }]}
      status={status}
      actions={canDeleteNote(note) ? [{ kind: 'item', label: tr('Delete note'), danger: true, onSelect: () => setDeleting(true) }] : undefined}
    >
      <DocHead
        title={title}
        editable={editable}
        focusTitle={editable && !note.title && !note.markdown}
        onTitle={(next) => { if (!editable) return; setTitle(next); queue({ title: next }); }}
      >
        <DocProperty label={tr('Project')} Icon={IconFolder}>
          {role === 'owner' ? (
            <SelectMenu quiet ariaLabel={tr('Project')} value={note.projectId ?? ''} onChange={(v) => updateNote(note.id, { projectId: v || null })} options={projectChoices(projects)} />
          ) : (
            <p dir="auto" className="px-2.5 font-sans-main text-[16px]">{projects.find((p) => p.id === note.projectId)?.name ?? tr('No project')}</p>
          )}
        </DocProperty>
      </DocHead>
      {!editable && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-box bg-ink/5 px-4 py-3 mb-6">
          <p dir="auto" className="font-sans-main text-[14px] text-ink-mute">
            {asked ? tr('Waiting for {author} to let you edit this note.', { author }) : tr('You can read this note. {author} wrote it, so changing it needs their permission.', { author })}
          </p>
          {canRequestEdit(note) && !asked && (
            <Button size="sm" disabled={asking} onClick={() => { setAsking(true); requestEdit(note).finally(() => setAsking(false)); }}>{tr('Ask to edit')}</Button>
          )}
        </div>
      )}
      <NoteEditor key={note.id} markdown={note.markdown} editable={editable} onChange={(markdown) => queue({ markdown })} />
      <AppModal
        isOpen={deleting}
        onClose={() => setDeleting(false)}
        title={tr('Delete note')}
        confirm={{ message: tr('Sure? Delete'), confirmText: tr('Delete note'), onConfirm: () => void removeNote(note.id).then(() => navigate('work/notes', true)), variant: 'warning' }}
      />
    </DocFrame>
  );
};
