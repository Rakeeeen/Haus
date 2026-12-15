import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, Timestamp, where, writeBatch } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } };
const SARA = 'sara'; // runs the project
const OMAR = 'omar'; // on the project
const LINA = 'lina'; // not on it

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const uid of [SARA, OMAR, LINA]) {
      await setDoc(doc(db, 'members', `${uid}@example.com`), { active: true });
      await setDoc(doc(db, 'guest_approvals', uid), { code: 'x', approvedAt: Timestamp.now() });
    }
    await setDoc(doc(db, 'work_projects', 'p1'), { name: 'Brand', memberUids: [SARA, OMAR], adminUids: [SARA], guestsSeeAll: false });
    await setDoc(doc(db, 'work_sprints', 's1'), sprint());
    await setDoc(doc(db, 'work_tasks', 't1'), { title: 'T', status: 'todo', projectId: 'p1', projectIds: ['p1'], assigneeUids: [OMAR], assigneeUid: OMAR, createdByUid: null, viewerUids: [OMAR, SARA], updatedAt: 'a' });
  });
});

function sprint(over: Record<string, unknown> = {}) {
  return { projectId: 'p1', no: 1, name: '', goal: 'g', start: '2026-12-14', end: '2026-12-20', status: 'planned', learned: '', result: null, viewerUids: [SARA, OMAR], createdAt: 'a', updatedAt: 'a', closedAt: null, ...over };
}

const guest = (uid: string) => env.authenticatedContext(uid, { email: `${uid}@example.com`, ...google }).firestore();
const owner = () => env.authenticatedContext(OWNER, { email: 'owner@example.com', ...google }).firestore();

describe('reading sprints', () => {
  it('shows a project\'s sprints to its members, and no one else', async () => {
    await assertSucceeds(getDoc(doc(guest(OMAR), 'work_sprints', 's1')));
    await assertSucceeds(getDocs(query(collection(guest(OMAR), 'work_sprints'), where('viewerUids', 'array-contains', OMAR))));
    await assertFails(getDoc(doc(guest(LINA), 'work_sprints', 's1')));
  });
});

describe('planning sprints', () => {
  it('is for Hamed and the project\'s admins', async () => {
    await assertSucceeds(setDoc(doc(owner(), 'work_sprints', 'h'), sprint({ no: 2 })));
    await assertSucceeds(setDoc(doc(guest(SARA), 'work_sprints', 'a'), sprint({ no: 3 })));
    await assertSucceeds(setDoc(doc(guest(SARA), 'work_sprints', 's1'), { status: 'active', updatedAt: 'b' }, { merge: true }));
    await assertFails(setDoc(doc(guest(OMAR), 'work_sprints', 'o'), sprint({ no: 4 })));
    await assertFails(setDoc(doc(guest(OMAR), 'work_sprints', 's1'), { status: 'done', updatedAt: 'b' }, { merge: true }));
    await assertFails(deleteDoc(doc(guest(OMAR), 'work_sprints', 's1')));
  });
  it('keeps an admin to the project\'s own readers', async () => {
    await assertFails(setDoc(doc(guest(SARA), 'work_sprints', 'a'), sprint({ viewerUids: [SARA, OMAR, LINA] })));
    await assertFails(setDoc(doc(guest(SARA), 'work_sprints', 's1'), { projectId: 'p2' }, { merge: true }));
  });
  it('lets an admin close one, moving what is left to the next', async () => {
    const db = guest(SARA);
    const batch = writeBatch(db);
    batch.set(doc(db, 'work_sprints', 'next'), sprint({ no: 2 }));
    batch.set(doc(db, 'work_sprints', 's1'), { status: 'done', learned: 'x', result: { done: 0, total: 1, minutes: 0 }, closedAt: 'b', updatedAt: 'b' }, { merge: true });
    batch.set(doc(db, 'work_tasks', 't1'), { sprintId: 'next', updatedAt: 'b', updatedByUid: SARA }, { merge: true });
    await assertSucceeds(batch.commit());
  });
  it('keeps a member from putting a task of theirs in a sprint', async () => {
    await assertFails(setDoc(doc(guest(OMAR), 'work_tasks', 't1'), { sprintId: 's1', updatedAt: 'b' }, { merge: true }));
  });
  it('marks a removed sprint only once it is gone', async () => {
    await assertFails(setDoc(doc(guest(SARA), 'work_sprints_deleted', 's1'), { at: 'b' }));
    await assertSucceeds(deleteDoc(doc(guest(SARA), 'work_sprints', 's1')));
    await assertSucceeds(setDoc(doc(guest(SARA), 'work_sprints_deleted', 's1'), { at: 'b' }));
  });
});
