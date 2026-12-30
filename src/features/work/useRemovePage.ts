import { useCallback } from 'react';
import { useWork } from '@/data/useWork';
import type { Page } from '@/domain/work/types';
import { dropPageLink } from '@/domain/work/pages';

/** Deletes a page and the pages inside it, and takes its block out of the page it sat in, so nothing points at what is gone. */
export function useRemovePage(): (page: Page) => Promise<void> {
  const { pages, removePage } = useWork();
  return useCallback(async (page: Page) => {
    const parent = pages.find((p) => p.id === page.parentId);
    await removePage(page.id, parent && { id: parent.id, markdown: dropPageLink(parent.markdown, page.id) });
  }, [pages, removePage]);
}
