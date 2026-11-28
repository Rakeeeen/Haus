import { useEffect, useMemo, useState } from 'react';
import { arrayUnion, collection, doc, query, setDoc, where } from 'firebase/firestore';
import { db } from '@/data/firebase';
import { watchQuery } from '@/data/sharedDoc';
import { dayOf, FLUSH_EVERY_MS, MAX_STEP_TEXT, sinceDay, stepDocId, stepEntries, stepsThatFit, type Step, type StepDay } from '@/domain/stepLog';

const COL = 'activity_days';

/**
 * Gathers a guest's steps and sends them together. What is waiting and how many were sent today are kept on the device, so a
 * closed tab loses nothing and a reload doesn't start the day's ceiling again.
 */
export function createStepRecorder(uid: string, name: string) {
  const key = `haus_steps:${uid}`;
  type Kept = { day: string; sent: number; waiting: Step[] };
  const load = (): Kept => {
    const today = dayOf();
    try {
      const kept = JSON.parse(localStorage.getItem(key) ?? 'null') as Kept | null;
      if (kept?.day === today) return kept;
    } catch { /* start afresh */ }
    return { day: today, sent: 0, waiting: [] };
  };
  const save = (kept: Kept) => { try { localStorage.setItem(key, JSON.stringify(kept)); } catch { /* best effort */ } };

  const flush = () => {
    const kept = load();
    const count = stepsThatFit(kept.waiting.length, kept.sent);
    if (!count) return;
    const lines = kept.waiting.slice(0, count);
    save({ day: kept.day, sent: kept.sent + count, waiting: [] });
    // Best effort: a failed record never gets in the way of what someone is doing.
    setDoc(doc(db, COL, stepDocId(uid, kept.day)), { uid, name, day: kept.day, lines: arrayUnion(...lines) }, { merge: true })
      .catch((error) => console.warn('Could not record the steps:', error));
  };

  return {
    add(text: string) {
      const kept = load();
      if (!stepsThatFit(1, kept.sent + kept.waiting.length)) return;
      save({ ...kept, waiting: [...kept.waiting, { at: new Date().toISOString(), text: text.slice(0, MAX_STEP_TEXT) }] });
    },
    /** Sends on a timer and when the tab is put away; returns how to stop. */
    start() {
      const timer = setInterval(flush, FLUSH_EVERY_MS);
      const onHidden = () => { if (document.visibilityState === 'hidden') flush(); };
      document.addEventListener('visibilitychange', onHidden);
      return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onHidden); };
    },
  };
}

/** The owner's view of everyone's last days, as lines. */
export function useStepLog() {
  const [days, setDays] = useState<StepDay[]>([]);
  const [ready, setReady] = useState(false);
  const since = sinceDay();
  useEffect(() => watchQuery(
    `${COL}:${since}`, query(collection(db, COL), where('day', '>=', since)),
    (snap) => { setDays(snap.docs.map((d) => d.data() as StepDay)); setReady(true); },
    (error) => { console.warn('Could not read the steps:', error.message); setReady(true); },
  ), [since]);
  const entries = useMemo(() => stepEntries(days), [days]);
  return { entries, ready };
}
