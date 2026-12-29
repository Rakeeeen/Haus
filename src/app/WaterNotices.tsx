import React, { useEffect, useRef } from 'react';
import { currentDayRole } from '@/data/dataScope';
import { usePomodoro } from '@/data/usePomodoro';
import { usePrayer } from '@/data/usePrayer';
import { useWaterTally } from '@/data/useWaterTally';
import { useWatch } from '@/data/useHealth';
import { wokeAt } from '@/domain/health/night';
import { deliver } from '@/app/deliverNotices';
import { getDayMoments } from '@/domain/devotion/prayer';
import { waterNag, waterNotice } from '@/domain/waterReminder';
import { markRead, readMemory, writeMemory } from '@/lib/noticeStore';
import { useNow } from '@/ui/useNow';

/** The water reminders: when to ask, and what has answered them (domain/waterReminder holds the judgement). */
export const WaterNotices: React.FC<{ teased: boolean }> = ({ teased }) => {
  const now = useNow();
  const { times } = usePrayer();
  const water = useWaterTally(currentDayRole(), times, now);
  const watch = useWatch(teased); // the watch is Hamed's alone
  const { running, mode, isOvertime } = usePomodoro();
  const focusing = running && mode === 'focus' && !isOvertime;

  // A glass drunk answers the reminder, wherever it was counted; when it was seen is remembered, to give it time.
  const drunk = useRef<number | null>(null);
  useEffect(() => {
    if (!water.ready) return;
    if (drunk.current !== null && water.shown > drunk.current) {
      markRead((n) => n.kind === 'water');
      const more = Array<number>(water.shown - drunk.current).fill(Date.now());
      writeMemory('waterDrinks', [...(readMemory<number[]>('waterDrinks') ?? []), ...more].slice(-2));
      writeMemory('waterUnanswered', 0);
    }
    drunk.current = water.shown;
  }, [water.shown, water.ready]);

  useEffect(() => {
    if (!water.ready || !times?.Fajr) return;
    const { fajr, maghrib } = getDayMoments(times, now);
    const askedAt = readMemory<number>('waterAt') ?? 0;
    // Yesterday's silence says nothing about today.
    const unanswered = new Date(askedAt).toDateString() === now.toDateString() ? readMemory<number>('waterUnanswered') ?? 0 : 0;
    const state = { now, phase: water.phase, fajr, maghrib, woke: wokeAt(watch, now), glasses: water.shown, goal: water.goal, allDay: currentDayRole() === 'guest', focusing, unanswered };
    const notice = waterNotice({ ...state, lastAt: askedAt, drinks: readMemory<number[]>('waterDrinks') ?? [] });
    if (notice) {
      writeMemory('waterAt', now.getTime());
      writeMemory('waterHad', water.shown);
      writeMemory('waterUnanswered', unanswered + 1);
      deliver([notice]);
      return;
    }
    const nag = teased ? waterNag({ ...state, askedAt, had: readMemory<number>('waterHad') }) : null;
    if (nag) deliver([nag]);
  }, [now, times, water.shown, water.ready, water.phase.open, focusing, teased]);
  return null;
};
