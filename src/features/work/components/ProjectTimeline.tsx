import React, { useMemo } from 'react';
import { isWorkedOn, monthStarts, progressOf, projectSpan, spreadMonthLabels } from '@/domain/work/projects';
import { addDays, daysBetween, dayKey } from '@/domain/work/tasks';
import { useMediaQuery } from '@/ui/useElementHeight';
import { useWheelToSide } from '@/ui/useWheelToSide';
import type { ProjectViewProps } from '@/features/work/components/projectViewTypes';
import { tr } from '@/lib/i18n';
import { EmptyLine } from '@/ui/EmptyLine';
import { Pressable } from '@/ui/Pressable';

const PX_PER_DAY = 3;
const ROW_HEIGHT = 40;
/** A phone's name column is too narrow for a name on one line, so its rows are tall enough for three. */
const PHONE_ROW_HEIGHT = 64;
const HEADER_HEIGHT = 30;
/** Room under the rows for the "Today" label, so it never sits on a month label above. */
const FOOTER_HEIGHT = 26;
const NAMES_WIDTH = 176;
const PHONE_NAMES_WIDTH = 150;

/**
 * The projects on a time line: a bar from when each started to its last task (and to today while it is being worked on).
 * The names are a fixed column on the left, each in line with its bar, so a name never wanders in the chart whatever
 * language it is in.
 */
export const ProjectTimeline: React.FC<ProjectViewProps> = ({ projects, tasksOf, onOpen }) => {
  const chartRef = useWheelToSide();
  const phone = useMediaQuery('(max-width: 639px)');
  const rowHeight = phone ? PHONE_ROW_HEIGHT : ROW_HEIGHT;
  const namesWidth = phone ? PHONE_NAMES_WIDTH : NAMES_WIDTH;
  const today = dayKey(new Date());
  const rows = useMemo(() => projects
    .map((project) => ({ project, span: projectSpan(project, tasksOf(project.id), today), progress: progressOf(tasksOf(project.id)) }))
    .sort((a, b) => (a.span.from < b.span.from ? -1 : a.span.from > b.span.from ? 1 : 0)),
  [projects, tasksOf, today]);

  if (rows.length === 0) return <EmptyLine>{tr('No projects here.')}</EmptyLine>;

  const from = addDays(rows[0].span.from, -14);
  const to = addDays(rows.reduce((max, r) => (r.span.to > max ? r.span.to : max), today), 60);
  const width = (daysBetween(from, to) + 1) * PX_PER_DAY;
  const x = (day: string) => daysBetween(from, day) * PX_PER_DAY;
  // A label is about 60 px wide; leave out the ones that would overprint their neighbour.
  const months = monthStarts(from, to);
  const labelled = new Set(spreadMonthLabels(months, Math.ceil(70 / PX_PER_DAY)).map((m) => m.key));
  const height = HEADER_HEIGHT + rows.length * rowHeight + FOOTER_HEIGHT;

  return (
    <div ref={chartRef} className="card !p-0 overflow-x-auto">
      <div className="flex" style={{ width: namesWidth + width, height }}>
        <div className="sticky start-0 z-20 shrink-0 bg-paper-dark border-e border-ink/10" style={{ width: namesWidth }}>
          {rows.map(({ project }, i) => (
            <Pressable
              key={project.id}
              type="button"
              onClick={() => onOpen(project.id)}
              dir="auto"
              style={{ position: 'absolute', top: HEADER_HEIGHT + i * rowHeight, height: rowHeight, width: namesWidth }}
              // audit-disable-line class-soup — a one-off: used here only
              className="px-4 text-start font-sans-main text-[14px] max-sm:text-[14px] font-semibold leading-relaxed max-sm:leading-snug max-sm:px-3 truncate max-sm:whitespace-normal max-sm:break-words hover:underline"
            >{project.name}</Pressable>
          ))}
        </div>
        <div className="relative shrink-0" style={{ width }}>
          {months.map((m) => (
            <div key={m.key} className="absolute top-0 bottom-0 border-s border-ink/8" style={{ insetInlineStart: Math.max(0, m.offset * PX_PER_DAY) }}>
              {labelled.has(m.key) && <span className="absolute top-2 start-2 font-mono-main text-[12px] uppercase tracking-widest text-ink-mute whitespace-nowrap">{m.label}</span>}
            </div>
          ))}
          {/* The today line starts under the month labels, so it never cuts through one. */}
          <div className="absolute bottom-0 w-px bg-rust/70 z-10" style={{ insetInlineStart: x(today), top: HEADER_HEIGHT - 6 }}>
            <span className="absolute bottom-1.5 start-1.5 font-mono-main text-[12px] uppercase tracking-widest text-rust">{tr('Today')}</span>
          </div>
          {rows.map(({ project, span, progress }, i) => (
            <div key={project.id} onClick={() => onOpen(project.id)} data-tip={project.name} className="absolute cursor-pointer" style={{ top: HEADER_HEIGHT + i * rowHeight + (rowHeight - 24) / 2, insetInlineStart: x(span.from) }}>
              <div className={`relative h-6 rounded-full overflow-hidden ${isWorkedOn(project) ? 'bg-sepia/25' : 'bg-ink/12'}`} style={{ width: Math.max(PX_PER_DAY * 4, (daysBetween(span.from, span.to) + 1) * PX_PER_DAY) }}>
                <div className="absolute inset-y-0 start-0 bg-sepia/60" style={{ width: `${progress * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
