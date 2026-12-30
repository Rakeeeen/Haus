import { describe, expect, it } from 'vitest';
import { ringSound, takeRing } from '@/domain/rings';

const MIN = 60_000;
const now = 1_000 * MIN;

describe('one device rings (SPEC 11.7)', () => {
  it('gives a thing to the first device that asks, and to no other', () => {
    const first = takeRing({}, 'task-new:t1', 'mac', now)!;
    expect(first['task-new:t1']).toEqual({ by: 'mac', at: now });
    expect(takeRing(first, 'task-new:t1', 'phone', now + 5 * MIN)).toBeNull();
    expect(takeRing(first, 'task-new:t2', 'phone', now)).not.toBeNull();
  });

  it('counts water reminders as one thing for a while: each device words its own', () => {
    const mac = takeRing({}, `water:${now}`, 'mac', now)!;
    expect(takeRing(mac, `water:${now + 2 * MIN}`, 'phone', now + 2 * MIN)).toBeNull();
    // The next hour's reminder is a new one, for whoever asks first.
    expect(takeRing(mac, `water:${now + 50 * MIN}`, 'phone', now + 50 * MIN)).not.toBeNull();
    // Its follow-up is its own thing.
    expect(takeRing(mac, `water-nag:${now}`, 'phone', now + 10 * MIN)).not.toBeNull();
  });

  it('forgets what is two days old', () => {
    const old = takeRing({}, 'focus:a', 'mac', now)!;
    expect(Object.keys(takeRing(old, 'focus:b', 'mac', now + 3 * 24 * 60 * MIN)!)).toEqual(['focus:b']);
  });
});

describe('ringSound', () => {
  it('gives money the piano, the focus timer the clock and the rest the guitar', () => {
    expect(ringSound([{ kind: 'money' }])).toBe('money');
    expect(ringSound([{ kind: 'water' }, { kind: 'subscriptions' }])).toBe('money');
    expect(ringSound([{ kind: 'focus' }, { kind: 'money' }])).toBe('money');
    expect(ringSound([{ kind: 'tasks' }, { kind: 'focus' }])).toBe('focus');
    expect(ringSound([{ kind: 'water' }, { kind: 'tasks' }])).toBe('plain');
    expect(ringSound([])).toBe('plain');
  });
});
