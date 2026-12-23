// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { markRead, noticeState, setKind, tell } from '@/lib/noticeStore';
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

describe('the list forgets', () => {
  it('drops what is more than 30 days old when something new arrives', () => {
    const day = 24 * 3600_000;
    tell([{ key: 'old', kind: 'tasks', title: 't', body: 'b', to: 'work' }], 1_000);
    tell([{ key: 'new', kind: 'tasks', title: 't', body: 'b', to: 'work' }], 1_000 + 31 * day);
    expect(noticeState().list.map((n) => n.key)).not.toContain('old');
    expect(noticeState().list.map((n) => n.key)).toContain('new');
  });
});
