import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const GUEST = 'guest1';
const EMAIL = 'guest@example.com';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } };

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  // An invited guest who has typed a valid code.
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'members', EMAIL), { email: EMAIL, active: true });
    await setDoc(doc(db, 'guest_approvals', GUEST), { code: 'x', approvedAt: Timestamp.now() });
  });
});

const guest = () => env.authenticatedContext(GUEST, { email: EMAIL, ...google }).firestore();
const owner = () => env.authenticatedContext(OWNER, { email: 'owner@example.com', ...google }).firestore();
const stranger = () => env.authenticatedContext('stranger', { email: 'x@example.com', ...google }).firestore();

const here = { name: 'G', page: 'Water', glasses: 3, focusRunning: false, focusMode: 'focus', focusMinutes: 0, at: serverTimestamp() };

describe('a guest\'s presence', () => {
  it('is written by that guest about themself only', async () => {
    await assertSucceeds(setDoc(doc(guest(), 'presence', GUEST), here));
    await assertFails(setDoc(doc(guest(), 'presence', 'someone-else'), here));
    await assertFails(setDoc(doc(stranger(), 'presence', 'stranger'), here));
  });

  it('is read by Hamed only', async () => {
    await assertSucceeds(getDoc(doc(owner(), 'presence', GUEST)));
    await assertFails(getDoc(doc(guest(), 'presence', GUEST)));
  });
});
