import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import type { FocusStageState } from '@/domain/focus/stage';
import { NightOpen } from '@/shared/focus/NightOpen';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

/** One thing to do leads: wide and purple. What else can be done stands beside it, quieter; on a phone, under it. */
const ROW = 'spring-group flex flex-wrap justify-center gap-2';
const MAIN = '!min-h-[56px] w-full sm:w-64 !text-[16px]';
const ASIDE = '!min-h-[56px] flex-1 sm:flex-none sm:w-32';

const Main: React.FC<React.ComponentProps<typeof Button>> = (props) => <Button {...props} className={MAIN} />;
const Aside: React.FC<React.ComponentProps<typeof Button>> = (props) => <Button {...props} tone="outline" className={ASIDE} />;

/**
 * Start, or resume. Between Isha and Fajr the button looks closed but can be pressed: it asks, and a yes opens focus for the
 * night — then it is the ordinary Start. An uncounted Friday is closed.
 */
const Begin: React.FC<{ state: FocusStageState }> = ({ state }) => {
  const { start } = usePomodoro();
  return (
    <NightOpen>
      {(ask) => (
        <Main onClick={state === 'night' ? ask : start} disabled={state === 'friday'} aria-disabled={state === 'night' ? true : undefined}>
          {state === 'paused' ? tr('Resume') : tr('Start')}
        </Main>
      )}
    </NightOpen>
  );
};

/** The card's foot, for each state of the timer. */
export const FocusControls: React.FC<{ state: FocusStageState }> = ({ state }) => {
  const { running, start, pause, reset, mode, startBreak, startNewSession, saveProgress, skipBreak } = usePomodoro();
  switch (state) {
    case 'overtime':
      return (
        <div className={ROW}>
          <Main onClick={startBreak}>{tr('Take a break')}</Main>
          <Aside onClick={running ? pause : start}>{running ? tr('Stop') : tr('Resume')}</Aside>
          <Aside onClick={startNewSession}>{tr('Restart')}</Aside>
        </div>
      );
    case 'break-over':
      return <div className={ROW}><Main onClick={startNewSession}>{tr('Start new session')}</Main></div>;
    case 'break':
      return (
        <div className={ROW}>
          <Main onClick={running ? pause : start}>{running ? tr('Pause') : tr('Resume')}</Main>
          <Aside onClick={skipBreak}>{tr('Skip Break')}</Aside>
          <Aside onClick={reset}>{tr('Reset')}</Aside>
        </div>
      );
    case 'running':
      return (
        <div className={ROW}>
          <Main onClick={pause}>{tr('Pause')}</Main>
          {mode === 'focus' && <Aside onClick={saveProgress}>{tr('Done')}</Aside>}
          <Aside onClick={reset}>{tr('Reset')}</Aside>
        </div>
      );
    default:
      return (
        <div className={ROW}>
          <Begin state={state} />
          {state === 'paused' && <Aside onClick={reset}>{tr('Reset')}</Aside>}
        </div>
      );
  }
};
