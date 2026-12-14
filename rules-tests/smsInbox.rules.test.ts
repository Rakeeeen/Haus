import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const KEY = '0f8b2c1a-1111-2222-3333-444455556666';
const SENT = 'تم تنفيذ تحويل لحظي من حسابكم رقم 1111 بمبلغ 145.00 جم\nللمزيد اتصل بـ 19623';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'dashboard', 'sms_key'), { value: KEY, updatedAt: '2026-12-14' });
  });
});

/** The request the iPhone's Shortcut makes: the REST API, not signed in. */
const send = async (fields: Record<string, string>) => {
  const url = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/haus-rules-test/databases/(default)/documents/sms_inbox`;
  const body = { fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { stringValue: v }])) };
  return (await fetch(url, { method: 'POST', body: JSON.stringify(body) })).status;
};
const owner = () => env.authenticatedContext(OWNER, { email: 'owner@example.com', email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const stranger = () => env.authenticatedContext('stranger', { email: 'x@example.com', email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();

describe('bank messages', () => {
  it('are taken from the Shortcut with the key, and only then', async () => {
    expect(await send({ text: SENT, key: KEY })).toBe(200);
    expect(await send({ text: SENT, key: 'wrong-key-wrong-key-wrong-key-wrong' })).toBe(403);
    expect(await send({ text: SENT })).toBe(403);
  });

  it('are refused without a bank\'s words for money moving (a one-time code, say), too long, or with more in them', async () => {
    expect(await send({ text: 'رمز التحقق الخاص بك 123456 لإتمام تحويل لحظي', key: KEY })).toBe(403);
    expect(await send({ text: SENT + 'x'.repeat(1000), key: KEY })).toBe(403);
    expect(await send({ text: SENT, key: KEY, extra: '1' })).toBe(403);
  });

  it('are read, removed and put back by the owner alone', async () => {
    await assertSucceeds(setDoc(doc(owner(), 'sms_inbox', 'a'), { text: SENT }));
    await assertSucceeds(getDocs(collection(owner(), 'sms_inbox')));
    await assertFails(getDocs(collection(stranger(), 'sms_inbox')));
    await assertFails(deleteDoc(doc(stranger(), 'sms_inbox', 'a')));
    await assertSucceeds(deleteDoc(doc(owner(), 'sms_inbox', 'a')));
  });
});
