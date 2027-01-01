import { generateKeyPairSync, createSign } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { decodeFields, encodeFields } from './firestore.js';
import { verifyIdToken } from './google.js';
import { syncCalendar, taskEvent, tellOverdue } from './jobs.js';
import { updateText } from './messages.js';
import { slack } from './slack.js';

/** A pretend store holding these documents, and a Slack that only remembers what it was asked. */
function pretend(docs = {}) {
  const sent = [];
  return {
    sent,
    deps: {
      ownerUid: 'boss', ownerName: 'Hamed', ownerEmail: 'boss@x.test', appUrl: 'https://haus.test', updatesChannel: 'C1',
      store: {
        get: async (path) => docs[path] ?? null,
        list: async (collection) => Object.entries(docs).filter(([p]) => p.startsWith(`${collection}/`)).map(([p, d]) => ({ id: p.split('/')[1], ...d })),
        set: vi.fn(async (path, value) => { docs[path] = value; }),
      },
      slack: { dm: async (email, textFor, how) => (sent.push({ to: email, text: textFor('<@U1>'), how }), true), post: async (channel, text) => sent.push({ to: channel, text }) },
      calendar: async () => [{ id: 'e1', summary: 'Meet', start: { dateTime: '2026-12-23T10:00:00Z' }, end: { dateTime: '2026-12-23T11:00:00Z' } }],
    },
  };
}
const task = { title: 'Logo', status: 'todo', assigneeUids: ['sara'], viewerUids: ['sara'], projectIds: ['p'], date: '2026-12-25' };
const docs = () => ({ 'work_tasks/t': task, 'guest_profiles/sara': { email: 'sara@x.test', name: 'Sara Ali' }, 'work_projects/p': { name: 'Brand' } });

describe('a task event', () => {
  it('messages the person given a new task and posts one line to the updates channel', async () => {
    const { deps, sent } = pretend(docs());
    await taskEvent(deps, { uid: 'boss' }, { taskId: 't' });
    expect(sent.map((m) => m.to)).toEqual(['sara@x.test', 'C1']);
    expect(sent[0].text).toContain('المشروع: Brand · الميعاد: 2026-12-25');
    expect(sent[1].text).toContain('*Hamed* ضاف تاسك');
    expect(sent[0].how).toEqual({ fromOwner: true });
  });

  it('writes in the owner’s name only what he gave himself', async () => {
    const { deps, sent } = pretend({ ...docs(), 'members/omar@x.test': { active: true }, 'guest_profiles/omar': { email: 'omar@x.test', name: 'Omar' } });
    await taskEvent(deps, { uid: 'omar', email: 'omar@x.test' }, { taskId: 't' });
    expect(sent.every((m) => !m.how?.fromOwner)).toBe(true);
  });

  it('says only what changed, and nothing for a title edit or an outsider', async () => {
    const before = { status: 'todo', date: '2026-12-25', assigneeUids: ['sara'] };
    expect(updateText({ ...task, status: 'done' }, before, 'Sara')).toBe('تحديث من *Sara* على *Logo* ... الحالة بقت خلصت');
    expect(updateText({ ...task, title: 'Logo v2' }, before, 'Sara')).toBeNull();
    const { deps, sent } = pretend(docs());
    await taskEvent(deps, { uid: 'stranger' }, { taskId: 't' });
    expect(sent).toEqual([]);
  });
});

describe('what must not be sent', () => {
  it('no new-task message for an edit of an old task that names one person only', async () => {
    const old = { title: 'Old', status: 'todo', assigneeUid: 'sara', viewerUids: ['sara'] };
    const { deps, sent } = pretend({ ...docs(), 'work_tasks/o': old });
    await taskEvent(deps, { uid: 'boss' }, { taskId: 'o', before: { status: 'todo', assigneeUid: 'sara' } });
    expect(sent).toEqual([]);
  });

  it('nothing to the team about a task that is Hamed’s alone', async () => {
    const { deps, sent } = pretend({ 'work_tasks/m': { title: 'Private', status: 'todo', assigneeUids: ['owner'] } });
    await taskEvent(deps, { uid: 'boss' }, { taskId: 'm' });
    expect(sent).toEqual([]);
  });
});

describe('on the minute', () => {
  it('writes the calendar blocks only when they change', async () => {
    const { deps } = pretend();
    expect(await syncCalendar(deps, new Date('2026-12-23T08:00:00Z'))).toBe(true);
    expect(await syncCalendar(deps, new Date('2026-12-23T08:01:00Z'))).toBe(false);
  });

  it('tells of a late task once, at nine in Cairo', async () => {
    const { deps, sent } = pretend({ ...docs(), 'work_tasks/t': { ...task, date: '2026-12-22' }, 'slack_state/overdue': { since: '2026-12-01', day: '2026-12-22' } });
    expect(await tellOverdue(deps, new Date('2026-12-23T06:00:00Z'))).toBe(0);
    expect(await tellOverdue(deps, new Date('2026-12-23T07:00:00Z'))).toBe(1);
    expect(await tellOverdue(deps, new Date('2026-12-23T07:30:00Z'))).toBe(0);
    expect(sent[0].text).toContain('تاسك متأخرة يا <@U1>');
  });
});

