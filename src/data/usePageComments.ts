import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteToTrash } from '@/data/trash';
import { tr } from '@/lib/i18n';
import { collection, doc, FirestoreError, onSnapshot, orderBy, query, runTransaction, setDoc } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { metered } from '@/data/readMeter';
import type { CommentAnchor } from '@/domain/work/commentAnchor';
import type { PageComment } from '@/domain/work/pageShare';

/** Who is writing: their name and picture as their Google account gives them. */
export interface CommentAuthor { name: string; email: string; photoUrl?: string | null }

/** Set once the rules turn a picture down (not published yet), so it isn't offered again until the page is opened afresh. */
let picturesRefused = false;

/** How many times a refused or broken listener is opened again before it is left alone. */
const RETRIES = 5;

/** A page's comments, oldest first, live while the page is open: Hamed's and the invited people's alike. */
export function usePageComments(pageId: string) {
  const [comments, setComments] = useState<PageComment[]>([]);
  const [attempt, setAttempt] = useState(0);
  const broken = useRef(false);

  useEffect(() => {
    let again: number | undefined;
    broken.current = false;
    const stop = onSnapshot(
      query(collection(db, 'work_notes', pageId, 'comments'), orderBy('at')),
      metered('work_notes/{id}/comments', (snap) => setComments(snap.docs.map((d) => ({ ...(d.data() as Omit<PageComment, 'id'>), id: d.id })))),
      // A listener that failed is over for good: without opening it again, new comments would only show on the next visit.
      (error) => {
        console.warn('Could not listen to the comments:', error.message);
        broken.current = true;
        if (attempt < RETRIES) again = window.setTimeout(() => setAttempt(attempt + 1), 3000 * (attempt + 1));
      },
    );
    return () => { stop(); window.clearTimeout(again); };
  }, [pageId, attempt]);

  const add = useCallback(async ({ name, email, photoUrl }: CommentAuthor, text: string, { quote, prefix }: CommentAnchor) => {
    if (!text.trim()) return;
    const body = { author: name, authorEmail: email.toLowerCase(), text: text.trim(), at: new Date().toISOString(), quote, prefix };
    const ref = doc(collection(db, 'work_notes', pageId, 'comments'));
    // With a picture, the server is asked first (a transaction shows nothing until it is taken): a plain write would appear,
    // vanish when refused and appear again without it, and the page would jump. The picture is dropped rather than the comment.
    const withPicture = !!photoUrl && !picturesRefused && await runTransaction(db, async (t) => { t.set(ref, { ...body, photoUrl }); })
      .then(() => true, (error: FirestoreError) => { picturesRefused = error.code === 'permission-denied'; return false; });
    if (!withPicture) await setDoc(ref, body);
    if (broken.current) setAttempt((n) => n + 1);
  }, [pageId]);

  const remove = useCallback(async (id: string) => {
    const name = comments.find((c) => c.id === id)?.text.slice(0, 60) ?? '';
    await deleteToTrash({ kind: 'comment', name, label: tr('Deleted a comment'), paths: [`work_notes/${pageId}/comments/${id}`] });
  }, [pageId, comments]);

  return { comments, add, remove };
}
