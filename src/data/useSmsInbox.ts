import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, deleteDoc, doc, setDoc, type WriteBatch } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { watchQuery } from '@/data/sharedDoc';
import { smsKey } from '@/domain/finance/bankSms';
import type { PendingSms } from '@/domain/finance/types';

/** Where the iPhone's Shortcut adds a bank message (see firestore.rules, `sms_inbox`). Hamed's alone. */
const COL = 'sms_inbox';

const failed = (error: unknown) => console.error('Bank message sync error:', error);

/** The bank messages waiting to be confirmed, live. The same message sent twice shows, and goes, as one. */
export function useSmsInbox() {
  const [all, setAll] = useState<PendingSms[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => watchQuery(
    COL, collection(db, COL),
    (snap) => { setAll(snap.docs.map((d) => ({ id: d.id, text: String(d.data().text ?? '') }))); setReady(true); },
    failed,
  ), []);
  const latest = useRef(all);
  latest.current = all;

  // Not awaited: offline, these settle only once the server has them, and the list updates at once either way.
  // With a `batch`, the message goes (or comes back) as part of it, together with what was recorded from it.
  const drop = useCallback((item: PendingSms, batch?: WriteBatch) => {
    const key = smsKey(item.text);
    latest.current.filter((x) => smsKey(x.text) === key).forEach((x) => {
      if (batch) batch.delete(doc(db, COL, x.id));
      else void deleteDoc(doc(db, COL, x.id)).catch(failed);
    });
  }, []);
  const put = useCallback((item: PendingSms, batch?: WriteBatch) => {
    if (batch) batch.set(doc(db, COL, item.id), { text: item.text });
    else void setDoc(doc(db, COL, item.id), { text: item.text }).catch(failed);
  }, []);

  return { items: all.filter((x, i) => all.findIndex((y) => smsKey(y.text) === smsKey(x.text)) === i), drop, put, ready };
}
