import React, { useState } from 'react';
import { currentDayRole } from '@/data/dataScope';
import { usePomodoro } from '@/data/usePomodoro';
import { usePrayer } from '@/data/usePrayer';
import { closedFocusDayKey } from '@/domain/dayRules';
import { AppModal } from '@/ui/AppModal';
import { locale } from '@/lib/lang';
import { tr } from '@/lib/i18n';

/** The weekday a closed day's key names, as it is said on screen. */
const dayName = (key: string) => new Date(key).toLocaleDateString(locale('en-GB'), { weekday: 'long' });

/**
 * Focus is locked between Isha and Fajr, but not for good: pressing a locked Start asks first, then lets that one session run.
 * It counts toward the day that closed at Isha, as a late glass of water does. A screen gives its Start button the `ask` it is
 * handed, and gives `ask` what the button does once the night start is agreed.
 */
export const NightStart: React.FC<{ children: (ask: (start: () => void) => void) => React.ReactNode }> = ({ children }) => {
  const { allowNight } = usePomodoro();
  const { times } = usePrayer();
  const [asked, setAsked] = useState<{ start: () => void; dayKey: string } | null>(null);
  const ask = (start: () => void) => setAsked({ start, dayKey: closedFocusDayKey(currentDayRole(), times) });
  const close = () => setAsked(null);

  return (
    // `contents`: no box of its own in a row of buttons. The click stops here so a dialog opened from inside a card isn't a press on it.
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      {children(ask)}
      <AppModal
        isOpen={!!asked}
        onClose={close}
        title={tr('Focus is closed for tonight')}
        confirm={{
          message: tr('Focus opens again at Fajr. Start now and this session counts toward {day}, the day that just ended.', { day: dayName(asked?.dayKey ?? new Date().toDateString()) }),
          confirmText: tr('Start anyway'),
          cancelText: tr('Wait for Fajr'),
          onConfirm: () => { if (asked) { allowNight(asked.dayKey); asked.start(); } close(); },
        }}
      />
    </span>
  );
};
