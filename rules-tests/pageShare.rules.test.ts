import { readFileSync } from 'fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, Timestamp, updateDoc, where } from 'firebase/firestore';

const OWNER = 'bPw2qdHsBJOwSmrNKMRtlZghfiU2';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } };

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'haus-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(() => env.cleanup());

const guests = { 'reader@example.com': 'read', 'talker@example.com': 'comment', 'writer@example.com': 'edit' };
const page = (over: Record<string, unknown> = {}) => ({
  kind: 'page', title: 'T', markdown: 'm', icon: '', parentId: null, projectId: null, viewerUids: [], editorUids: [],
  guests, guestEmails: Object.keys(guests), createdAt: '2026-01-01', updatedAt: '2026-01-01', ...over,
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'work_notes', 'shared'), page());
    await setDoc(doc(db, 'work_notes', 'private'), page({ guests: {}, guestEmails: [] }));
    await setDoc(doc(db, 'members', 'member@example.com'), { active: true });
    await setDoc(doc(db, 'guest_approvals', 'member'), { code: 'x', approvedAt: Timestamp.now() });
    await setDoc(doc(db, 'work_notes', 'shared', 'comments', 'c1'), { author: 'T', authorEmail: 'talker@example.com', text: 'hi', at: 'a' });
  });
});

const as = (name: string, token: Record<string, unknown> = {}) => env.authenticatedContext(name, { email: `${name}@example.com`, ...google, ...token }).firestore();
const owner = () => env.authenticatedContext(OWNER, { email: 'owner@example.com', ...google }).firestore();
const at = (db: ReturnType<typeof as>, id = 'shared') => doc(db, 'work_notes', id);
const change = { markdown: 'new', updatedAt: '2026-02-01' };
const comment = (email: string) => ({ author: 'X', authorEmail: email, text: 'ok', at: '2026-02-01', quote: 'm', prefix: '' });

describe('who reads a shared page', () => {
  it('shows it to the invited, and to no one else', async () => {
    for (const name of ['reader', 'talker', 'writer']) await assertSucceeds(getDoc(at(as(name))));
    await assertFails(getDoc(at(as('stranger'))));
    await assertFails(getDoc(at(as('reader'), 'private')));
    await assertFails(getDoc(at(as('reader', { email_verified: false }))));
  });

  it('lets the invited list their pages only, by the one query the app makes', async () => {
    const db = as('reader');
    await assertFails(getDocs(collection(db, 'work_notes')));
    await assertSucceeds(getDocs(query(collection(db, 'work_notes'), where('guestEmails', 'array-contains', 'reader@example.com'))));
    await assertFails(getDocs(query(collection(db, 'work_notes'), where('guestEmails', 'array-contains', 'writer@example.com'))));
  });

  it('gives a guest of Haus no way to invite anyone', async () => {
    const note = { title: 'T', markdown: 'm', projectId: null, authorUid: 'member', authorName: 'M', viewerUids: ['member'], editorUids: [], createdAt: 'a', updatedAt: 'b' };
    await assertSucceeds(setDoc(at(as('member'), 'mine'), note));
    await assertFails(setDoc(at(as('member'), 'theirs'), { ...note, guestEmails: ['x@example.com'] }));
    await assertFails(updateDoc(at(as('member'), 'mine'), { guestEmails: ['x@example.com'], updatedAt: 'c' }));
  });

  it('opens nothing else of Haus to them', async () => {
    const db = as('writer');
    for (const name of ['work_tasks', 'work_projects', 'dashboard', 'members', 'page_invites']) await assertFails(getDocs(collection(db, name)));
  });
});

describe('what each may do', () => {
  it('lets only an editor change the writing, and nothing but the writing', async () => {
    await assertSucceeds(updateDoc(at(as('writer')), change));
    await assertFails(updateDoc(at(as('reader')), change));
    await assertFails(updateDoc(at(as('talker')), change));
    await assertFails(updateDoc(at(as('writer')), { ...change, guests: { 'writer@example.com': 'edit', 'friend@example.com': 'edit' } }));
    await assertFails(updateDoc(at(as('writer')), { ...change, parentId: 'private' }));
    await assertFails(updateDoc(at(as('writer')), { markdown: 'old clock', updatedAt: '2025-01-01' }));
    await assertFails(deleteDoc(at(as('writer'))));
  });

  it('lets a commenter or an editor comment as themself, and everyone on the page read', async () => {
    const under = (name: string, id = 'n') => doc(as(name), 'work_notes', 'shared', 'comments', `${name}-${id}`);
    await assertSucceeds(setDoc(under('talker'), comment('talker@example.com')));
    await assertSucceeds(setDoc(under('writer'), comment('writer@example.com')));
    await assertFails(setDoc(under('reader'), comment('reader@example.com')));
    await assertFails(setDoc(under('talker', 'forged'), comment('writer@example.com')));
    await assertSucceeds(setDoc(under('talker', 'face'), { ...comment('talker@example.com'), photoUrl: 'https://lh3.googleusercontent.com/a/x' }));
    await assertFails(setDoc(under('talker', 'bad'), { ...comment('talker@example.com'), photoUrl: 'javascript:alert(1)' }));
    // A comment on the whole page is on no words.
    await assertSucceeds(setDoc(under('talker', 'page'), { ...comment('talker@example.com'), quote: '' }));
    await assertFails(setDoc(under('talker', 'long'), { ...comment('talker@example.com'), quote: 'x'.repeat(501) }));
    await assertSucceeds(getDocs(collection(as('reader'), 'work_notes', 'shared', 'comments')));
    await assertFails(getDocs(collection(as('stranger'), 'work_notes', 'shared', 'comments')));
  });

  it('lets a comment be taken back by its writer or Hamed only', async () => {
    await assertFails(deleteDoc(doc(as('writer'), 'work_notes', 'shared', 'comments', 'c1')));
    await assertSucceeds(deleteDoc(doc(as('talker'), 'work_notes', 'shared', 'comments', 'c1')));
    await assertSucceeds(setDoc(doc(owner(), 'work_notes', 'shared', 'comments', 'mine'), comment('owner@example.com')));
  });

  it('shuts the page again once they are taken off', async () => {
    await assertSucceeds(updateDoc(at(owner()), { guests: {}, guestEmails: [], updatedAt: '2026-03-01' }));
    await assertFails(getDoc(at(as('writer'))));
  });
});
