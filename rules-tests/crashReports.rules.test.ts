import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } };

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'crash_reports', 'a'), { message: 'x', count: 1 }));
});

const as = (uid: string) => env.authenticatedContext(uid, { email: `${uid}@x.test`, ...google }).firestore();

describe('crash reports (SPEC 15.10)', () => {
  it('are read and cleared by Hamed, who can put one back; nobody else touches them', async () => {
    await assertSucceeds(getDoc(doc(as(OWNER), 'crash_reports', 'a')));
    await assertSucceeds(setDoc(doc(as(OWNER), 'crash_reports', 'b'), { message: 'y' }));
    await assertFails(setDoc(doc(as('stranger'), 'crash_reports', 'c'), { message: 'y' }));
    await assertFails(getDoc(doc(as('stranger'), 'crash_reports', 'a')));
    await assertFails(deleteDoc(doc(as('stranger'), 'crash_reports', 'a')));
    await assertSucceeds(deleteDoc(doc(as(OWNER), 'crash_reports', 'a')));
  });
});

describe('the trash (SPEC 15.12)', () => {
  it('is Hamed’s alone', async () => {
    await assertSucceeds(setDoc(doc(as(OWNER), 'trash', 'work_tasks_a'), { kind: 'task', docs: [] }));
    await assertSucceeds(getDoc(doc(as(OWNER), 'trash', 'work_tasks_a')));
    await assertFails(getDoc(doc(as('stranger'), 'trash', 'work_tasks_a')));
    await assertFails(setDoc(doc(as('stranger'), 'trash', 'x'), { kind: 'task', docs: [] }));
  });
});
