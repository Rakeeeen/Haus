import React from 'react';
import { useFasting } from '@/data/useWaterTally';
import { isRamadan, nextRamadan } from '@/domain/fasting';
import { byLang, tr } from '@/lib/i18n';
import { FastingDays } from '@/shared/fasting/FastingDays';
import { SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { useNow } from '@/ui/useNow';

/** What the Ramadan row says: off, on now, or the day it will start by itself. */
function ramadanHint(on: boolean, shift: number, now: Date): string {
  if (!on) return tr('Off: Ramadan passes like any other month.');
  if (isRamadan(now, shift)) return tr('It is Ramadan: water opens from Maghrib to Fajr.');
  const date = nextRamadan(shift, now).toLocaleDateString(byLang('en-GB', 'ar-EG'), { day: 'numeric', month: 'long', year: 'numeric' });
  return byLang(`Starts on its own around ${date}.`, `هيشتغل لوحده حوالي ${date}.`);
}

/** Under Water's switch: fasting, which turns the water and food days around. */
export const FastingRows: React.FC = () => {
  const now = useNow();
  const [fasting, setFasting] = useFasting();
  const auto = fasting.ramadan !== false;
  return (
    <>
      <FastingDays nested />
      <SettingRow nested label={tr('Ramadan')} hint={ramadanHint(auto, fasting.hijriShift ?? 0, now)}>
        <Switch on={auto} onChange={(on) => setFasting((f) => ({ ...f, ramadan: on }))} label={tr('Ramadan')} />
      </SettingRow>
    </>
  );
};
