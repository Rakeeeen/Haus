import { describe, expect, it, vi } from 'vitest';
import { syncHealth } from './health.js';

// Made-up figures in the shape Google Health answers with.
const answers = {
  'heart-rate': { dataPoints: [{ heartRate: { sampleTime: { physicalTime: '2026-03-02T10:00:00Z' }, beatsPerMinute: '72' } }] },
  steps: { rollupDataPoints: [{ civilStartTime: { date: { year: 2026, month: 3, day: 2 } }, steps: { countSum: '4100' } }] },
  'total-calories': { rollupDataPoints: [{ civilStartTime: { date: { year: 2026, month: 3, day: 2 } }, totalCalories: { kcalSum: 1500.6 } }] },
  sleep: { dataPoints: [{ sleep: { interval: { startTime: '2026-03-01T22:00:00Z', endTime: '2026-03-02T04:00:00Z' }, summary: { minutesAsleep: '340', stagesSummary: [{ type: 'DEEP', minutes: '60' }] } } }] },
  'daily-resting-heart-rate': { dataPoints: [{ dailyRestingHeartRate: { date: { year: 2026, month: 3, day: 9 }, beatsPerMinute: '61' } }, { dailyRestingHeartRate: { date: { year: 2026, month: 3, day: 8 }, beatsPerMinute: '63' } }] },
  'daily-heart-rate-variability': { dataPoints: [{ dailyHeartRateVariability: { date: { year: 2026, month: 3, day: 9 }, averageHeartRateVariabilityMilliseconds: 55.4 } }] },
};
answers['daily-sleep-temperature-derivations'] = { dataPoints: [{ dailySleepTemperatureDerivations: { date: { year: 2026, month: 3, day: 9 }, nightlyTemperatureCelsius: 34.07, baselineTemperatureCelsius: 34.5 } }] };
answers.exercise = { dataPoints: [{ exercise: { interval: { startTime: '2026-03-02T07:00:00Z', endTime: '2026-03-02T07:40:00Z' }, exerciseType: 'WALKING', displayName: 'Walking', activeDuration: '1800s', metricsSummary: { caloriesKcal: 120.4, steps: '3100', distanceMillimeters: 2_100_000 } } }] };
const minute = (at, rate) => ({ startTime: at, heartRate: { beatsPerMinuteAvg: rate } });
answers['heart-rate/dataPoints:rollUp'] = { rollupDataPoints: [minute('2026-03-02T09:59:00Z', 90.4), minute('2026-03-02T09:58:00Z', 70)] };
const google = (refused = []) => vi.fn(async (path) => {
  const type = path.split('/')[0];
  if (refused.includes(type)) throw new Error(`Google Health ${type}: 429`);
  return answers[path] ?? answers[type];
});
const database = (value) => {
  const docs = value ? { 'dashboard/health_watch': { value } } : {};
  return { docs, get: async (path) => docs[path] ?? null, set: vi.fn(async (path, doc) => { docs[path] = doc; }) };
};
const at = (minute) => Date.parse(`2026-03-02T10:${minute}:00Z`);

describe('the watch sync', () => {
  it('asks for everything the first time and stores it as Haus reads it', async () => {
    const store = database();
    expect(await syncHealth({ store, api: google() }, at('07'))).toBe(true);
    expect(store.docs['dashboard/health_watch'].value).toEqual({
      readAt: '2026-03-02T10:07:00.000Z',
      heart: { bpm: 72, at: '2026-03-02T10:00:00Z', recent: [72], trend: [70, 90] },
      usual: { 12: 72 },
      resting: 61,
      hrv: 55,
      nights: [{ start: '2026-03-01T22:00:00Z', end: '2026-03-02T04:00:00Z', asleep: 340, stages: [{ type: 'DEEP', minutes: 60 }] }],
      days: { '2026-03-02': { steps: 4100, burn: 1501 }, '2026-03-08': { resting: 63 }, '2026-03-09': { resting: 61, hrv: 55, temp: -0.4 } },
      workouts: [{ start: '2026-03-02T07:00:00Z', type: 'WALKING', name: 'Walking', minutes: 30, kcal: 120, steps: 3100, metres: 2100 }],
    });
  });

  it('asks only for what moves in between, and writes nothing when nothing moved', async () => {
    const store = database();
    await syncHealth({ store, api: google() }, at('07'));
    const api = google();
    expect(await syncHealth({ store, api }, at('08'))).toBe(false);
    expect(api.mock.calls.map(([path]) => path.split('/')[0]).sort()).toEqual(['heart-rate', 'heart-rate', 'steps', 'total-calories']);
    expect(store.set).toHaveBeenCalledTimes(1);
  });

  it('leaves out a heart sample with no rate', async () => {
    const api = google();
    const broken = { dataPoints: [{ heartRate: { sampleTime: { physicalTime: '2026-03-02T10:01:00Z' } } }, ...answers['heart-rate'].dataPoints] };
    const store = database();
    await syncHealth({ store, api: async (path) => (path.startsWith('heart-rate/dataPoints?') ? broken : api(path)) }, at('05'));
    expect(store.docs['dashboard/health_watch'].value.heart).toMatchObject({ bpm: 72, at: '2026-03-02T10:00:00Z' });
  });

  it('keeps what it had for a part Google refuses', async () => {
    const store = database({ nights: [], days: { '2026-03-01': { steps: 900 } }, resting: 58 });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await syncHealth({ store, api: google(['sleep', 'daily-resting-heart-rate']) }, at('15'));
    const { value } = store.docs['dashboard/health_watch'];
    expect(value.resting).toBe(58);
    expect(value.days['2026-03-01']).toEqual({ steps: 900 });
    expect(value.hrv).toBe(55);
  });

  it('follows the pages of sleep', async () => {
    const store = database();
    const one = google();
    const older = { dataPoints: [{ sleep: { interval: { startTime: '2026-02-28T22:00:00Z', endTime: '2026-03-01T04:00:00Z' }, summary: { minutesAsleep: '300' } } }] };
    const api = vi.fn(async (path) => (path === 'sleep/dataPoints?pageSize=14' ? { ...answers.sleep, nextPageToken: 'more' } : path.includes('pageToken') ? older : one(path)));
    await syncHealth({ store, api }, at('07'));
    expect(store.docs['dashboard/health_watch'].value.nights).toHaveLength(2);
    expect(api.mock.calls.map(([path]) => path)).toContain('sleep/dataPoints?pageSize=14&pageToken=more');
  });
});

