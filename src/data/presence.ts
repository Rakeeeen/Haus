import { useEffect, useState } from 'react';
import { collection, doc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { watchQuery } from '@/data/sharedDoc';
import type { Presence } from '@/domain/presence';

/** A guest's presence is one document of their own, rewritten at most once in two minutes (domain/presence.ts). */
const PRESENCE = 'presence';

/** Best effort: a failed record never gets in the way of what someone is doing. */
export async function publishPresence(uid: string, presence: Omit<Presence, 'at'>): Promise<void> {
  try {
    await setDoc(doc(db, PRESENCE, uid), { ...presence, at: serverTimestamp() });
  } catch (error) {
    console.warn('Could not publish presence:', error);
  }
}

/** The owner's live view of everyone, by uid. */
export function usePresence(): Record<string, Presence> {
  const [all, setAll] = useState<Record<string, Presence>>({});
  useEffect(() => watchQuery(
    PRESENCE, collection(db, PRESENCE),
    (snap) => setAll(Object.fromEntries(snap.docs.map((d) => {
      const data = d.data({ serverTimestamps: 'estimate' }) as Omit<Presence, 'at'> & { at: Timestamp };
      return [d.id, { ...data, at: data.at.toDate().toISOString() }];
    }))),
    (error) => console.warn('Could not read who is here:', error.message),
  ), []);
  return all;
}
