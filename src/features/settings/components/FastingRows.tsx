import React from 'react';
import { useFasting } from '@/data/useWaterTally';
import { fastsOn, isRamadan, markFasting, nextRamadan } from '@/domain/fasting';
import { byLang, tr } from '@/lib/i18n';
import { SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { useNow } from '@/ui/useNow';

/** What the Ramadan row says: off, on now, or the day it will start by itself. */
function ramadanHint(on: boolean, now: Date): string {
  if (!on) return tr('Off: Ramadan passes like any other month.');
  if (isRamadan(now)) return tr('It is Ramadan: water opens from Maghrib to Fajr.');
  const date = nextRamadan(now).toLocaleDateString(byLang('en-GB', 'ar-EG'), { day: 'numeric', month: 'long', year: 'numeric' });
  return byLang(`Starts on its own around ${date}.`, `هيشتغل لوحده حوالي ${date}.`);
}

/** Under Water's switch: fasting, which turns the water day around (shut from Fajr to Maghrib, open through the night). */
export const FastingRows: React.FC = () => {
  const now = useNow();
  const [fasting, setFasting] = useFasting();
  const auto = fasting.ramadan !== false;
  return (
    <>
      <SettingRow nested label={tr('Fasting today')} hint={tr('No water or reminders from Fajr to Maghrib; both run from Maghrib to Fajr.')}>
        <Switch on={fastsOn(fasting, now)} onChange={(on) => setFasting((f) => markFasting(f, on))} label={tr('Fasting today')} />
      </SettingRow>
      <SettingRow nested label={tr('Ramadan')} hint={ramadanHint(auto, now)}>
        <Switch on={auto} onChange={(on) => setFasting((f) => ({ ...f, ramadan: on }))} label={tr('Ramadan')} />
      </SettingRow>
    </>
  );
};
