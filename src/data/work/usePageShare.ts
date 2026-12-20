import { useCallback } from 'react';
import { deleteDoc, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { withGuest, withoutGuest, type PageRole, type PageShare } from '@/domain/work/pageShare';
import { descendantsOf } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { NOTES, type Ref } from '@/data/work/contract';

/** What the bot reads to e-mail an invitation (backend/src/features/mailNotifications.js). */
const INVITES = 'page_invites';
const inviteId = (pageId: string, email: string) => `${pageId}_${email}`;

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

  const sharePage = useCallback(async (page: Page, email: string, role: PageRole) => {
    const address = email.trim().toLowerCase();
    const isNew = !page.guests?.[address];
    await writeTree(page, (each) => withGuest(each, address, role));
    if (!isNew) return;
    await setDoc(doc(db, INVITES, inviteId(page.id, address)), { email: address, pageId: page.id, title: page.title, role, at: new Date().toISOString() })
      .catch((error) => console.warn('Could not queue the invitation e-mail:', error));
  }, [writeTree]);

  const unsharePage = useCallback(async (page: Page, email: string) => {
    await writeTree(page, (each) => withoutGuest(each, email));
    await deleteDoc(doc(db, INVITES, inviteId(page.id, email.toLowerCase()))).catch(() => {});
  }, [writeTree]);

  return { sharePage, unsharePage };
}
