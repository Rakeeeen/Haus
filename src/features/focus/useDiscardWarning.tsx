import { useState } from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { arabicDuration } from '@/domain/arabicCount';
import { minutesAtStake } from '@/domain/focus/session';
import { AppModal } from '@/ui/AppModal';
import { byLang, tr } from '@/lib/i18n';

/**
 * Starting over and resetting throw away focus that was never recorded, so they ask first. With under a minute on the timer
 * there is nothing to lose and they just happen (SPEC 6.5). Returns `guard`, to wrap such a press, and the `dialog` to draw.
 */
export function useDiscardWarning() {
  const { mode, timeLeft, overtime, focusDuration } = usePomodoro();
  const [waiting, setWaiting] = useState<{ run: () => void } | null>(null);
  const minutes = minutesAtStake(focusDuration, { mode, timeLeft, overtime });
  const close = () => setWaiting(null);

  const guard = (press: () => void) => () => (minutes > 0 ? setWaiting({ run: press }) : press());
  const dialog = (
    <AppModal
      isOpen={waiting !== null}
      onClose={close}
      title={tr('Throw this session away?')}
      confirm={{
        message: tr('You will lose {time} of focus: it has not been recorded.', { time: byLang(`${minutes} min`, arabicDuration(minutes)) }),
        confirmText: tr('Throw away'),
        cancelText: tr('Keep it'),
        onConfirm: () => waiting?.run(),
      }}
    />
  );
  return { guard, dialog };
}
