import { describe, it, expect } from 'vitest';
import { noticeFor, isToAnnounce } from './focusNotifications.js';

const event = (over = {}) => ({ id: 'e1', type: 'focus_complete', focusMinutes: 25, overtimeSeconds: 0, at: new Date(1_000_000).toISOString(), ...over });

describe('noticeFor', () => {
  it('a finished timer asks for a break', () => {
    expect(noticeFor(event({ type: 'focus_timer_up' }))).toMatchObject({ title: 'Time Up', details: [['Focus', '25m']] });
  });

  it('a logged session adds the overtime to the goal', () => {
    const notice = noticeFor(event({ overtimeSeconds: 7 * 60 + 5 }));
    expect(notice.text).toContain('32m');
    expect(notice.details).toEqual([['Goal', '25m'], ['Overtime', '7m 5s']]);
  });

  it('a session ended early reports the minutes really focused, not the goal', () => {
    const notice = noticeFor(event({ focusedMinutes: 12 }));
    expect(notice.text).toContain('12m');
    expect(notice.text).not.toContain('25m');
    expect(notice.details).toEqual([['Goal', '25m'], ['Focused', '12m']]);
  });

  it('a session with no overtime says so', () => {
    expect(noticeFor(event()).details[1]).toEqual(['Overtime', '0m 0s']);
  });

  it('the end of a break sends you back to work', () => {
    expect(noticeFor(event({ type: 'break_complete' })).title).toBe('Back to Work');
  });

  it('an event it does not know has no message', () => {
    expect(noticeFor(event({ type: 'focus_started' }))).toBeNull();
  });
});

describe('isToAnnounce', () => {
  const now = 1_000_000 + 30_000;

  it('announces a new, recent event', () => {
    expect(isToAnnounce(event(), null, now)).toBe(true);
  });

  it('never announces the same event twice', () => {
    expect(isToAnnounce(event(), 'e1', now)).toBe(false);
  });

  it('skips one that is stale — written while the bot was off', () => {
    expect(isToAnnounce(event(), null, 1_000_000 + 3 * 60_000)).toBe(false);
  });

  it('ignores an empty document', () => {
    expect(isToAnnounce(null, null, now)).toBe(false);
  });
});
