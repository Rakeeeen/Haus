import { useEffect, useSyncExternalStore } from 'react';
import rules from '@/constants/dayRules.json';
import { storageKey } from '@/data/dataScope';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import { placeOf, PRAYER_PLACE_KEY, type PrayerPlace } from '@/domain/prayerPlace';

/** Today's prayer times for the chosen place, from the Aladhan API (method 5), kept in localStorage between visits. */
export interface PrayerData {
  times: PrayerTimes;
  /** The first answer for today has not arrived yet (what is shown is yesterday's, or nothing). */
  loading: boolean;
}

const TIMES_KEY = 'prayer_times';
const FETCHED_ON_KEY = 'prayer_fetched_on';
const API = 'https://api.aladhan.com/v1/timings';
/** Shared with the Worker, which closes the day by the same times. */
const { method } = rules.prayer;
/** While anything is listening, how often to check whether the date has changed and the times need fetching again. */
const NEW_DAY_CHECK_MS = 30 * 60_000;

function savedPlace(): PrayerPlace | null {
  try {
    return JSON.parse(localStorage.getItem(storageKey(PRAYER_PLACE_KEY)) ?? 'null') as PrayerPlace | null;
  } catch {
    return null;
  }
}
let place = placeOf(typeof localStorage === 'undefined' ? null : savedPlace());
/** What the times kept are of: the day, and the place. */
const stamp = () => `${new Date().toDateString()}@${place.latitude},${place.longitude}`;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readStored(): PrayerData {
  // No browser (a build step, a test in plain node): nothing saved, nothing yet.
  if (typeof localStorage === 'undefined') return { times: {}, loading: true };
  return {
    times: readJson<PrayerTimes>(TIMES_KEY, {}),
    loading: localStorage.getItem(FETCHED_ON_KEY) !== stamp(),
  };
}

/**
 * One shared copy for the whole app. Prayer times used to be fetched — and a one-second timer started — by every component that
 * asked for them (six of them), so the page fetched six times and the app re-rendered every second. Now the first listener
 * starts one fetch, everyone reads the same value, and it is fetched again only when the date changes.
 */
const store = {
  snapshot: readStored(),
  listeners: new Set<() => void>(),
  timer: null as ReturnType<typeof setInterval> | null,
  fetching: false,
};

function publish(next: PrayerData) {
  store.snapshot = next;
  store.listeners.forEach((listener) => listener());
}

async function load(): Promise<void> {
  if (store.fetching) return;
  store.fetching = true;
  const asked = stamp();
  try {
    const d = new Date();
    const date = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    const response = await fetch(`${API}/${date}?latitude=${place.latitude}&longitude=${place.longitude}&method=${method}`);
    const body = await response.json();
    if (body.code !== 200) return;
    const { timings } = body.data;
    localStorage.setItem(TIMES_KEY, JSON.stringify(timings));
    localStorage.setItem(FETCHED_ON_KEY, asked);
    publish({ times: timings, loading: false });
  } catch (error) {
    console.error('Failed to fetch prayer times', error);
  } finally {
    store.fetching = false;
    if (store.snapshot.loading) publish({ ...store.snapshot, loading: false });
  }
  // The place was changed while this was on its way.
  if (asked !== stamp()) void load();
}

const stale = () => localStorage.getItem(FETCHED_ON_KEY) !== stamp();

function moveTo(latitude: number, longitude: number): void {
  if (latitude === place.latitude && longitude === place.longitude) return;
  place = { latitude, longitude };
  if (store.listeners.size && stale()) void load();
}

function subscribe(listener: () => void): () => void {
  store.listeners.add(listener);
  if (store.listeners.size === 1) {
    if (store.snapshot.loading || stale()) void load();
    store.timer = setInterval(() => { if (stale()) void load(); }, NEW_DAY_CHECK_MS);
  }
  return () => {
    store.listeners.delete(listener);
    if (store.listeners.size === 0 && store.timer) {
      clearInterval(store.timer);
      store.timer = null;
    }
  };
}

/** Today's prayer times (the same value everywhere; see above). */
export function usePrayer(): PrayerData {
  const [saved] = useFirebaseSync<PrayerPlace | null>(PRAYER_PLACE_KEY, null);
  const { latitude, longitude } = placeOf(saved);
  useEffect(() => moveTo(latitude, longitude), [latitude, longitude]);
  return useSyncExternalStore(subscribe, () => store.snapshot);
}

/** Forgets what was loaded and starts again from localStorage — for tests. */
export function resetPrayerStoreForTests(): void {
  place = placeOf(savedPlace());
  store.snapshot = readStored();
  store.fetching = false;
  if (store.timer) clearInterval(store.timer);
  store.timer = null;
  store.listeners.clear();
}
