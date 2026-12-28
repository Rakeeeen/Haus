import { useFirebaseSync } from '@/data/useFirebaseSync';

/** The page Hamed opened last, as it looked then: enough to show on Home without reading the pages themselves. */
export interface LastPage { id: string; title: string; icon: string; at: string }

export const useLastPage = (enabled = true) => useFirebaseSync<LastPage | null>('page_last_opened', null, enabled);
