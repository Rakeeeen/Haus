import { describe, expect, it } from 'vitest';
import { isExpired, restamped, trashId, withItem } from '@/domain/trash';

describe('the trash', () => {
  it('keeps a thing for a month', () => {
    const at = '2026-12-01T00:00:00.000Z';
    expect(isExpired({ at }, new Date('2026-12-30T00:00:00Z'))).toBe(false);
    expect(isExpired({ at }, new Date('2027-01-02T00:00:00Z'))).toBe(true);
  });

  it('files a document under where it was, and stamps only what carries a stamp', () => {
    expect(trashId('work_tasks/a/comments/b')).toBe('work_tasks_a_comments_b');
    expect(restamped({ a: 1, updatedAt: 'old' }, 'now')).toEqual({ a: 1, updatedAt: 'now' });
    expect(restamped({ a: 1 }, 'now')).toEqual({ a: 1 });
  });

  it('puts one thing back in its list, once', () => {
    const month = { '2026-12-15': { items: [{ id: 'x' }] } };
    const back = withItem(month, ['2026-12-15', 'items'], { id: 'y' });
    expect(back).toEqual({ '2026-12-15': { items: [{ id: 'x' }, { id: 'y' }] } });
    expect(withItem(back, ['2026-12-15', 'items'], { id: 'y' })).toEqual(back);
    expect(withItem(undefined, [], { date: '2026-12-01' })).toEqual([{ date: '2026-12-01' }]);
  });
});
