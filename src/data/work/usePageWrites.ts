import { useCallback } from 'react';
import { deleteToTrash } from '@/data/trash';
import { tr } from '@/lib/i18n';
import { collection, doc, setDoc } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { blankPage, descendantsOf, pageTitle } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { NOTES, type Ref } from '@/data/work/contract';

/**
 * Writing pages (Hamed's). They are documents of the notes' collection, so every write stamps `updatedAt` and a deletion leaves a
 * marker, as the changes-only listener needs (data/deltaSync.ts).
 */
export function usePageWrites(pagesRef: Ref<Page[]>) {
  /**
   * Makes a page and gives its id at once, before the server has it: the page it is made from can show it and move to it in the
   * same moment (waiting for the write made the page flicker). Firestore shows the new document to this device straight away.
   */
  const addPage = useCallback((parentId: string | null = null, projectId: string | null = null) => {
    const ref = doc(collection(db, NOTES));
    // A page made inside a shared one is shared the same way: what is inside goes with the page.
    const parent = pagesRef.current.find((p) => p.id === parentId);
    const shared = parent?.guestEmails?.length ? { guests: parent.guests ?? {}, guestEmails: parent.guestEmails } : {};
    void setDoc(ref, { ...blankPage(parentId, projectId), ...shared });
    return ref.id;
  }, [pagesRef]);

  const updatePage = useCallback(async (id: string, patch: Partial<Pick<Page, 'title' | 'icon' | 'markdown' | 'projectId' | 'wide'>>) => {
    await setDoc(doc(db, NOTES, id), { ...patch, updatedAt: new Date().toISOString() }, { merge: true });
  }, []);

  /** Deletes a page and every page inside it, in one go. */
  /** A page goes with the pages inside it; `parent` is the page it sat in, with its block taken out. */
  const removePage = useCallback(async (id: string, parent?: { id: string; markdown: string }) => {
    const page = pagesRef.current.find((p) => p.id === id);
    const name = page ? pageTitle(page) : tr('Untitled');
    await deleteToTrash({
      kind: 'page', name, label: tr('Deleted “{title}”', { title: name }),
      paths: [id, ...descendantsOf(pagesRef.current, id).map((p) => p.id)].map((each) => `${NOTES}/${each}`),
      changes: parent ? [{ path: `${NOTES}/${parent.id}`, patch: { markdown: parent.markdown, updatedAt: new Date().toISOString() } }] : [],
    });
  }, [pagesRef]);

  return { addPage, updatePage, removePage };
}