/** A pretend Slack on the wire: who wrote what, where, and under which message. The token 'me' is the owner's. */
function wire(refuse = []) {
  const posted = [];
  const removed = [];
  const saved = {};
  const answer = (body) => ({ json: async () => body });
  const fetchImpl = async (url, { headers, body }) => {
    const method = url.split('/').pop();
    const by = headers.Authorization.slice('Bearer '.length);
    if (refuse.includes(`${by}:${method}`)) return answer({ ok: false, error: 'token_revoked' });
    if (method === 'users.lookupByEmail') return answer({ ok: true, user: { id: 'U7' } });
    if (method === 'auth.test') return answer({ ok: true, user_id: 'U1' });
    if (method === 'conversations.open') return answer({ ok: true, channel: { id: 'D9' } });
    const sent = JSON.parse(body);
    if (method === 'chat.delete') { removed.push([sent.channel, sent.ts]); return answer({ ok: true }); }
    posted.push([by, sent.channel, sent.text, sent.thread_ts]);
    return answer({ ok: true, channel: sent.channel === 'U7' ? 'D7' : sent.channel, ts: `${posted.length}` });
  };
  const stamp = (path) => (path in saved ? JSON.stringify(saved[path]) : null);
  const store = {
    get: async (path) => saved[path] ?? null,
    getAt: async (path) => ({ fields: saved[path] ?? null, updateTime: stamp(path) }),
    setIf: async (path, value, updateTime) => { if (stamp(path) !== updateTime) return false; saved[path] = value; return true; },
  };
  return { posted, removed, client: (userToken) => slack({ token: 'app', userToken, store, fetchImpl }) };
}
const say = (words) => (mention) => `${words} ${mention}`;
const at = (time) => ({ now: new Date(time) });

describe('the date thread', () => {
  it('writes the date once a day in each chat, puts messages in its thread, and names the person of a private one', async () => {
    const { posted, client } = wire();
    const app = client();
    await app.dm('a@x.test', say('one'), at('2026-12-23T08:00:00Z'));
    await app.dm('a@x.test', say('two'), at('2026-12-23T12:00:00Z'));
    await app.dm('a@x.test', say('three'), at('2026-12-24T08:00:00Z'));
    await app.post('C1', 'line', new Date('2026-12-24T09:00:00Z'));
    expect(posted).toEqual([
      ['app', 'U7', 'Wed 23 Dec', undefined], ['app', 'D7', 'one <@U7>', '1'], ['app', 'D7', 'two <@U7>', '1'],
      ['app', 'U7', 'Thu 24 Dec', undefined], ['app', 'D7', 'three <@U7>', '4'],
      ['app', 'C1', 'Thu 24 Dec', undefined], ['app', 'C1', 'line', '6'],
    ]);
  });

  it('keeps one date when two messages are asked at the same moment', async () => {
    const { posted, removed, client } = wire();
    const line = new Date('2026-12-23T08:00:00Z');
    await Promise.all([client().post('C1', 'one', line), client().post('C1', 'two', line)]);
    const dates = posted.flatMap((m, i) => (m[2] === 'Wed 23 Dec' ? [`${i + 1}`] : []));
    const kept = dates.filter((ts) => !removed.some(([, gone]) => gone === ts));
    expect(kept).toHaveLength(1);
    expect(posted.filter((m) => m[3]).map((m) => m[3])).toEqual([kept[0], kept[0]]);
  });

  it('sends the owner’s own messages in his chat with the person, and from the app should his account refuse', async () => {
    const good = wire();
    await good.client('me').dm('a@x.test', say('hi'), { ...at('2026-12-23T08:00:00Z'), fromOwner: true });
    expect(good.posted).toEqual([['me', 'D9', 'Wed 23 Dec', undefined], ['me', 'D9', 'hi <@U7>', '1']]);
    const refused = wire(['me:conversations.open']);
    expect(await refused.client('me').dm('a@x.test', say('hi'), { ...at('2026-12-23T08:00:00Z'), fromOwner: true })).toBe(true);
    expect(refused.posted.map((m) => m[0])).toEqual(['app', 'app']);
  });
});

describe('the pieces', () => {
  it('reads and writes Firestore values', () => {
    const value = { a: 'x', n: 3, ok: true, list: ['y', { z: null }] };
    expect(decodeFields(encodeFields(value))).toEqual(value);
  });

  it('believes only a token signed for this project and still in date', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const part = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
    const sign = (claims) => { const body = `${part({ alg: 'RS256', kid: 'k' })}.${part(claims)}`; return `${body}.${createSign('RSA-SHA256').update(body).sign(privateKey).toString('base64url')}`; };
    const certs = async () => ({ json: async () => ({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k', alg: 'RS256' }] }) });
    const now = Date.parse('2026-12-23T08:00:00Z');
    const claims = { aud: 'p', iss: 'https://securetoken.google.com/p', sub: 'u', email: 'A@x.test', email_verified: true, iat: now / 1000 - 10, exp: now / 1000 + 600 };
    expect(await verifyIdToken(sign(claims), 'p', now, certs)).toEqual({ uid: 'u', email: 'a@x.test' });
    expect(await verifyIdToken(sign({ ...claims, aud: 'other' }), 'p', now, certs)).toBeNull();
    expect(await verifyIdToken(sign({ ...claims, exp: now / 1000 - 1 }), 'p', now, certs)).toBeNull();
    expect(await verifyIdToken(`${sign(claims)}x`, 'p', now, certs)).toBeNull();
  });
});
