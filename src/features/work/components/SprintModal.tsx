import React, { useState } from 'react';
import { sprintEndFor, type SprintFields } from '@/domain/work/sprints';
import { dayKey } from '@/domain/work/tasks';
import type { Sprint } from '@/domain/work/types';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { DatePicker } from '@/ui/DatePicker';
import { Field, TextArea, TextInput } from '@/ui/Form';
import { SelectMenu, type MenuOption } from '@/ui/SelectMenu';
import { tr } from '@/lib/i18n';
import { ModalActions } from '@/ui/ModalActions';

/** A sprint being changed, or a new one (of `projectId` when the screen already knows which). */
export type SprintEditing = { kind: 'edit'; sprint: Sprint } | { kind: 'new'; projectId: string };

const startingFields = (editing: SprintEditing): SprintFields => {
  if (editing.kind === 'edit') {
    const { name, goal, start, end } = editing.sprint;
    return { name, goal, start, end };
  }
  const start = dayKey(new Date());
  return { name: '', goal: '', start, end: sprintEndFor(start) };
};

/** The sprint's own fields: its project (when it is new), name, goal and days. */
const SprintForm: React.FC<{
  editing: SprintEditing;
  projects: readonly MenuOption[];
  onSave: (projectId: string, fields: SprintFields) => Promise<void>;
  onDelete?: (sprint: Sprint) => Promise<void>;
}> = ({ editing, projects, onSave, onDelete }) => {
  const [fields, setFields] = useState(() => startingFields(editing));
  const [projectId, setProjectId] = useState(() => (editing.kind === 'edit' ? editing.sprint.projectId : editing.projectId || projects[0]?.value || ''));
  const [sure, setSure] = useState(false);
  const [error, setError] = useState('');
  const set = <K extends keyof SprintFields>(key: K, value: SprintFields[K]) => setFields((f) => ({ ...f, [key]: value }));

  const save = () => {
    if (fields.end < fields.start) { setError(tr('The end is before the start')); return; }
    onSave(projectId, { ...fields, name: fields.name.trim(), goal: fields.goal.trim() }).catch((e: Error) => setError(e.message));
  };

  return (
    <div className="flex flex-col gap-5">
      {editing.kind === 'new' && <Field label={tr('Project')}><SelectMenu ariaLabel={tr('Project')} value={projectId} onChange={setProjectId} options={projects} /></Field>}
      <Field label={tr('Goal')}><TextArea font="sans" dir="auto" autoFocus value={fields.goal} maxLength={500} onChange={(e) => set('goal', e.target.value)} placeholder={tr('What is this sprint for?')} /></Field>
      <Field label={tr('Name (optional)')}><TextInput font="sans" dir="auto" value={fields.name} maxLength={100} onChange={(e) => set('name', e.target.value)} /></Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={tr('Start')}><DatePicker flow ariaLabel={tr('Start')} allowClear={false} value={fields.start} onChange={(d) => d && set('start', d)} /></Field>
        <Field label={tr('End')}><DatePicker flow ariaLabel={tr('End')} allowClear={false} value={fields.end} onChange={(d) => d && set('end', d)} /></Field>
      </div>
      {error && <p className="font-mono-main text-[12px] text-rust">{error}</p>}
      <ModalActions>
        {editing.kind === 'edit' && onDelete && (
          <Button tone="danger" onClick={() => (sure ? onDelete(editing.sprint).catch((e: Error) => setError(e.message)) : setSure(true))}>
            {sure ? tr('Sure? Delete sprint') : tr('Delete sprint')}
          </Button>
        )}
        <Button disabled={!projectId} onClick={save}>{tr('Save')}</Button>
      </ModalActions>
    </div>
  );
};

export const SprintModal: React.FC<{
  editing: SprintEditing | null;
  projects: readonly MenuOption[];
  onClose: () => void;
  onSave: (projectId: string, fields: SprintFields) => Promise<void>;
  onDelete: (sprint: Sprint) => Promise<void>;
}> = ({ editing, projects, onClose, onSave, onDelete }) => (
  <AppModal isOpen={editing !== null} onClose={onClose} title={editing?.kind === 'edit' ? tr('Sprint') : tr('New sprint')}>
    {editing && (
      <SprintForm editing={editing} projects={projects}
        onSave={async (projectId, fields) => { await onSave(projectId, fields); onClose(); }}
        onDelete={async (sprint) => { await onDelete(sprint); onClose(); }} />
    )}
  </AppModal>
);
