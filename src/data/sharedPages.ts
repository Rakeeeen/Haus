import { useCallback, useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { metered } from '@/data/readMeter';
import { normalizePage } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';

/**
 * An invited person's side: the pages shared with their e-mail, which is all they may read (firestore.rules). `ready` once the
 * server has answered; `failed` when it couldn't be asked, which is not the same as "nothing is shared with you".
 */
export function useSharedPages(email: string | null | undefined) {
  const [pages, setPages] = useState<Page[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const address = email?.toLowerCase() ?? '';

  useEffect(() => {
    if (!address) return;
    return onSnapshot(
      query(collection(db, 'work_notes'), where('guestEmails', 'array-contains', address)),
      metered('work_notes (shared)', (snap) => {
        setPages(snap.docs.map((d) => normalizePage({ ...(d.data() as Partial<Page>), id: d.id })));
        setReady(true);
        setFailed(false);
      }),
      (error) => { console.warn('Could not read the pages shared with you:', error.message); setFailed(true); setReady(true); },
    );
  }, [address]);

  /** An editor's change: the text, the title or the icon. */
  const save = useCallback(async (id: string, patch: Partial<Pick<Page, 'title' | 'markdown' | 'icon'>>) => {
    await updateDoc(doc(db, 'work_notes', id), { ...patch, updatedAt: new Date().toISOString() });
  }, []);

  return { pages, ready, failed, save };
}
