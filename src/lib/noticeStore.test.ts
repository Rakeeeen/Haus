// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { clearBefore, markRead, noticeState, setKind, tell } from '@/lib/noticeStore';
import type { Notice } from '@/domain/notices';

const notice = (key: string, kind: Notice['kind'] = 'water'): Notice => ({ key, kind, title: 't', body: 'b', to: 'water' });

describe('the notice store', () => {
  it('tells a thing once, keeps what was asked to be quiet out, and remembers what was read', () => {
    expect(tell([notice('a')], 1)).toMatchObject([{ key: 'a', read: false }]);
    expect(tell([notice('a')], 2)).toEqual([]);
    setKind('tasks', false);
    expect(tell([notice('b', 'tasks')], 3)).toEqual([]);
    setKind('tasks', true);
    expect(tell([notice('b', 'tasks')], 4)).toHaveLength(1);
    markRead();
    expect(noticeState().list.every((n) => n.read)).toBe(true);
    expect(JSON.parse(localStorage.getItem('haus.notices') ?? '{}').said).toEqual(['a', 'b']);
  });
});

describe('the list is cleared (SPEC 11.8)', () => {
  it('drops what was told before the given moment, and never says it again', () => {
    const told = (key: string, at: number) => tell([{ key, kind: 'tasks', title: 't', body: 'b', to: 'work' }], at);
    told('before', 1_000);
    told('after', 3_000);
    clearBefore(2_000);
    expect(noticeState().list.map((n) => n.key)).toEqual(expect.arrayContaining(['after']));
    expect(noticeState().list.map((n) => n.key)).not.toContain('before');
    expect(told('before', 4_000)).toEqual([]);
  });
});
