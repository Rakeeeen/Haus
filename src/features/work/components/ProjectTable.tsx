import React from 'react';
import { countTasks, groupProjects, progressOf } from '@/domain/work/projects';
import { AutoHeight } from '@/ui/AutoHeight';
import { ProgressBar } from '@/ui/ProgressBar';
import { PriorityChip, ProjectStatusChip, shortDate } from '@/features/work/components/chips';
import type { ProjectViewProps } from '@/features/work/components/projectViewTypes';
import { tr, shownName } from '@/lib/i18n';
import { EmptyLine } from '@/ui/EmptyLine';

/** The projects as rows, grouped by status, each with its progress. */
/** A wide screen's columns, said once for the head and each row. */
const COLUMNS = 'md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_88px_80px_minmax(0,150px)_44px]';

export const ProjectTable: React.FC<ProjectViewProps> = ({ projects, tasksOf, clientOf, onOpen }) => {
  const groups = groupProjects(projects, 'status', clientOf);
  if (groups.length === 0) return <EmptyLine>{tr('No projects here.')}</EmptyLine>;
  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <div key={group.key}>
          <div className="flex items-center gap-3 mb-2.5">
            <ProjectStatusChip status={group.projects[0].status} />
            <span className="font-mono-main text-[12px] text-ink-mute tabular-nums">{group.projects.length}</span>
          </div>
          <AutoHeight>
          <div className="card !p-0 overflow-hidden">
            <div className={`hidden md:grid ${COLUMNS} gap-4 px-5 py-3 border-b border-ink/10 font-mono-main text-[12px] uppercase tracking-[0.2em] text-ink-mute`}>
              <span>{tr('Project')}</span><span>{tr('Client')}</span><span>{tr('Lead')}</span><span>{tr('Date')}</span><span>{tr('Priority')}</span><span>{tr('Progress')}</span><span className="text-end">{tr('Open')}</span>
            </div>
            {group.projects.map((project) => {
              const tasks = tasksOf(project.id);
              return (
                <div key={project.id} onClick={() => onOpen(project.id)}
                  // audit-disable-line class-soup — a one-off: used here only
                  className={`grid grid-cols-[minmax(0,1fr)] ${COLUMNS} items-center gap-x-4 gap-y-2 px-5 py-3.5 border-b border-ink/6 last:border-b-0 cursor-pointer hover:bg-ink/4 transition-colors`}>
                  <span dir="auto" className="font-sans-main text-[16px] font-bold leading-relaxed truncate max-sm:whitespace-normal max-sm:break-words text-start">{project.name}</span>
                  <span dir="auto" className="hidden md:block font-mono-main text-[12px] leading-relaxed text-ink-mute truncate text-start">{clientOf(project.id) ?? '—'}</span>
                  <span dir="auto" className="hidden md:block font-mono-main text-[12px] leading-relaxed text-ink-mute truncate text-start">{shownName(project.lead ?? '—')}</span>
                  <span className="hidden md:block font-mono-main text-[12px] uppercase tracking-wider text-ink-mute">{shortDate(project.date) || '—'}</span>
                  <span className="hidden md:block"><PriorityChip priority={project.priority} /></span>
                  <ProgressBar value={progressOf(tasks)} showValue />
                  <span className="hidden md:block text-end font-mono-main text-[12px] text-ink-mute tabular-nums">{countTasks(tasks).open}</span>
                </div>
              );
            })}
          </div>
          </AutoHeight>
        </div>
      ))}
    </div>
  );
};
