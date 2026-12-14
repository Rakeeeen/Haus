import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db, firebaseConfig } from '@/data/firebase';
import { watchQuery } from '@/data/sharedDoc';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { smsKey } from '@/domain/finance/bankSms';
import type { PendingSms } from '@/domain/finance/types';

/** Where the iPhone's Shortcut adds a bank message (see firestore.rules, `sms_inbox`). Hamed's alone. */
const COL = 'sms_inbox';

/** The address the Shortcut sends to. It takes no sign-in: the key in the body is what the rules check. */
export const SMS_INBOX_URL = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${COL}`;

const failed = (error: unknown) => console.error('Bank message sync error:', error);

/** The bank messages waiting to be confirmed, live. The same message sent twice shows, and goes, as one. */
export function useSmsInbox() {
  const [all, setAll] = useState<PendingSms[]>([]);
  useEffect(() => watchQuery(
    COL, collection(db, COL),
    (snap) => setAll(snap.docs.map((d) => ({ id: d.id, text: String(d.data().text ?? '') }))),
    failed,
  ), []);
  const latest = useRef(all);
  latest.current = all;

  // Not awaited: offline, these settle only once the server has them, and the list updates at once either way.
  const drop = useCallback((item: PendingSms) => {
    const key = smsKey(item.text);
    latest.current.filter((x) => smsKey(x.text) === key).forEach((x) => void deleteDoc(doc(db, COL, x.id)).catch(failed));
  }, []);
  const put = useCallback((item: PendingSms) => void setDoc(doc(db, COL, item.id), { text: item.text }).catch(failed), []);

  return { items: all.filter((x, i) => all.findIndex((y) => smsKey(y.text) === smsKey(x.text)) === i), drop, put };
}

/** The key the Shortcut sends with each message, made the first time it is asked for. */
export function useSmsKey(): string {
  const [key, setKey, ready] = useFirebaseSync<string>('sms_key', '');
  // Only once the server has answered: a key made from a device's empty copy would replace the one the phone holds.
  useEffect(() => { if (ready && !key) setKey(crypto.randomUUID()); }, [ready, key, setKey]);
  return key;
}
