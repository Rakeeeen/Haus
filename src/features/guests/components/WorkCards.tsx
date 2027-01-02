import React from 'react';
import { countTasks, progressOf, tasksByProject } from '@/domain/work/projects';
import { Lines } from '@/features/guests/components/Lines';
import { Fill, Section } from '@/features/guests/components/Section';
import type { GuestWork } from '@/features/guests/useGuestWork';
import { percent, tr } from '@/lib/i18n';

/** The projects they are on and the notes they see, each opening its own page: two of the page's boxes. */
export const WorkCards: React.FC<{ work: GuestWork; navigate: (to: string) => void }> = ({ work, navigate }) => {
  const byProject = tasksByProject(work.everything);
  return (
    <>
      <Section box title={tr('Projects')}>
        <Fill>
          {work.ready && <Lines empty={tr('No projects here.')} lines={work.projects.map((project) => {
            const mine = byProject.get(project.id) ?? [];
            return {
              key: project.id, title: project.name, note: `${countTasks(mine).open} ${tr('open')}`,
              figure: percent(Math.round(progressOf(mine) * 100)), onOpen: () => navigate(`work/projects/${project.id}`),
            };
          })} />}
        </Fill>
      </Section>
      <Section box title={tr('Notes')}>
        <Fill>
          {work.notesReady && <Lines empty={tr('No notes yet.')} lines={work.notes.map((note) => ({ key: note.id, title: note.title, onOpen: () => navigate(`work/notes/${note.id}`) }))} />}
        </Fill>
      </Section>
    </>
  );
};
