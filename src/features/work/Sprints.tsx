import React, { useEffect } from 'react';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import { dayKey } from '@/domain/work/tasks';
import { SprintSection } from '@/features/work/components/SprintSection';
import { useTaskEditor } from '@/features/work/components/useTaskEditor';
import { WorkLoading } from '@/features/work/components/WorkLoading';
import { WorkShell } from '@/features/work/components/WorkShell';
import { useTaskMenu } from '@/shared/work/useTaskMenu';
import { tr } from '@/lib/i18n';

/** Every project's sprints in one place. */
export const Sprints: React.FC<{ navigate: (to: string) => void; author: string; authorPhoto?: string | null }> = ({ navigate, author, authorPhoto = null }) => {
  const work = useWork();
  const editor = useTaskEditor(author, authorPhoto);
  const { onContextMenu, menu } = useTaskMenu(work, (task) => editor.open({ kind: 'edit', task }));
  useEffect(() => { document.title = `${NAME} — ${tr('Sprints')}`; }, []);

  return (
    <WorkShell navigate={navigate} crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Tasks'), to: 'work' }, { label: tr('Sprints') }]} title={tr('Sprints')}>
      {!work.ready ? <WorkLoading /> : (
        <SprintSection actions={{
          personOf: editor.personOf,
          onOpen: (task) => editor.open({ kind: 'edit', task }),
          onNewTask: (sprint) => editor.open({ kind: 'new', defaults: { projectId: sprint.projectId, projectIds: [sprint.projectId], sprintId: sprint.id, date: dayKey(new Date()) } }),
          onContextMenu,
        }} />
      )}
      {editor.modal}
      {menu}
    </WorkShell>
  );
};
