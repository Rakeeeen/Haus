import { useCallback } from 'react';
import { useWork } from '@/data/useWork';
import type { Page } from '@/domain/work/types';
import { dropPageLink } from '@/features/work/components/pageLinkNode';

/** Deletes a page and the pages inside it, and takes its block out of the page it sat in, so nothing points at what is gone. */
export function useRemovePage(): (page: Page) => Promise<void> {
  const { pages, updatePage, removePage } = useWork();
  return useCallback(async (page: Page) => {
    const parent = pages.find((p) => p.id === page.parentId);
    if (parent) await updatePage(parent.id, { markdown: dropPageLink(parent.markdown, page.id) });
    await removePage(page.id);
  }, [pages, updatePage, removePage]);
}
