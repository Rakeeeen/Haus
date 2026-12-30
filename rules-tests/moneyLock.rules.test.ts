import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, documentId, getDoc, getDocs, query, setDoc, Timestamp, where, writeBatch } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } };
const MINE = 1000;
const THEIRS = 2000;
const value = (v: unknown) => ({ value: v, updatedAt: '2026-12-30T10:00:00.000Z' });
const later = () => Timestamp.fromMillis(Date.now() + 3600_000);

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'dashboard', 'finance_banks'), value({ CIB: 1 }));
    await setDoc(doc(db, 'dashboard', 'finance_logs_2026-12'), value([]));
    await setDoc(doc(db, 'dashboard', 'water_count'), value(3));
    await setDoc(doc(db, 'sms_inbox', 'm1'), { text: 'x' });
  });
});

const session = (authTime: number) => env.authenticatedContext(OWNER, { email: 'owner@example.com', auth_time: authTime, ...google }).firestore();
const lock = (open: Record<string, Timestamp>, keys: unknown[] = [{ id: 'phone' }]) =>
  env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'money_lock', OWNER), { keys, pending: [], open }));

const months = (db: ReturnType<typeof session>) =>
  getDocs(query(collection(db, 'dashboard'), where(documentId(), '>=', 'finance_logs_2026-01'), where(documentId(), '<=', 'finance_logs_2026-12')));

describe('with no lock (SPEC 3.7)', () => {
  it('the money reads and writes as before', async () => {
    const db = session(MINE);
    await assertSucceeds(getDoc(doc(db, 'dashboard', 'finance_banks')));
    await assertSucceeds(months(db));
    await assertSucceeds(setDoc(doc(db, 'dashboard', 'finance_banks'), value({ CIB: 2 })));
    await assertSucceeds(getDocs(collection(db, 'sms_inbox')));
  });

  it('and as before once it is turned off', async () => {
    await lock({}, []);
    await assertSucceeds(getDoc(doc(session(MINE), 'dashboard', 'finance_banks')));
  });
});

describe('with the lock on', () => {
  it('a session that has signed reads and writes the money', async () => {
    await lock({ [MINE]: later() });
    const db = session(MINE);
    await assertSucceeds(getDoc(doc(db, 'dashboard', 'finance_banks')));
    await assertSucceeds(months(db));
    await assertSucceeds(setDoc(doc(db, 'dashboard', 'finance_banks'), value({ CIB: 2 })));
    await assertSucceeds(getDocs(collection(db, 'sms_inbox')));
    await assertSucceeds(deleteDoc(doc(db, 'sms_inbox', 'm1')));
  });

  it('another sign-in sees none of it, and can change none of it', async () => {
    await lock({ [MINE]: later() });
    const db = session(THEIRS);
    await assertFails(getDoc(doc(db, 'dashboard', 'finance_banks')));
    await assertFails(getDoc(doc(db, 'dashboard', 'finance_logs_2026-12')));
    await assertFails(months(db));
    await assertFails(setDoc(doc(db, 'dashboard', 'finance_banks'), value({ CIB: 0 })));
    await assertFails(deleteDoc(doc(db, 'dashboard', 'finance_banks')));
    await assertFails(getDocs(collection(db, 'sms_inbox')));
    const batch = writeBatch(db);
    batch.set(doc(db, 'dashboard', 'finance_banks'), value({ CIB: 0 }), { merge: true });
    await assertFails(batch.commit());
  });

  it('leaves the rest of the dashboard alone', async () => {
    await lock({});
    await assertSucceeds(getDoc(doc(session(THEIRS), 'dashboard', 'water_count')));
    await assertSucceeds(setDoc(doc(session(THEIRS), 'dashboard', 'water_count'), value(4)));
  });

  it('shuts again when the day is over', async () => {
    await lock({ [MINE]: Timestamp.fromMillis(Date.now() - 1000) });
    await assertFails(getDoc(doc(session(MINE), 'dashboard', 'finance_banks')));
  });

  it('is read by Hamed and written by nobody', async () => {
    await lock({});
    await assertSucceeds(getDoc(doc(session(THEIRS), 'money_lock', OWNER)));
    await assertFails(setDoc(doc(session(MINE), 'money_lock', OWNER), { keys: [], pending: [], open: { [MINE]: later() } }));
    await assertFails(deleteDoc(doc(session(MINE), 'money_lock', OWNER)));
    await assertFails(getDoc(doc(env.authenticatedContext('stranger', { email: 'x@example.com', ...google }).firestore(), 'money_lock', OWNER)));
  });
});
