import { describe, expect, it } from 'vitest';
import { PLACES, placeOf, roundCoordinate } from '@/domain/prayerPlace';

describe('where the prayer times are for (SPEC 2.1)', () => {
  it('is Cairo until a place is picked, then that city', () => {
    expect(placeOf(null)).toEqual({ latitude: 30.04, longitude: 31.24 });
    expect(placeOf({ id: 'luxor' })).toEqual({ latitude: 25.69, longitude: 32.64 });
    expect(placeOf({ id: 'atlantis' })).toEqual(placeOf(null));
  });

  it('takes where the device is, if it makes sense', () => {
    expect(placeOf({ id: 'here', latitude: 21.5, longitude: 39.2 })).toEqual({ latitude: 21.5, longitude: 39.2 });
    expect(placeOf({ id: 'here', latitude: 200, longitude: 0 })).toEqual(placeOf(null));
    expect(roundCoordinate(31.037912)).toBe(31.04);
  });

  it('names every city once', () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
  });
});
