import React, { useState } from 'react';
import { progressLabel, sprintProgress, sprintTitle, tasksOfSprint } from '@/domain/work/sprints';
import { isOpen } from '@/domain/work/tasks';
import type { Sprint, Task } from '@/domain/work/types';
import type { CloseSprint } from '@/data/useWork';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { ChooseRow, Field, TextArea } from '@/ui/Form';
import { tr } from '@/lib/i18n';

const CARRY = [{ value: 'next', label: tr('To the next sprint') }, { value: 'backlog', label: tr('Back to the backlog') }] as const;

const CloseForm: React.FC<{ sprint: Sprint; tasks: readonly Task[]; onConfirm: (choice: Pick<CloseSprint, 'carry' | 'learned'>) => Promise<void> }> = ({ sprint, tasks, onConfirm }) => {
  const [carry, setCarry] = useState<CloseSprint['carry']>('next');
  const [learned, setLearned] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const left = tasksOfSprint(tasks, sprint).filter(isOpen);

  const confirm = () => {
    setBusy(true);
    onConfirm({ carry, learned }).catch((e: Error) => { setError(e.message); setBusy(false); });
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="font-mono-main text-[14px] text-ink-mute">{progressLabel(sprintProgress(sprint, tasks))}</p>
      {left.length ? (
        <Field label={tr('Unfinished tasks')}>
          <ul className="flex flex-col gap-1 mb-3 max-h-40 overflow-y-auto">
            {left.map((t) => <li key={t.id} dir="auto" className="font-sans-main text-[16px] leading-relaxed truncate text-start">{t.title || tr('Untitled')}</li>)}
          </ul>
          <ChooseRow options={CARRY} value={carry} onChange={setCarry} />
        </Field>
      ) : <p className="font-mono-main text-[14px]">{tr('Everything in it is finished.')}</p>}
      <Field label={tr('What did you learn?')}><TextArea font="sans" dir="auto" value={learned} maxLength={2000} onChange={(e) => setLearned(e.target.value)} /></Field>
      {error && <p className="font-mono-main text-[12px] text-rust">{error}</p>}
      <div className="flex justify-end pt-2"><Button disabled={busy} onClick={confirm}>{tr('Close sprint')}</Button></div>
    </div>
  );
};

export const CloseSprintModal: React.FC<{
  sprint: Sprint | null;
  tasks: readonly Task[];
  onClose: () => void;
  onConfirm: (sprint: Sprint, choice: Pick<CloseSprint, 'carry' | 'learned'>) => Promise<void>;
}> = ({ sprint, tasks, onClose, onConfirm }) => (
  <AppModal isOpen={sprint !== null} onClose={onClose} title={sprint ? sprintTitle(sprint) : ''}>
    {sprint && <CloseForm sprint={sprint} tasks={tasks} onConfirm={async (choice) => { await onConfirm(sprint, choice); onClose(); }} />}
  </AppModal>
);
