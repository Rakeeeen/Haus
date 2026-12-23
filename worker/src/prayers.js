// Today's Fajr and Maghrib as moments, from the same service, place and method the app uses (src/data/usePrayer.ts).
import { cairoDay } from './taskRules.js';

const API = 'https://api.aladhan.com/v1/timings';
const PLACE = 'latitude=31.0379&longitude=31.3815&method=5';

/** How far Cairo is ahead of UTC at `now`, in ms (summer time moves it). */
function cairoOffset(now) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    .formatToParts(now).map((p) => [p.type, Number(p.value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - Math.floor(now.getTime() / 60_000) * 60_000;
}

export function prayers(store, fetchImpl = fetch) {
  return async (now) => {
    const day = cairoDay(now);
    let saved = await store.get('push_state/prayers');
    if (saved?.day !== day) {
      const [year, month, date] = day.split('-');
      const response = await fetchImpl(`${API}/${date}-${month}-${year}?${PLACE}`);
      if (!response.ok) throw new Error(`Prayer times ${response.status}`);
      const { timings } = (await response.json()).data;
      saved = { day, Fajr: timings.Fajr, Maghrib: timings.Maghrib };
      await store.set('push_state/prayers', saved);
    }
    const at = (clock) => { const [h, m] = clock.split(':').map(Number); const [y, mo, d] = day.split('-').map(Number); return Date.UTC(y, mo - 1, d, h, m) - cairoOffset(now); };
    return { fajr: at(saved.Fajr), maghrib: at(saved.Maghrib) };
  };
}
