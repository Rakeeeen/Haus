import React from 'react';
import { useWorkOptional } from '@/data/useWork';
import { madeByOther } from '@/domain/work/projects';
import { OWNER_KEY } from '@/domain/work/sharing';
import type { Project } from '@/domain/work/types';
import { shownName } from '@/lib/i18n';
import { Chip } from '@/ui/Chip';

/** On a project someone else made for themself: their name. Nothing on your own, or on Hamed's. */
export const MakerChip: React.FC<{ project: Project }> = ({ project }) => {
  const name = madeByOther(project, useWorkOptional()?.me ?? OWNER_KEY);
  return name ? <Chip tone="neutral" className="!normal-case !tracking-normal max-w-[140px]"><span dir="auto" className="truncate">{shownName(name)}</span></Chip> : null;
};
