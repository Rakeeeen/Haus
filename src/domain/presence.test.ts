import { describe, expect, it } from 'vitest';
import { isOnline, pageName, presenceLine } from '@/domain/presence';

describe('presence', () => {
  it('names pages', () => {
    expect(pageName('/')).toBe('Home');
    expect(pageName('/work/projects/abc')).toBe('A project');
  });

  it('counts someone gone soon after their tab falls silent', () => {
    const now = new Date('2026-11-28T12:00:00Z');
    expect(isOnline('2026-11-28T11:59:00Z', now)).toBe(true);
    expect(isOnline('2026-11-28T11:58:00Z', now)).toBe(false);
  });
});

describe('presenceLine', () => {
  const now = new Date(2026, 10, 28, 15, 0);
  it('says online and where, or offline and since when', () => {
    expect(presenceLine(undefined, now)).toBe('Offline');
    expect(presenceLine({ at: new Date(2026, 10, 28, 14, 59).toISOString(), page: 'Water' }, now)).toBe('Online · Water');
    expect(presenceLine({ at: new Date(2026, 10, 28, 13, 5).toISOString(), page: 'Water' }, now)).toMatch(/^Offline · seen 1:05/);
  });
});
