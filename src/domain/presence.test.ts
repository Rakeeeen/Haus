import { describe, expect, it } from 'vitest';
import { focusText, isOnline, pageName, pressedText, presenceLine, waterText } from '@/domain/presence';

describe('presence sentences', () => {
  it('names pages', () => {
    expect(pageName('/')).toBe('Home');
    expect(pageName('/work/projects/abc')).toBe('A project');
  });

  it('says what a press was on, and nothing for an unlabelled one', () => {
    expect(pressedText('  Add\n Glass ', 'Water')).toBe('Pressed “Add Glass” on Water');
    expect(pressedText('  ', 'Water')).toBeNull();
  });

  it('says where the water stands', () => {
    expect(waterText(5, 6)).toBe('Drank water — now 6 of 12 (50%)');
    expect(waterText(6, 6)).toBeNull();
  });

  it('follows the timer', () => {
    expect(focusText({ running: false, mode: 'focus' }, { running: true, mode: 'focus' })).toBe('Started the focus timer');
    expect(focusText({ running: true, mode: 'focus' }, { running: false, mode: 'focus' })).toBe('Stopped the focus timer');
  });

  it('counts someone gone after six silent minutes', () => {
    const now = new Date('2026-11-28T12:00:00Z');
    expect(isOnline('2026-11-28T11:58:00Z', now)).toBe(true);
    expect(isOnline('2026-11-28T11:50:00Z', now)).toBe(false);
  });
});

describe('presenceLine', () => {
  const now = new Date(2026, 10, 28, 15, 0);
  it('says online and where, or offline and since when', () => {
    expect(presenceLine(undefined, now)).toBe('Offline');
    expect(presenceLine({ at: new Date(2026, 10, 28, 14, 58).toISOString(), page: 'Water' }, now)).toBe('Online · Water');
    expect(presenceLine({ at: new Date(2026, 10, 28, 13, 5).toISOString(), page: 'Water' }, now)).toMatch(/^Offline · seen 1:05/);
  });
});
