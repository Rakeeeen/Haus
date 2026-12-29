import { describe, expect, it } from 'vitest';
import { closesDue } from '@/domain/dayCloses';

const times = { Fajr: '05:00', Maghrib: '17:00', Isha: '18:30' };
const at = (hhmm: string, day = 15) => new Date(`2026-12-${day}T${hhmm}:00`);
const key = (day: number) => new Date(2026, 11, day).toDateString();
const due = (role: 'owner' | 'guest', now: Date) => closesDue(role, times, now).map((c) => `${c.marker} ${c.day}`);

describe('which closes are due (SPEC 2.5), for any device and the server alike', () => {
  it('Hamed: water closes at Maghrib, focus at Isha, the focus night at Fajr', () => {
    expect(due('owner', at('17:01'))).toEqual([`system_last_reset_date ${key(15)}`, `system_focus_night_closed ${key(14)}`]);
    expect(due('owner', at('18:31'))).toEqual([`system_last_reset_date ${key(15)}`, `system_last_pomo_reset_date ${key(15)}`, `system_focus_night_closed ${key(14)}`]);
    expect(due('owner', at('02:00', 16))).toEqual([`system_last_reset_date ${key(15)}`]);
  });
  it('a guest: the day before closes once the date has turned', () => {
    expect(due('guest', at('00:05', 16))).toEqual([`system_guest_water_closed ${key(15)}`, `system_guest_focus_closed ${key(15)}`]);
  });
  it('closes the water from the saved count, once', () => {
    const [water] = closesDue('owner', times, at('17:01'));
    expect(water.keys).toEqual(['system_last_reset_date', 'hydration_glasses', 'hydration_history']);
    expect(water.compute({ hydration_glasses: 7, hydration_history: {} })).toEqual({ system_last_reset_date: key(15), hydration_glasses: 0, hydration_history: { [key(15)]: 7 } });
    expect(water.compute({ system_last_reset_date: key(15), hydration_glasses: 2 })).toBeNull();
  });
  it('a guest’s first time only notes the day: nothing says which day the counter holds', () => {
    const [water] = closesDue('guest', times, at('00:05', 16));
    expect(water.compute({ hydration_glasses: 7 })).toEqual({ system_guest_water_closed: key(15) });
  });
});
