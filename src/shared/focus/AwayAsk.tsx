import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { arabicDuration } from '@/domain/arabicCount';
import { currentLang } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { ModalActions } from '@/ui/ModalActions';

const said = (minutes: number): string => (currentLang() === 'ar' ? arabicDuration(minutes) : `${minutes} min`);

/**
 * A timer found still running long after everything was closed: was that time focus? Both answers save, and it has to be
 * one of them: shut without one, the next press on the timer would have written over the time in question.
 */
export const AwayAsk: React.FC = () => {
  const { away, answerAway } = usePomodoro();
  return (
    <AppModal isOpen={!!away} title={tr('Were you focusing?')} maxWidth="max-w-md">
      {away && (
        <div className="flex flex-col gap-4">
          <p className="text-[16px] leading-relaxed text-ink-mute">
            {tr('The timer was left running with Haus closed. All of it is {all}; what was last seen is {seen}.', { all: said(away.counted), seen: said(away.seen) })}
          </p>
          <ModalActions>
            <Button tone="outline" onClick={() => answerAway(false)}>{tr('Only what was seen')}</Button>
            <Button onClick={() => answerAway(true)}>{tr('Count it all')}</Button>
          </ModalActions>
        </div>
      )}
    </AppModal>
  );
};
