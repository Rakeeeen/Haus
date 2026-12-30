import { useMemo } from 'react';
import { byDate } from '@/domain/health/byDate';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { dayOf, monthKeyOf, shiftDay, streakOf } from '@/domain/health/log';
import { readWatch, type InBody, type Watch, type Weight } from '@/domain/health/watch';
import { DEFAULT_GOALS, DEFAULT_SETTINGS, type DoneDays, type Food, type HealthSettings, type MonthLog } from '@/domain/health/types';

const NO_MONTH: MonthLog = {};
const NO_FOODS: Food[] = [];
const NONE_DONE: DoneDays = {};

export interface Waist { date: string; cm: number }
export interface Profile { goalKg?: number; heightCm?: number }

const NO_WEIGHTS: Weight[] = [];
const NO_INBODY: InBody[] = [];
const NO_PROFILE: Profile = {};
const NO_WAIST: Waist[] = [];

/** A day's figure put in its place in a list kept oldest first; one of the same day is replaced. */
/** What the watch last said. It is written from outside the app (the sync), never here. */
export function useWatch(enabled = true): Watch | null {
  const [saved] = useFirebaseSync<Watch | null>('health_watch', null, enabled);
  return useMemo(() => readWatch(saved), [saved]);
}

const NO_WATER: Record<string, number> = {};

/** The glasses of the days before, by `toDateString()`, as Water keeps them. */
export const useWaterHistory = () => useFirebaseSync<Record<string, number>>('hydration_history', NO_WATER)[0];

const NO_FOCUS: Record<string, { minutes: number }> = {};

/** The focus of the days before, by `toDateString()`, as Focus keeps them. */
export const useFocusHistory = () => useFirebaseSync<Record<string, { minutes: number }>>('pomodoro_history', NO_FOCUS)[0];

/** His goals for steps, sleep and weight, each changed where it is shown. */
export function useGoals(enabled = true) {
  const [settings, setSettings] = useFirebaseSync<HealthSettings>('health_settings', DEFAULT_SETTINGS, enabled);
  const [profile, setProfile] = useFirebaseSync<Profile>('health_profile', NO_PROFILE, enabled);
  return {
    budget: settings.budget,
    setBudget: (budget: number) => setSettings((saved) => ({ ...saved, budget })),
    steps: settings.steps ?? DEFAULT_GOALS.steps,
    sleep: settings.sleep ?? DEFAULT_GOALS.sleep,
    weight: profile.goalKg,
    setSteps: (steps: number) => setSettings((saved) => ({ ...saved, steps })),
    setSleep: (sleep: number) => setSettings((saved) => ({ ...saved, sleep })),
    setWeight: (goalKg: number) => setProfile((saved) => ({ ...saved, goalKg })),
  };
}


/** His weights, waist and InBody readings, oldest first. */
export function useBodyRecords() {
  const [weights, setWeights] = useFirebaseSync<Weight[]>('health_weights', NO_WEIGHTS);
  const [inbody, setInbody] = useFirebaseSync<InBody[]>('health_inbody', NO_INBODY);
  const [profile] = useFirebaseSync<Profile>('health_profile', NO_PROFILE);
  const [waists, setWaists] = useFirebaseSync<Waist[]>('health_waist', NO_WAIST);
  const addWeight = (date: string, kg: number) => setWeights((saved) => byDate(saved, { date, kg }));
  const addWaist = (date: string, cm: number) => setWaists((saved) => byDate(saved, { date, cm }));
  /** A new result, and its weight on the line. */
  const addInBody = (scan: InBody) => {
    setInbody((saved) => byDate(saved, scan));
    setWeights((saved) => byDate(saved, { date: scan.date, kg: scan.kg, source: 'inbody' }));
  };
  return { weights, inbody, waists, addInBody, addWeight, addWaist, heightCm: profile.heightCm };
}

/** One earlier month of the log, for what is worked out over more than the two a day is read with. */
export const useLogMonth = (day: string) => useFirebaseSync<MonthLog>(monthKeyOf(day), NO_MONTH)[0];

/**
 * One day of Hamed's food log, with what it is read against: his foods, his calories, the days he closed. A month of days is
 * one saved value, so turning from day to day costs no read. `enabled: false` (a guest) neither listens nor reads.
 */
export function useHealthDay(day: string, today: string, enabled = true) {
  const [month, setMonth, ready] = useFirebaseSync<MonthLog>(monthKeyOf(day), NO_MONTH, enabled);
  // The month before this one, for "as yesterday" on the 1st and for what was eaten most.
  const [before] = useFirebaseSync<MonthLog>(monthKeyOf(shiftDay(`${day.slice(0, 7)}-01`, -1)), NO_MONTH, enabled);
  const [foods, setFoods, foodsReady] = useFirebaseSync<Food[]>('health_foods', NO_FOODS, enabled);
  const [settings, setSettings] = useFirebaseSync<HealthSettings>('health_settings', DEFAULT_SETTINGS, enabled);
  const [done, setDone] = useFirebaseSync<DoneDays>('health_done', NONE_DONE, enabled);
  const yesterday = shiftDay(day, -1);

  return {
    ready: ready && foodsReady,
    month, setMonth,
    months: [month, before],
    log: dayOf(month, day),
    yesterday: dayOf(month[yesterday] ? month : before, yesterday),
    foods, setFoods,
    budget: settings.budget,
    setBudget: (budget: number) => setSettings((saved) => ({ ...saved, budget })),
    closed: !!done[day],
    done, setDone,
    streak: streakOf(done, today),
  };
}
