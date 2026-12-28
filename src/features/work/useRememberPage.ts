import { useEffect } from 'react';
import { useLastPage } from '@/data/useLastPage';
import type { Page } from '@/domain/work/types';

/** Keeps the page on screen as the last one opened; its saved name and icon, so typing a title writes nothing here. */
export function useRememberPage(page: Page): void {
  const [, setLast] = useLastPage();
  useEffect(() => {
    setLast({ id: page.id, title: page.title, icon: page.icon, at: new Date().toISOString() });
  }, [page.id, page.title, page.icon, setLast]);
}
