import { useEffect } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { dueWishes, type WishKey, type Wishes } from '@/domain/deviceWishes';
import { setLang, currentLang } from '@/lib/lang';
import { setKind, setSound } from '@/lib/noticeStore';
import { setPerfChoice } from '@/lib/performanceMode';
import { setRain } from '@/lib/rainChoice';
import { setThemeChoice, type ThemeChoice } from '@/lib/theme';

const DONE = 'haus_wishes';
const done = (): Partial<Record<WishKey, string>> => {
  try { return JSON.parse(window.localStorage.getItem(DONE) ?? '{}') as Partial<Record<WishKey, string>>; } catch { return {}; }
};

const SET: Record<WishKey, (to: string | boolean) => void> = {
  theme: (to) => setThemeChoice(to as ThemeChoice),
  motion: (to) => setPerfChoice(to as 'full' | 'light' | 'auto'),
  sound: (to) => setSound(to === true),
  rain: (to) => setRain(to === true),
  focus: (to) => setKind('focus', to === true),
  water: (to) => setKind('water', to === true),
  tasks: (to) => setKind('tasks', to === true),
  money: (to) => setKind('money', to === true),
  subscriptions: (to) => setKind('subscriptions', to === true),
  // Last in WISH_KEYS' order would reload the page under the others: it is done after them (below).
  language: () => {},
};

/** Does on this device what Claude was asked to set (Hamed's). */
export function useDeviceWishes(enabled: boolean): void {
  const [wishes, , ready] = useFirebaseSync<Wishes>('device_wishes', {}, enabled);
  useEffect(() => {
    if (!enabled || !ready) return;
    const due = dueWishes(wishes, done());
    if (!due.length) return;
    due.forEach(([key, to]) => SET[key](to));
    const marks = { ...done(), ...Object.fromEntries(due.map(([key]) => [key, wishes[key]!.at])) };
    window.localStorage.setItem(DONE, JSON.stringify(marks));
    const language = due.find(([key]) => key === 'language')?.[1];
    if ((language === 'ar' || language === 'en') && language !== currentLang()) setLang(language);
  }, [enabled, ready, wishes]);
}
