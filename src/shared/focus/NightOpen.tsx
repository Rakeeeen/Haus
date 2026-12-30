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
 * Focus is closed between Isha and Fajr, but not for good: asking to start it then asks first, and a yes opens the focus system
 * for the rest of the night. Nothing starts — the session, the task and the rest are picked and started as in the day. What is
 * focused counts on the day that closed, as a late glass of water does. `ask` puts the question; `dialog` is to be drawn.
 */
export function useNightAsk(): { ask: () => void; dialog: React.ReactNode } {
  const { openNight } = usePomodoro();
  const { times } = usePrayer();
  const [dayKey, setDayKey] = useState<string | null>(null);
  const close = () => setDayKey(null);
  return {
    ask: () => setDayKey(closedFocusDayKey(currentDayRole(), times)),
    dialog: (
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
    ),
  };
}

/** A screen's closed button, handed the `ask` to press. */
export const NightOpen: React.FC<{ children: (ask: () => void) => React.ReactNode }> = ({ children }) => {
  const { ask, dialog } = useNightAsk();
  return (
    // `contents`: no box of its own in a row of buttons. The click stops here so a dialog opened from inside a card isn't a press on it.
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      {children(ask)}
      {dialog}
    </span>
  );
};
