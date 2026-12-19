import { useMemo } from 'react';
import { byMostOpened } from '@/domain/work/recentProjects';
import type { Project } from '@/domain/work/types';
import { useProjectUse } from '@/features/work/useProjectUse';

/** The projects a page or a note is moved between, in the Tasks page's order (most used first); choosing one counts as using it. */
export function useDocProjects(projects: readonly Project[]): { ordered: Project[]; markUsed: (projectId: string | null) => void } {
  const { use, markUsed } = useProjectUse();
  const ordered = useMemo(() => byMostOpened(projects, use), [projects, use]);
  return { ordered, markUsed: (projectId) => { if (projectId) markUsed(projectId); } };
}
