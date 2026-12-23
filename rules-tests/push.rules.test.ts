import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const token = (email: string) => ({ email, email_verified: true, firebase: { sign_in_provider: 'google.com' } });

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const owner = () => env.authenticatedContext(OWNER, token('owner@example.com')).firestore();
const stranger = () => env.authenticatedContext('stranger', token('x@example.com')).firestore();
const device = (uid: string) => ({ uid, endpoint: 'https://push.example/abc', p256dh: 'k', auth: 'a', off: [], updatedAt: '2026-12-23' });

describe('push subscriptions', () => {
  it('are written and removed by their own person only', async () => {
    await assertSucceeds(getDoc(doc(owner(), 'push_subscriptions', 'd')));
    await assertSucceeds(setDoc(doc(owner(), 'push_subscriptions', 'd'), device(OWNER)));
    await assertFails(getDoc(doc(stranger(), 'push_subscriptions', 'd')));
    await assertFails(deleteDoc(doc(stranger(), 'push_subscriptions', 'd')));
    await assertSucceeds(deleteDoc(doc(owner(), 'push_subscriptions', 'd')));
  });

  it('are refused for a stranger, under another’s name, or to an address that isn’t https', async () => {
    await assertFails(setDoc(doc(stranger(), 'push_subscriptions', 's'), device('stranger')));
    await assertFails(setDoc(doc(owner(), 'push_subscriptions', 'd'), device('someone')));
    await assertFails(setDoc(doc(owner(), 'push_subscriptions', 'd'), { ...device(OWNER), endpoint: 'http://inside' }));
  });
});
