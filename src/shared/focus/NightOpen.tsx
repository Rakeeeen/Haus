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
 * Focus is closed between Isha and Fajr, but not for good: pressing a closed Start asks first, and a yes opens the focus system
 * for the rest of the night. Nothing starts — the session, the task and the rest are picked and started as in the day. What is
 * focused counts on the day that closed, as a late glass of water does. A screen gives its closed button the `ask` it is handed.
 */
export const NightOpen: React.FC<{ children: (ask: () => void) => React.ReactNode }> = ({ children }) => {
  const { openNight } = usePomodoro();
  const { times } = usePrayer();
  const [dayKey, setDayKey] = useState<string | null>(null);
  const close = () => setDayKey(null);

  return (
    // `contents`: no box of its own in a row of buttons. The click stops here so a dialog opened from inside a card isn't a press on it.
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      {children(() => setDayKey(closedFocusDayKey(currentDayRole(), times)))}
      <AppModal
        isOpen={dayKey !== null}
        onClose={close}
        title={tr('Focus is closed for tonight')}
        confirm={{
          message: tr('Focus opens again at Fajr. Open it now and what you focus counts toward {day}, the day that just ended.', { day: dayName(dayKey ?? new Date().toDateString()) }),
          confirmText: tr('Open focus'),
          cancelText: tr('Wait for Fajr'),
          onConfirm: () => { openNight(); close(); },
        }}
      />
    </span>
  );
};
