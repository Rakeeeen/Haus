import { useCallback } from 'react';
import { doc, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { withGuest, withoutGuest, type PageRole, type PageShare } from '@/domain/work/pageShare';
import { descendantsOf } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { NOTES, type Ref } from '@/data/work/contract';

/** Hamed's side of sharing a page: the invitations are written onto it and everything inside it, in one go. */
export function usePageShare(pagesRef: Ref<Page[]>) {
  const writeTree = useCallback(async (page: Page, change: (each: Page) => PageShare) => {
    const batch = writeBatch(db);
    const updatedAt = new Date().toISOString();
    // Each page keeps its own other invitations: a page inside may also be shared by itself.
    for (const each of [page, ...descendantsOf(pagesRef.current, page.id)]) {
      const { guests, guestEmails } = change(each);
      // Both fields are replaced whole (an update, not a merge), or someone taken off would stay.
      batch.update(doc(db, NOTES, each.id), { guests, guestEmails, updatedAt });
    }
    await batch.commit();
  }, [pagesRef]);

  // No e-mail goes out: Hamed sends the page's link himself (the "copy link" button).
  const sharePage = useCallback(async (page: Page, email: string, role: PageRole) => {
    const address = email.trim().toLowerCase();
    await writeTree(page, (each) => withGuest(each, address, role));
  }, [writeTree]);

  const unsharePage = useCallback(async (page: Page, email: string) => {
    await writeTree(page, (each) => withoutGuest(each, email));
  }, [writeTree]);

  return { sharePage, unsharePage };
}
