import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } };

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const as = (uid: string, email: string) => env.authenticatedContext(uid, { ...google, email }).firestore();
const ask = (over: Record<string, unknown> = {}) => ({ code: 'abc123', email: 'new@example.com', name: 'New', at: '2026-01-01T00:00:00Z', ...over });

describe('asking to see a page (SPEC 8.4)', () => {
  it('a signed-in person asks once, as themself', async () => {
    const db = as('n1', 'new@example.com');
    await assertSucceeds(setDoc(doc(db, 'page_requests', 'n1'), ask()));
    await assertSucceeds(getDoc(doc(db, 'page_requests', 'n1')));
    await assertFails(setDoc(doc(db, 'page_requests', 'someone-else'), ask()));
    await assertFails(setDoc(doc(db, 'page_requests', 'n1'), ask({ email: 'other@example.com' })));
    await assertFails(setDoc(doc(db, 'page_requests', 'n1'), ask({ extra: true })));
  });

  it('only Hamed sees them all, and answers', async () => {
    await setDoc(doc(as('n1', 'new@example.com'), 'page_requests', 'n1'), ask());
    await assertFails(getDocs(collection(as('n2', 'two@example.com'), 'page_requests')));
    await assertFails(getDoc(doc(as('n2', 'two@example.com'), 'page_requests', 'n1')));
    await assertSucceeds(getDocs(collection(as(OWNER, 'owner@example.com'), 'page_requests')));
    await assertSucceeds(deleteDoc(doc(as(OWNER, 'owner@example.com'), 'page_requests', 'n1')));
  });

  it('no one signed out', async () => {
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'page_requests', 'x'), ask()));
  });
});
