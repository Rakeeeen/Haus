import React from 'react';
import { usePomodoro } from '@/data/usePomodoro';
import { FOCUS_PACKAGES } from '@/domain/focus/packages';
import type { FocusStageState } from '@/domain/focus/stage';
import { FocusTaskPicker } from '@/features/focus/FocusTaskPicker';
import { FilterSelect } from '@/ui/FilterSelect';
import { tr } from '@/lib/i18n';

const PACKAGE_OPTIONS = FOCUS_PACKAGES.map((p) => ({ value: p.id, label: p.label }));

/** The card's foot: the task the session is on, and — before one starts — how long it will be. */
export const FocusSetup: React.FC<{ state: FocusStageState }> = ({ state }) => {
  const { packageId, choosePackage } = usePomodoro();
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 p-6 border-t border-ink/10">
      <FocusTaskPicker />
      {(state === 'ready' || state === 'night') && <FilterSelect label={tr('Length')} options={PACKAGE_OPTIONS} value={packageId} onChange={choosePackage} />}
    </footer>
  );
};
