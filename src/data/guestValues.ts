import { useEffect, useState } from 'react';
import { doc } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { watchDoc } from '@/data/sharedDoc';
import type { Stored } from '@/domain/guests/days';

/**
 * One of each guest's own values (`users/{uid}/data/{key}`), kept live, by uid, with when it was written. Hamed's to read
 * and no one else's (firestore.rules); a screen that isn't his passes no one. A guest with no entry yet has not been
 * answered for.
 */
export function useGuestValues<T>(uids: ReadonlyArray<string>, key: string): Record<string, Stored<T> | undefined> {
  const [values, setValues] = useState<Record<string, Stored<T> | undefined>>({});
  const list = uids.join(',');
  useEffect(() => {
    const stops = list.split(',').filter(Boolean).map((uid) => watchDoc(
      doc(db, 'users', uid, 'data', key),
      (snap) => setValues((all) => ({ ...all, [uid]: (snap.data() as Stored<T> | undefined) ?? { value: undefined, updatedAt: '' } })),
      // Said on the screen too: a figure that can't be read must not look like a figure of nothing.
      (error) => {
        console.warn('Could not read what a guest has:', error.message);
        setValues((all) => ({ ...all, [uid]: { value: undefined, updatedAt: '', failed: true } }));
      },
    ));
    return () => stops.forEach((stop) => stop());
  }, [list, key]);
  return values;
}
