// What Hamed's watch told Google Health, brought into `dashboard/health_watch` (Haus reads it live). Heart rate, steps and
// burn are asked every minute; sleep, resting rate and HRV, which change once a day, every quarter of an hour. Google allows
// a person 300 asks a minute; this makes at most eight. The document is written only when a figure has changed, so a quiet
// watch costs no database writes and no reads on open screens.
const API = 'https://health.googleapis.com/v4/users/me';
const DOC = 'dashboard/health_watch';
/** Days of steps and burn kept. */
const KEPT_DAYS = 30;
const BACK_DAYS = 14;
const DAY = 86_400_000;

/** An access token from the long-lived one he gave when he signed in (`health-signin.mjs`). */
export async function healthToken(env, fetchImpl = fetch) {
  const response = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: env.GOOGLE_HEALTH_CLIENT_ID, client_secret: env.GOOGLE_HEALTH_CLIENT_SECRET, refresh_token: env.GOOGLE_HEALTH_REFRESH_TOKEN }),
  });
  const got = await response.json();
  if (!response.ok) throw new Error(`Google Health sign-in: ${got.error_description || got.error}`);
  return got.access_token;
}

/** The date in Cairo, `YYYY-MM-DD`: his days, wherever the Worker happens to run. */
const cairoDay = (at) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(at);
const civil = (day) => { const [year, month, date] = day.split('-').map(Number); return { date: { year, month, day: date } }; };
const keyOf = ({ year, month, day }) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** Asks Google Health; a refusal is thrown, so that part keeps what it had. */
export const healthApi = (token, fetchImpl = fetch) => async (path, body) => {
  const response = await fetchImpl(`${API}/dataTypes/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Google Health ${path.split('/')[0]}: ${response.status}`);
  return response.json();
};

/** A figure a day, from `from` to today: `[day, value]`. */
async function daily(api, type, field, read, from, now) {
  const range = { start: civil(from), end: civil(cairoDay(now + DAY)) };
  const got = await api(`${type}/dataPoints:dailyRollUp`, { range, windowSizeDays: 1 });
  return (got.rollupDataPoints ?? []).map((point) => [keyOf(point.civilStartTime.date), Math.round(Number(read(point[field])))]);
}

/** A figure a day that Google dates itself (resting rate, variability, temperature), the last month of them, oldest first. */
async function dated(api, type, field, read) {
  const got = await api(`${type}/dataPoints?pageSize=${KEPT_DAYS}`);
  return (got.dataPoints ?? []).map((point) => point[field]).filter((v) => v?.date)
    .map((v) => [keyOf(v.date), read(v)]).filter(([, value]) => Number.isFinite(value))
    .sort(([a], [b]) => a.localeCompare(b));
}
/** A rate or a time is above nothing, and whole. */
const whole = (value) => (Number(value) > 0 ? Math.round(Number(value)) : NaN);
/** How far the night's skin temperature stood from what is usual for him, to a tenth of a degree. */
const offBaseline = (v) => (v.nightlyTemperatureCelsius && v.baselineTemperatureCelsius
  ? Math.round((v.nightlyTemperatureCelsius - v.baselineTemperatureCelsius) * 10) / 10 : NaN);

/** How many workouts are kept. */
const KEPT_WORKOUTS = 10;
const workoutOf = ({ exercise }) => {
  const { caloriesKcal, steps, distanceMillimeters } = exercise.metricsSummary ?? {};
  return {
    start: exercise.interval.startTime,
    type: exercise.exerciseType ?? 'OTHER',
    name: exercise.displayName ?? '',
    minutes: Math.round((parseFloat(exercise.activeDuration ?? '0') || (Date.parse(exercise.interval.endTime) - Date.parse(exercise.interval.startTime)) / 1000) / 60),
    ...(caloriesKcal ? { kcal: Math.round(Number(caloriesKcal)) } : {}),
    ...(steps ? { steps: Number(steps) } : {}),
    ...(distanceMillimeters ? { metres: Math.round(Number(distanceMillimeters) / 1000) } : {}),
  };
};

/** His latest walks and other workouts, newest first. */
async function workouts(api) {
  const got = await api(`exercise/dataPoints?pageSize=${KEPT_WORKOUTS}`);
  return (got.dataPoints ?? []).filter((point) => point.exercise?.interval?.startTime).map(workoutOf)
    .sort((a, b) => b.start.localeCompare(a.start)).slice(0, KEPT_WORKOUTS);
}

/** Such a figure kept by its day. */
const byItsDay = (name, rows) => rows.length > 0 && ((w) => ({ ...w, days: put(w.days, rows, name) }));
/** And the newest of them on its own as well, for what shows only the latest. */
const byItsDayAndNewest = (name, rows) => rows.length > 0 && ((w) => ({ ...byItsDay(name, rows)(w), [name]: rows[rows.length - 1][1] }));

const nightOf = ({ sleep }) => ({
  start: sleep.interval.startTime,
  end: sleep.interval.endTime,
  asleep: Number(sleep.summary?.minutesAsleep ?? 0),
  stages: (sleep.summary?.stagesSummary ?? []).map(({ type, minutes }) => ({ type, minutes: Number(minutes) })),
});

/** The last hour of his heart, an average to each minute, oldest first. Empty where Google's answer holds none. */
async function lastHour(api, now) {
  const range = { startTime: new Date(now - 60 * 60_000).toISOString(), endTime: new Date(now).toISOString() };
  const got = await api('heart-rate/dataPoints:rollUp', { range, windowSize: '60s' });
  return (got.rollupDataPoints ?? [])
    .map((point) => ({ at: point.startTime, rate: Number(Object.entries(point.heartRate ?? {}).find(([name]) => /avg/i.test(name))?.[1]) }))
    .filter((minute) => minute.rate > 0)
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((minute) => Math.round(minute.rate));
}

