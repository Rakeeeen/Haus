import { projectChoices } from '@/domain/work/pages';
import type { MenuItem } from '@/ui/ContextMenu';
import { tr } from '@/lib/i18n';

/** What the "…" menu of a page or a note offers: its project, how wide it is read, and deleting it. */
export function docMenu({ projects, projectId, onProject, wide, onWide, deleteLabel, onDelete }: {
  projects: ReadonlyArray<{ id: string; name: string }>;
  projectId: string | null;
  /** Absent: this person may not move it. */
  onProject?: (projectId: string | null) => void;
  wide: boolean;
  onWide?: (wide: boolean) => void;
  deleteLabel: string;
  /** Absent: this person may not delete it. */
  onDelete?: () => void;
}): MenuItem[] {
  const items: MenuItem[] = [];
  if (onProject) {
    const options = projectChoices(projects).map((choice) => ({ ...choice, active: choice.value === (projectId ?? '') }));
    items.push({ kind: 'submenu', label: tr('Project'), value: options.find((o) => o.active && o.value)?.label, options, onPick: (value) => onProject(value || null) });
  }
  if (onWide) items.push({ kind: 'item', label: tr('Full width'), hint: wide ? '✓' : undefined, onSelect: () => onWide(!wide) });
  if (onDelete) {
    if (items.length) items.push({ kind: 'separator' });
    items.push({ kind: 'item', label: deleteLabel, danger: true, onSelect: onDelete });
  }
  return items;
}
