import React from 'react';
import { sprintTitle, sortSprints } from '@/domain/work/sprints';
import type { Project, Sprint } from '@/domain/work/types';
import { Field } from '@/ui/Form';
import { SelectMenu } from '@/ui/SelectMenu';
import { tr } from '@/lib/i18n';

/**
 * Which sprint of its projects a task is in. Nothing when there is none to choose; greyed for someone who doesn't plan that
 * project's sprints.
 */
export const TaskSprintField: React.FC<{
  sprints: readonly Sprint[];
  projects: readonly Project[];
  projectIds: readonly string[];
  value: string | null;
  disabled: boolean;
  canPlan: (projectId: string) => boolean;
  onChange: (sprintId: string | null) => void;
}> = ({ sprints, projects, projectIds, value, disabled, canPlan, onChange }) => {
  const mine = sortSprints(sprints.filter((s) => projectIds.includes(s.projectId) && (s.status !== 'done' || s.id === value)));
  if (!mine.length) return null;
  const label = (s: Sprint) => (projectIds.length > 1 ? `${projects.find((p) => p.id === s.projectId)?.name ?? ''} · ${sprintTitle(s)}` : sprintTitle(s));
  return (
    <Field label={tr('Sprint')}>
      <SelectMenu ariaLabel={tr('Sprint')} disabled={disabled || !mine.some((s) => canPlan(s.projectId))}
        value={mine.some((s) => s.id === value) ? (value as string) : ''}
        onChange={(v) => onChange(v || null)}
        options={[{ value: '', label: tr('No sprint') }, ...mine.filter((s) => canPlan(s.projectId) || s.id === value).map((s) => ({ value: s.id, label: label(s) }))]} />
    </Field>
  );
};
