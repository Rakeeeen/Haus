import { describe, expect, it } from 'vitest';
import { crashId, recordCrash } from './crash.js';

function deps() {
  const docs = new Map();
  const said = [];
  return {
    docs, said,
    store: { get: async (path) => docs.get(path) ?? null, set: async (path, value) => { docs.set(path, value); } },
    slack: { dm: async (email, textFor) => { said.push([email, textFor('<@U>')]); return true; } },
    ownerEmail: 'owner@x.test', appUrl: 'https://haus.test/',
  };
}
const crash = { message: 'TypeError: x is not a function', stack: 'at f (index-AbCd1234.js:1:99)', page: 'finance', device: 'iPhone · Safari', build: 'index-AbCd1234.js' };

describe('a failure in Haus (SPEC 15.10)', () => {
  it('is kept once however often it happens, and told once a day', async () => {
    const d = deps();
    await recordCrash(d, crash, new Date('2026-12-30T10:00:00Z'));
    await recordCrash(d, crash, new Date('2026-12-30T12:00:00Z'));
    expect(d.docs.size).toBe(1);
    expect([...d.docs.values()][0]).toMatchObject({ count: 2, first: '2026-12-30T10:00:00.000Z', last: '2026-12-30T12:00:00.000Z' });
    expect(d.said).toHaveLength(1);
    expect(d.said[0][1]).toContain('x is not a function');
    await recordCrash(d, crash, new Date('2026-12-31T11:00:00Z'));
    expect(d.said).toHaveLength(2);
  });

  it('is the same one after a new publish renames the bundle', async () => {
    expect(await crashId(crash.message, crash.stack)).toBe(await crashId(crash.message, 'at f (index-ZyXw9876.js:7:12)'));
    expect(await crashId(crash.message, crash.stack)).not.toBe(await crashId('another', crash.stack));
  });

  it('takes nothing without words, and cuts what is too long', async () => {
    const d = deps();
    expect((await recordCrash(d, {})).status).toBe(400);
    await recordCrash(d, { message: 'm'.repeat(1000) });
    expect([...d.docs.values()][0].message).toHaveLength(300);
  });
});
