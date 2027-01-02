import React from 'react';
import type { LightReason, PerfChoice } from '@/domain/performance';
import { setPerfChoice, useLightReason, usePerfChoice } from '@/lib/performanceMode';
import { tr, type Words } from '@/lib/i18n';
import { Segmented } from '@/ui/Segmented';
import { SettingGroup } from '@/ui/SettingRow';

const CHOICES: ReadonlyArray<{ value: PerfChoice; label: string }> = [
  { value: 'auto', label: tr('Automatic') },
  { value: 'full', label: tr('Full') },
  { value: 'light', label: tr('Light|speed') },
];

/** What Haus is doing on this device just now, and why. */
const SAYS: Record<NonNullable<LightReason> | 'full', Words> = {
  full: 'Running in full here.',
  chosen: 'Running light, as you chose.',
  'no-graphics': 'Running light: the browser is drawing without the graphics card.',
  'old-graphics': 'Running light: this device’s graphics chip is an old one.',
  weak: 'Running light: this device has little to spare.',
  slow: 'Running light: Haus was slow here.',
};

/** How hard Haus works on this device (lib/performanceMode): left to it, or set by hand. */
export const PerformanceSection: React.FC = () => {
  const choice = usePerfChoice();
  const reason = useLightReason();
  return (
    <SettingGroup title={`${tr('Performance')} (${tr('Light moves less')})`}>
      <div className="flex flex-col gap-3 p-4">
        <Segmented options={CHOICES} value={choice} onChange={setPerfChoice} />
        <p className="text-[14px] text-ink" role="status">{tr(SAYS[reason ?? 'full'])}</p>
      </div>
    </SettingGroup>
  );
};