/** How many of the last samples are kept for the rhythm on screen: about a minute of them. */
const RECENT = 30;
const cairoHour = (at) => String(Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hourCycle: 'h23' }).format(new Date(at))));

/**
 * His heart: the newest rate, the last minute of samples (oldest first), and what is usual for him at that hour of the day,
 * a slow average that Haus falls back on when the watch has not been heard from.
 */
async function heartbeat(api, now) {
  // A sample with no rate or no time is not a sample: stored, it would show as "NaN" on the health page.
  const points = ((await api('heart-rate/dataPoints?pageSize=60')).dataPoints ?? [])
    .filter((p) => Number(p.heartRate?.beatsPerMinute) > 0 && p.heartRate?.sampleTime?.physicalTime);
  if (!points.length) return undefined;
  const trend = await lastHour(api, now).catch((error) => (console.error(error.message), undefined));
  const rates = points.map((p) => Number(p.heartRate.beatsPerMinute));
  const at = points[0].heartRate.sampleTime.physicalTime;
  return (watch) => {
    if (watch.heart?.at === at && watch.heart.recent && (watch.heart.trend || !trend?.length)) return watch;
    const hour = cairoHour(at);
    const mean = rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
    const before = watch.usual?.[hour];
    return {
      ...watch,
      heart: { bpm: rates[0], at, recent: rates.slice(0, RECENT).reverse(), ...(trend?.length ? { trend } : {}) },
      usual: { ...watch.usual, [hour]: Math.round(before ? before * 0.9 + mean * 0.1 : mean) },
    };
  };
}

/** Sleep, newest first: two weeks' worth, or `want`. Google hands them a few to a page, so the pages are followed. */
async function sleeps(api, want = 14) {
  const nights = [];
  let pageToken = '';
  for (let page = 0; page < 10 && nights.length < want; page++) {
    const got = await api(`sleep/dataPoints?pageSize=14${pageToken ? `&pageToken=${pageToken}` : ''}`);
    nights.push(...(got.dataPoints ?? []).map(nightOf));
    pageToken = got.nextPageToken;
    if (!pageToken) break;
  }
  return nights;
}

/** How many sleeps are kept, to be turned back through. */
const KEPT_NIGHTS = 90;

/** The stored nights with the newly read ones over them (one that started at the same moment is the same sleep). */
function withNights(kept, read) {
  const byStart = new Map([...kept, ...read].map((night) => [night.start, night]));
  return [...byStart.values()].sort((a, b) => b.start.localeCompare(a.start)).slice(0, KEPT_NIGHTS);
}

/** The asks, each with how it changes what is stored. `slow` ones move once a day. */
const parts = (api, now, from, have) => [
  { run: () => heartbeat(api, now) },
  { run: async () => { const rows = await daily(api, 'steps', 'steps', (s) => s.countSum, from, now); return (w) => ({ ...w, days: put(w.days, rows, 'steps') }); } },
  { run: async () => { const rows = await daily(api, 'total-calories', 'totalCalories', (c) => c.kcalSum, from, now); return (w) => ({ ...w, days: put(w.days, rows, 'burn') }); } },
  // While few are stored, a longer read once fills in the weeks before.
  { slow: true, run: async () => { const nights = await sleeps(api, have < 30 ? 60 : 14); return nights.length > 0 && ((w) => ({ ...w, nights: withNights(w.nights, nights) })); } },
  { slow: true, run: async () => byItsDayAndNewest('resting', await dated(api, 'daily-resting-heart-rate', 'dailyRestingHeartRate', (r) => whole(r.beatsPerMinute))) },
  { slow: true, run: async () => byItsDayAndNewest('hrv', await dated(api, 'daily-heart-rate-variability', 'dailyHeartRateVariability', (v) => whole(v.averageHeartRateVariabilityMilliseconds))) },
  { slow: true, run: async () => byItsDay('temp', await dated(api, 'daily-sleep-temperature-derivations', 'dailySleepTemperatureDerivations', offBaseline)) },
  { slow: true, run: async () => { const list = await workouts(api); return list.length > 0 && ((w) => ({ ...w, workouts: list })); } },
];

function put(days, rows, name) {
  const next = { ...days };
  for (const [day, value] of rows) next[day] = { ...next[day], [name]: value };
  return Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)).slice(-KEPT_DAYS));
}

/** The same figures, whatever order their keys came back in from the database. */
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);

/**
 * Brings the watch's figures up to date. Every quarter hour (and the first time) it asks for everything over two weeks; the
 * other minutes, only what moves through the day. A part Google refuses is left as it was and named in the log.
 */
export async function syncHealth({ store, api }, now = Date.now()) {
  const stored = (await store.get(DOC))?.value;
  const full = !stored || new Date(now).getUTCMinutes() % 15 === 0;
  const from = cairoDay(full ? now - (BACK_DAYS - 1) * DAY : now);
  const asked = await Promise.allSettled(parts(api, now, from, stored?.nights?.length ?? 0).filter((part) => full || !part.slow).map((part) => part.run()));
  asked.filter((r) => r.status === 'rejected').forEach((r) => console.error(r.reason?.message ?? r.reason));

  const before = stored ?? { nights: [], days: {} };
  const after = asked.reduce((watch, r) => (r.status === 'fulfilled' && r.value ? r.value(watch) : watch), before);
  const { readAt: _then, ...was } = before;
  const { readAt: _now, ...is } = after;
  if (same(was, is)) return false;
  const at = new Date(now).toISOString();
  await store.set(DOC, { value: { ...after, readAt: at }, updatedAt: at });
  return true;
}
