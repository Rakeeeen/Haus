import React from 'react';
import { FastingRows } from '@/features/settings/components/FastingRows';
import { PrayerPlaceRow } from '@/features/settings/components/PrayerPlaceRow';
import { WaterGoalRow } from '@/features/settings/components/WaterGoalRow';
import { SettingGroup } from '@/ui/SettingRow';
import { tr } from '@/lib/i18n';

/** What shapes the day: where its prayer times are for (Hamed's; a guest's day turns at midnight), the water, and fasting. */
export const DaySection: React.FC<{ isOwner: boolean }> = ({ isOwner }) => (
  <div className="flex flex-col gap-6">
    {isOwner && <PrayerPlaceRow />}
    <SettingGroup title={tr('Water')}><WaterGoalRow /></SettingGroup>
    <SettingGroup title={tr('Fasting')}><FastingRows /></SettingGroup>
  </div>
);
