import React, { useState } from 'react';
import { canPullWatch, pullWatch } from '@/data/healthSync';
import { clock } from '@/features/health/format';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

type State = 'idle' | 'asking' | 'done' | 'failed';
const SAID: Record<State, () => string> = {
  idle: () => tr('Pull now'), asking: () => tr('Pulling…'), done: () => tr('Pulled'), failed: () => tr('Could not pull, try again'),
};

/** When the watch was last read, and asking for it now rather than at the next turn. */
export const PullWatch: React.FC<{ readAt: string }> = ({ readAt }) => {
  const [state, setState] = useState<State>('idle');
  if (!canPullWatch) return null;
  const pull = () => {
    setState('asking');
    pullWatch().then(() => setState('done'), () => setState('failed'));
  };
  return (
    <div className="flex items-center justify-end gap-3">
      <span className="text-[14px] text-ink-mute">{tr('Last changed at {time}', { time: clock(readAt) })}</span>
      <Button size="sm" tone="outline" disabled={state === 'asking'} onClick={pull}>{SAID[state]()}</Button>
    </div>
  );
};
