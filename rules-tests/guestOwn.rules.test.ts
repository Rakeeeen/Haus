import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { guestProject } from '../src/domain/work/projects';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } };
const SARA = 'sara';
const OMAR = 'omar';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const uid of [SARA, OMAR]) {
      await setDoc(doc(db, 'members', `${uid}@example.com`), { active: true });
      await setDoc(doc(db, 'guest_approvals', uid), { code: 'x', approvedAt: Timestamp.now() });
    }
    await setDoc(doc(db, 'users', SARA, 'data', 'focus_task_time'), { value: {}, updatedAt: 'a' });
  });
});

const guest = (uid: string) => env.authenticatedContext(uid, { email: `${uid}@example.com`, ...google }).firestore();
const owner = () => env.authenticatedContext(OWNER, { email: 'owner@example.com', ...google }).firestore();
const own = (over: Record<string, unknown> = {}) => ({ ...guestProject({ uid: SARA, name: 'Sara' }, { name: 'Mine' }, 'a'), ...over });

describe('a project a guest makes for themself', () => {
  it('is made exactly as the app writes it, seen by them and Hamed, and run by them', async () => {
    await assertSucceeds(setDoc(doc(guest(SARA), 'work_projects', 'g'), own()));
    await assertSucceeds(getDoc(doc(guest(SARA), 'work_projects', 'g')));
    await assertSucceeds(getDoc(doc(owner(), 'work_projects', 'g')));
    await assertFails(getDoc(doc(guest(OMAR), 'work_projects', 'g')));
    await assertSucceeds(setDoc(doc(guest(SARA), 'work_projects', 'g'), { status: 'done', updatedAt: 'b' }, { merge: true }));
    await assertFails(setDoc(doc(guest(SARA), 'work_projects', 'g'), { memberUids: [SARA, OMAR], updatedAt: 'b' }, { merge: true }));
  });

  it('can name no one else, add no other field, and only Hamed deletes it', async () => {
    await assertFails(setDoc(doc(guest(SARA), 'work_projects', 'g'), own({ memberUids: [SARA, OMAR] })));
    await assertFails(setDoc(doc(guest(SARA), 'work_projects', 'g'), own({ adminUids: [OMAR] })));
    await assertFails(setDoc(doc(guest(SARA), 'work_projects', 'g'), own({ createdByUid: OMAR })));
    await assertFails(setDoc(doc(guest(SARA), 'work_projects', 'g'), own({ memberProfiles: { owner: { name: 'H', photoUrl: null } } })));
    await assertFails(setDoc(doc(guest(SARA), 'work_projects', 'g'), own({ client: 'x' })));
    await assertFails(setDoc(doc(guest(SARA), 'work_projects', 'g'), own({ name: '' })));
    await assertSucceeds(setDoc(doc(guest(SARA), 'work_projects', 'g'), own()));
    await assertFails(deleteDoc(doc(guest(SARA), 'work_projects', 'g')));
    await assertSucceeds(deleteDoc(doc(owner(), 'work_projects', 'g')));
  });
});

describe('a guest\'s own figures', () => {
  it('are read by them and by Hamed, written by them alone', async () => {
    const at = ['users', SARA, 'data', 'focus_task_time'] as const;
    await assertSucceeds(getDoc(doc(guest(SARA), ...at)));
    await assertSucceeds(getDoc(doc(owner(), ...at)));
    await assertFails(getDoc(doc(guest(OMAR), ...at)));
    await assertFails(setDoc(doc(owner(), ...at), { value: {}, updatedAt: 'b' }));
    await assertFails(deleteDoc(doc(owner(), ...at)));
  });
});
