import { useEffect } from 'react';
import { useLastPage, type LastPage } from '@/data/useLastPage';
import { useWorkOptional } from '@/data/useWork';

/**
 * The page Home's pages strip shows: the last one opened. Until one has been opened since that was kept, the latest edited
 * one stands in. The pages are read once their card is `open`, so the one pressed there is found already here.
 */
export function useHomeLastPage(isOwner: boolean, open: boolean): LastPage | null {
  const [last, , ready] = useLastPage(isOwner);
  const work = useWorkOptional();
  const load = work?.loadNotes;
  const wanted = isOwner && (open || (ready && !last));
  useEffect(() => { if (wanted) load?.(); }, [wanted, load]);
  if (last || !isOwner) return last;
  const [latest] = [...(work?.pages ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return latest ? { id: latest.id, title: latest.title, icon: latest.icon, at: latest.updatedAt } : null;
}
