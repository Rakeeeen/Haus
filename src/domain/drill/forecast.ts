import { addDays } from '@/domain/drill/calendar';
import { hash } from '@/domain/drill/random';
import type { DrillState, Forecast, MissReason } from '@/domain/drill/types';

/**
 * The book of forecasts. Each morning he may make one: about something outside his hands (a forecast about his own task
 * measures his will, not his judgement). Haus offers one on the gold price, which it settles itself; or he writes his
 * own, which comes back on its morning to be marked. Over weeks this shows whether his 70% comes true about 70% of the time.
 */

/** The confidences offered. Under 50% is "I expect it not to happen". */
export const CONFIDENCES: readonly number[] = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95];

/** His own forecasts whose day has come and that he hasn't marked yet (gold ones wait for a price instead). */
export function dueForecasts(state: DrillState, day: string): Forecast[] {
  return state.forecasts.filter((f) => !f.gold && f.outcome === undefined && f.due <= day);
}

/**
 * This morning's settle list: his own due ones, and whatever was settled today (marked by him, so a reload keeps it with
 * its answer, or settled by Haus from the gold price).
 */
export function settleList(state: DrillState, day: string): Forecast[] {
  return state.forecasts.filter((f) => (!f.gold && f.outcome === undefined && f.due <= day) || f.settled === day);
}

/** The gold price as the session reads it: the 21-karat gram in EGP, and the session day it was fetched on. */
export interface GoldReading {
  price21: number;
  day: string;
}

/** A gold forecast is a week out; its line sits at today's price or a little either side, the same all day. */
const GOLD_DAYS = 7;
const GOLD_STEPS: readonly number[] = [-0.02, -0.01, 0, 0.01, 0.02];

export interface GoldIdea {
  text: string;
  line: number;
  start: number;
  due: string;
}

/** A price in whole pounds, with thousands commas. */
export const egp = (n: number) => Math.round(n).toLocaleString('en-US');

export function goldIdea(gold: GoldReading, day: string): GoldIdea {
  const step = GOLD_STEPS[hash(`${day}:gold`) % GOLD_STEPS.length];
  const line = Math.round((gold.price21 * (1 + step)) / 10) * 10;
  const due = addDays(day, GOLD_DAYS);
  const [, m, d] = due.split('-').map(Number);
  return { text: `جرام الدهب عيار 21 هيبقى فوق ${egp(line)} جنيه يوم ${d}/${m}`, line, start: gold.price21, due };
}

/**
 * Gold forecasts whose day has come settle themselves once the stored price is from that day or later: above the line
 * or not. Nothing else changes, and the same state comes back when there is nothing to settle.
 */
export function settleGold(state: DrillState, gold: GoldReading | null, day: string): DrillState {
  if (!gold) return state;
  let changed = false;
  const forecasts = state.forecasts.map((f) => {
    if (!f.gold || f.outcome !== undefined || f.due > day || gold.day < f.due) return f;
    changed = true;
    return { ...f, outcome: gold.price21 > f.gold.line, settled: day, gold: { ...f.gold, end: gold.price21 } };
  });
  return changed ? { ...state, forecasts } : state;
}

/** One forecast a day, kept under the day: written twice (two devices), it is the same one. */
export function addForecast(state: DrillState, entry: Pick<Forecast, 'text' | 'p' | 'due' | 'gold'>, day: string): DrillState {
  const f: Forecast = { id: day, text: entry.text.trim(), p: entry.p, made: day, due: entry.due, ...(entry.gold ? { gold: entry.gold } : {}) };
  return { ...state, forecasts: [...state.forecasts.filter((x) => x.id !== day), f] };
}

export function settleForecast(state: DrillState, id: string, outcome: boolean, day: string): DrillState {
  return { ...state, forecasts: state.forecasts.map((f) => (f.id === id ? { ...f, outcome, settled: day } : f)) };
}

export function setMiss(state: DrillState, id: string, miss: MissReason): DrillState {
  return { ...state, forecasts: state.forecasts.map((f) => (f.id === id ? { ...f, miss } : f)) };
}

const settled = (forecasts: readonly Forecast[]) => forecasts.filter((f) => f.outcome !== undefined);
const error = (f: Forecast) => (f.p / 100 - (f.outcome ? 1 : 0)) ** 2;

/** The Brier score: 0 is perfect, 0.25 is what always saying 50% earns. Null before anything is settled. */
export function brier(forecasts: readonly Forecast[]): number | null {
  const s = settled(forecasts);
  return s.length ? s.reduce((t, f) => t + error(f), 0) / s.length : null;
}

export interface CalibrationBin {
  /** The confidence band, as "70" for 70–79%. */
  from: number;
  count: number;
  hits: number;
}

/**
 * How often what he was sure of came true, band by band. A forecast under 50% is read as its opposite above 50%
 * (20% that it happens is 80% that it doesn't), so every forecast lands in one of five bands from 50 to 90.
 */
export function calibration(forecasts: readonly Forecast[]): CalibrationBin[] {
  const bins = [50, 60, 70, 80, 90].map((from) => ({ from, count: 0, hits: 0 }));
  for (const f of settled(forecasts)) {
    const sure = f.p >= 50 ? f.p : 100 - f.p;
    const hit = f.p >= 50 ? f.outcome : !f.outcome;
    const bin = bins[Math.min(4, Math.floor((sure - 50) / 10))];
    bin.count += 1;
    if (hit) bin.hits += 1;
  }
  return bins;
}

/** The week's worst miss: the settled forecast furthest from what happened, if one landed on the wrong side. */
export function worstOfWeek(state: DrillState, day: string): Forecast | null {
  const since = addDays(day, -6);
  const week = settled(state.forecasts).filter((f) => (f.settled ?? '') >= since && error(f) > 0.25);
  week.sort((a, b) => error(b) - error(a));
  return week[0] ?? null;
}
