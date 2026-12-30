import places from '@/constants/places.json';

/**
 * Where the prayer times are for (SPEC 2.1): a city picked from the list, or where the device said it is. Only a choice
 * is stored (`dashboard/prayer_place`); no one's whereabouts are written in the code.
 */
export interface PrayerPlace {
  /** A city's id, or "here". */
  id: string;
  latitude?: number;
  longitude?: number;
}

export const PRAYER_PLACE_KEY = 'prayer_place';
export const PLACES = places;
const DEFAULT = places[0];

/** Two places of about a kilometre: enough for prayer times, and no more than that is kept. */
export const roundCoordinate = (n: number): number => Math.round(n * 100) / 100;

const onEarth = (latitude: unknown, longitude: unknown): boolean =>
  typeof latitude === 'number' && typeof longitude === 'number' && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

export function placeOf(saved: PrayerPlace | null | undefined): { latitude: number; longitude: number } {
  if (saved?.id === 'here' && onEarth(saved.latitude, saved.longitude)) return { latitude: saved.latitude!, longitude: saved.longitude! };
  const { latitude, longitude } = places.find((p) => p.id === saved?.id) ?? DEFAULT;
  return { latitude, longitude };
}
