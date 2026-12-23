import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { FOCUS_PACKAGES, packageOf } from '@/domain/focus/packages';
import { sessionCaption } from '@/domain/focus/sessionCaption';
import type { FocusStageState } from '@/domain/focus/stage';
import { timerColor } from '@/features/focus/timerColor';
import { FilterSelect } from '@/ui/FilterSelect';
import { tr } from '@/lib/i18n';

const PACKAGE_OPTIONS = FOCUS_PACKAGES.map((p) => ({ value: p.id, label: p.label }));

const TITLES: Record<FocusStageState, string> = {
  ready: tr('Ready to focus'), running: tr('Focusing'), paused: tr('Paused'), overtime: tr('Over-focusing'),
  break: tr('On a break'), 'break-over': tr('Break is over'), night: tr('Closed for tonight'), friday: tr('Friday is off'),
};

/** The line under the title: what this stretch is, or what has to happen first. */
function useDetail(state: FocusStageState): string {
  const { mode, focusDuration, breakDuration, packageId } = usePomodoro();
  if (state === 'night') return tr('Press Start to open it for the night');
  if (state === 'friday') return tr('Include today from the Water page first');
  if (state === 'break-over') return tr('Start the next one when you like');
  return sessionCaption(mode, { focus: focusDuration, rest: breakDuration, packageBreak: packageOf(packageId).breakMinutes });
}

/** The card's top line: the state by name and what it is, and — before a session starts — how long it will be. */
export const FocusHeading: React.FC<{ state: FocusStageState }> = ({ state }) => {
  const { packageId, choosePackage } = usePomodoro();
  const detail = useDetail(state);
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 p-6">
      <div className="min-w-0 text-start">
        <h2 className="font-sans-main text-[20px] leading-8 font-black text-ink" style={state === 'overtime' ? { color: timerColor('focus', true) } : undefined} aria-live="polite">
          {TITLES[state]}
        </h2>
        <p className="text-[14px] leading-6 text-ink-mute">{detail}</p>
      </div>
      {(state === 'ready' || state === 'night') && <FilterSelect label={tr('Length')} options={PACKAGE_OPTIONS} value={packageId} onChange={choosePackage} />}
    </header>
  );
};
