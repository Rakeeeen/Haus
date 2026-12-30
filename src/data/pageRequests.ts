import { useCallback, useEffect, useState } from 'react';
import { deleteToTrash } from '@/data/trash';
import { tr } from '@/lib/i18n';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { watchQuery } from '@/data/sharedDoc';
import type { AuthUser } from '@/data/auth';

/** Asking to see a page someone sent the link of (`page_requests/{uid}`: one a person, their latest). */
const COL = 'page_requests';

export interface PageRequest { uid: string; code: string; email: string; name: string; at: string }

const failed = (error: unknown) => console.warn('Page request sync error:', error);

/** The visitor's side: whether their request for `code` is waiting, and how to send it. */
export function useMyPageRequest(user: AuthUser, code: string | null) {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!code) return undefined;
    return onSnapshot(doc(db, COL, user.uid), (snap) => setSent(snap.data()?.code === code), failed);
  }, [user.uid, code]);
  const send = useCallback(async () => {
    if (!code) return;
    await setDoc(doc(db, COL, user.uid), { code, email: (user.email ?? '').toLowerCase(), name: (user.displayName ?? '').slice(0, 100), at: new Date().toISOString() });
  }, [user, code]);
  return { sent, send };
}

/** Hamed's side: who is asking, newest first, and how one is dealt with. */
export function usePageRequests(enabled = true) {
  const [requests, setRequests] = useState<PageRequest[]>([]);
  useEffect(() => {
    if (!enabled) return undefined;
    return watchQuery(COL, collection(db, COL),
      (snap) => setRequests(snap.docs.map((d) => ({ ...(d.data() as Omit<PageRequest, 'uid'>), uid: d.id })).sort((a, b) => b.at.localeCompare(a.at))),
      failed);
  }, [enabled]);
  const dismiss = useCallback((uid: string) => void deleteToTrash({ kind: 'request', name: requests.find((r) => r.uid === uid)?.name ?? '', label: tr('Removed {name}', { name: tr('a request') }), paths: [`${COL}/${uid}`] }).catch(failed), [requests]);
  return { requests, dismiss };
}
