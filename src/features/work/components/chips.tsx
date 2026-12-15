import { locale } from '@/lib/lang';
import React from 'react';
import { Chip, type ChipTone } from '@/ui/Chip';
import { projectStatusHint, projectStatusLabel } from '@/domain/work/projects';
import { statusLabel } from '@/domain/work/tasks';
import { TASK_TONE } from '@/shared/work/taskTone';
import type { Priority, ProjectStatus, TaskStatus } from '@/domain/work/types';
import { tr } from '@/lib/i18n';

const PROJECT_TONE: Record<ProjectStatus, ChipTone> = { active: 'sepia', planning: 'neutral', maintenance: 'neutral', paused: 'neutral', done: 'neutral' };
const PRIORITY_TONE: Record<Priority, ChipTone> = { high: 'rust', medium: 'neutral', low: 'neutral' };
const PRIORITY_LABEL: Record<Priority, string> = { high: tr('High'), medium: tr('Medium'), low: tr('Low') };

export const TaskStatusChip: React.FC<{ status: TaskStatus }> = ({ status }) => <Chip tone={TASK_TONE[status]}>{statusLabel(status)}</Chip>;
export const ProjectStatusChip: React.FC<{ status: ProjectStatus }> = ({ status }) => (
  <span data-tip={projectStatusHint(status)} className="inline-flex"><Chip tone={PROJECT_TONE[status]}>{projectStatusLabel(status)}</Chip></span>
);
/** The colour a priority wears wherever it is shown or chosen. */
export const PRIORITY_COLOR: Partial<Record<Priority, string>> = {
  // The fill of a button lives on a layer behind its label (--chrome-bg, see global.css), so the colour is set there — for rest and for hover.
  high: '![--chrome-bg:var(--rust)] hover:![--chrome-bg:var(--rust)] !text-white',
};
export const PriorityChip: React.FC<{ priority: Priority | null }> = ({ priority }) =>
  priority ? <Chip tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Chip> : null;

/** "9 Nov" (and the year, when it is not this one) for a "YYYY-MM-DD". */
export function shortDate(key: string | null, now: Date = new Date()): string {
  if (!key) return '';
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(locale(), { day: 'numeric', month: 'short', ...(y !== now.getFullYear() ? { year: 'numeric' } : {}) });
}
