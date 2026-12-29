import type { PageRole } from '@/domain/work/pageShare';
import { tr } from '@/lib/i18n';

/** What an invited person may do on a page, as it is chosen. */
export const PAGE_ROLES: ReadonlyArray<{ value: PageRole; label: string }> = [
  { value: 'read', label: tr('Can read') }, { value: 'comment', label: tr('Can comment') }, { value: 'edit', label: tr('Can edit') },
];
