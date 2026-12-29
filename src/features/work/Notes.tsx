import React, { useEffect, useMemo, useState } from 'react';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import { usePreference } from '@/data/usePreference';
import { oneOf } from '@/lib/useStoredState';
import { groupNotesByProject, noteAuthorKey, noteTitle, notePreview, searchNotes, sortNotes } from '@/domain/work/notes';
import type { Note } from '@/domain/work/types';
import { AutoHeight } from '@/ui/AutoHeight';
import { Button } from '@/ui/Button';
import { SearchField } from '@/ui/SearchField';
import { IconPlus as Plus } from '@/ui/icons';
import { Tabs } from '@/ui/Tabs';
import { shortDate } from '@/features/work/components/chips';
import { WorkLoading } from '@/features/work/components/WorkLoading';
import { WorkShell } from '@/features/work/components/WorkShell';
import { NoteRequests } from '@/features/work/components/NoteRequests';
import { QuickNote } from '@/features/work/components/QuickNote';
import { byLang, tr } from '@/lib/i18n';
import { EmptyLine } from '@/ui/EmptyLine';
import { SectionRule } from '@/ui/SectionRule';

type View = 'recent' | 'projects';

/** A note as a row of a list: its title, the start of its text, and when it was last edited. */
export const NoteRow: React.FC<{ note: Note; projectName: string | null; onOpen: () => void }> = ({ note, projectName, onOpen }) => {
  const { me, canEditNote } = useWork();
  // Whose it is, when it is not yours; and that you can only read it.
  const byOther = noteAuthorKey(note) !== me;
  return (
  <div onClick={onOpen} className="px-5 py-4 border-b border-ink/6 last:border-b-0 cursor-pointer hover:bg-ink/4 transition-colors">
    <div className="flex items-baseline justify-between gap-4">
      <span dir="auto" className="font-sans-main text-[16px] font-bold leading-relaxed text-start truncate max-sm:whitespace-normal max-sm:break-words">{noteTitle(note)}</span>
      <span className="font-mono-main text-[12px] uppercase tracking-wider text-ink-mute shrink-0">{shortDate(note.updatedAt.slice(0, 10))}</span>
    </div>
    <p dir="auto" className="font-mono-main text-[14px] text-ink-mute mt-1 line-clamp-2">{notePreview(note.markdown) || tr('Empty')}</p>
    {(projectName || byOther || !canEditNote(note)) && (
      <p dir="auto" className="font-mono-main text-[12px] uppercase tracking-wider text-ink-mute mt-1.5">
        {[projectName, byOther ? `${tr('by {name}', { name: note.authorName ?? byLang('Hamed', 'حامد') })}` : null, canEditNote(note) ? null : tr('view only')].filter(Boolean).join(' · ')}
      </p>
    )}
  </div>
  );
};

export const Notes: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => {
  const { notes, projects, ready, notesReady, loadNotes, addNote } = useWork();
  useEffect(() => { loadNotes?.(); }, [loadNotes]);
  const [view, setView] = usePreference<View>('work_notes_view', 'recent', oneOf<View>(['recent', 'projects']));
  const [query, setQuery] = useState('');

  useEffect(() => { document.title = `${NAME} — ${tr('Notes')}`; }, []);

  const names = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);
  const projectName = (id: string | null) => (id ? names.get(id) ?? null : null);
  const found = searchNotes(notes, query);

  const create = async () => navigate(`work/notes/${await addNote()}`);

  return (
    <WorkShell
      navigate={navigate}
      crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('Notes') }]}
      title={tr('Notes')}
      actions={<Button onClick={create}><Plus size={16} />{tr('New note')}</Button>}
    >
      <QuickNote onSave={(text) => { void addNote(null, text); }} />
      <Tabs options={[{ value: 'recent', label: tr('Recent') }, { value: 'projects', label: tr('By project') }]} value={view} onChange={setView} layoutId="work-notes-view" ruled />
      <div><SearchField value={query} onChange={setQuery} label={tr('Search notes')} placeholder={tr('Search notes')} /></div>
      <SectionRule />
      <NoteRequests />

      {!(ready && notesReady) ? (
        <WorkLoading />
      ) : found.length === 0 ? (
        <EmptyLine>{notes.length === 0 ? tr('No notes yet.') : tr('Nothing found.')}</EmptyLine>
      ) : view === 'recent' ? (
        <AutoHeight>
          <div className="card !p-0 overflow-hidden">
            {sortNotes(found).map((note) => <NoteRow key={note.id} note={note} projectName={projectName(note.projectId)} onOpen={() => navigate(`work/notes/${note.id}`)} />)}
          </div>
        </AutoHeight>
      ) : (
        <div className="flex flex-col gap-6">
          {groupNotesByProject(found, (id) => names.get(id) ?? null).map((group) => (
            <div key={group.projectId ?? 'none'}>
              <p dir="auto" className="font-mono-main text-[12px] uppercase tracking-[0.2em] font-bold text-ink-mute mb-2.5">{group.label} <span className="text-ink-mute">{group.notes.length}</span></p>
              <AutoHeight>
                <div className="card !p-0 overflow-hidden">
                  {group.notes.map((note) => <NoteRow key={note.id} note={note} projectName={null} onOpen={() => navigate(`work/notes/${note.id}`)} />)}
                </div>
              </AutoHeight>
            </div>
          ))}
        </div>
      )}
    </WorkShell>
  );
};
