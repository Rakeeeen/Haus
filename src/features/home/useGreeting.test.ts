// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGreeting } from '@/features/home/useGreeting';

const times = { Fajr: '05:15', Sunrise: '06:45', Dhuhr: '11:55', Asr: '14:40', Maghrib: '17:00', Isha: '18:25' };
const at = (clock: string) => new Date(`2026-12-23T${clock}:00`);
const greet = (now: Date) => renderHook(() => useGreeting({ isOwner: false, guestFirstName: 'Sara', now, times })).result.current;

beforeEach(() => localStorage.clear());

describe('useGreeting', () => {
  it('keeps the same line for the whole part of the day, with the name held to it', () => {
    const first = greet(at('08:00'));
    expect(greet(at('09:30'))).toEqual(first);
    expect(first.name).toBe('Sara');
    expect(first.before.endsWith(' ')).toBe(false);
  });

  it('counts down before a prayer under one id, so only the number changes', () => {
    const fifteen = greet(at('14:26'));
    const ten = greet(at('14:31'));
    expect([fifteen.count?.value, ten.count?.value]).toEqual([15, 10]);
    expect(ten.id).toBe(fifteen.id);
    expect(ten.name).toBe('Sara');
  });
});
