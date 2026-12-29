import React, { useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { publishPresence } from '@/data/presence';
import { createStepRecorder } from '@/data/stepLog';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { useWaterGoal } from '@/data/useWaterGoal';
import { usePomodoro } from '@/data/usePomodoro';
import { focusText, openedText, pageName, pressedText, PRESENCE_EVERY_MS, presenceWait, waterText } from '@/domain/presence';

const PRESSABLE = 'button, a, [role="button"], [role="menuitem"], [role="menuitemradio"], [role="option"], [role="tab"], [role="switch"], input[type="checkbox"]';
/** The same press again within this long is one step. */
const REPEAT_MS = 2_000;

/** Calls `record` with the label of everything pressed. Only what a control is called — never what was typed. */
function usePressedLabels(record: (label: string) => void): void {
  const latest = useRef(record);
  latest.current = record;
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target.closest(PRESSABLE) : null;
      if (el) latest.current(el.getAttribute('aria-label') || el.getAttribute('data-tip') || el.textContent || '');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
}

/** Calls `changed` with the value before and after, once `ready`; what was already so when it became ready is not news. */
function useChange<T>(value: T, ready: boolean, changed: (before: T, after: T) => void): void {
  const before = useRef<{ value: T } | null>(null);
  useEffect(() => {
    if (!ready) { before.current = null; return; }
    if (before.current) changed(before.current.value, value);
    before.current = { value };
  }, [value, ready]);
}

/**
 * Records what a guest is doing, for Hamed: where they are, their water and focus, and each thing they press. Mounted for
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

  const recorder = useMemo(() => createStepRecorder(uid, name), [uid, name]);
  useEffect(() => recorder.start(), [recorder]);
  const last = useRef({ text: '', at: 0 });
  const step = (text: string | null) => {
    if (!text || (text === last.current.text && Date.now() - last.current.at < REPEAT_MS)) return;
    last.current = { text, at: Date.now() };
    recorder.add(text);
  };

  useEffect(() => { step(openedText(page)); }, [page]);
  usePressedLabels((label) => step(pressedText(label, page)));
  useChange(glasses, glassesReady, (a, b) => step(waterText(a, b, goal)));
  // The timer's own state settles a moment after the page opens, once its saved checkpoint has arrived.
  useChange(`${focusRunning}|${focusMode}`, glassesReady, (a, b) => {
    const parse = (s: string) => ({ running: s.startsWith('true'), mode: s.endsWith('break') ? 'break' as const : 'focus' as const });
    step(focusText(parse(a), parse(b)));
  });

  // Where they are now: after a change (never more than once in two minutes), and every so often while the tab is on screen.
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
    return () => { clearTimeout(soon); clearInterval(timer); };
  }, [uid, name, page, glasses, goal, focusRunning, focusMode, focusMinutes, glassesReady]);

  return null;
};
