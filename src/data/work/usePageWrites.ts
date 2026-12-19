import { useCallback } from 'react';
import { collection, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { markDeleted } from '@/data/deltaSync';
import { blankPage, descendantsOf } from '@/domain/work/pages';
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
    void setDoc(ref, blankPage(parentId, projectId));
    return ref.id;
  }, []);

  const updatePage = useCallback(async (id: string, patch: Partial<Pick<Page, 'title' | 'icon' | 'markdown' | 'projectId' | 'wide'>>) => {
    await setDoc(doc(db, NOTES, id), { ...patch, updatedAt: new Date().toISOString() }, { merge: true });
  }, []);

  /** Deletes a page and every page inside it, in one go. */
  const removePage = useCallback(async (id: string) => {
    const ids = [id, ...descendantsOf(pagesRef.current, id).map((p) => p.id)];
    const batch = writeBatch(db);
    for (const each of ids) batch.delete(doc(db, NOTES, each));
    await batch.commit();
    for (const each of ids) void markDeleted(NOTES, each);
  }, []);

  return { addPage, updatePage, removePage };
}
