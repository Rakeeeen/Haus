import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { publishPresence } from '@/data/presence';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useWaterGoal } from '@/data/useWaterGoal';
import { usePomodoro } from '@/data/usePomodoro';
import { pageName, PRESENCE_EVERY_MS, presenceWait } from '@/domain/presence';

/**
 * Says where a guest is now, for Hamed's Guests page: which screen, their water and whether they are focusing. Mounted for
 * guests who are in; renders nothing.
 */
export const GuestReporter: React.FC<{ uid: string; name: string }> = ({ uid, name }) => {
  const page = pageName(useLocation().pathname);
  const [glasses, , glassesReady] = useFirebaseSync<number>('hydration_glasses', 0);
  const [goal] = useWaterGoal();
  const pomodoro = usePomodoro();
  const focusRunning = pomodoro.running || pomodoro.isOvertime;
  const focusMode = pomodoro.mode;
  const focusMinutes = pomodoro.weekStats?.[pomodoro.todayIdx]?.minutes || 0;

  // After a change (never twice within a few seconds), every so often while the tab is on screen, and on coming back to it.
  const publishedAt = useRef(0);
  useEffect(() => {
    if (!glassesReady) return;
    const publish = () => {
      if (document.visibilityState !== 'visible') return;
      publishedAt.current = Date.now();
      void publishPresence(uid, { name, page, glasses, goal, focusRunning, focusMode, focusMinutes });
    };
    const soon = setTimeout(publish, presenceWait(publishedAt.current));
    const timer = setInterval(publish, PRESENCE_EVERY_MS);
    document.addEventListener('visibilitychange', publish);
    return () => { clearTimeout(soon); clearInterval(timer); document.removeEventListener('visibilitychange', publish); };
  }, [uid, name, page, glasses, goal, focusRunning, focusMode, focusMinutes, glassesReady]);

  return null;
};
