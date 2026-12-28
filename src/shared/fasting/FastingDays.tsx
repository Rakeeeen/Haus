import React from 'react';
import { useFasting } from '@/data/useWaterTally';
import { fastsOn, markFasting } from '@/domain/fasting';
import { SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { useNow } from '@/ui/useNow';
import { tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';

const weekday = (day: Date): string => day.toLocaleDateString(locale(), { weekday: 'long' });

/** «I am fasting»: today or tomorrow, each by its name, so there is no hour to remember for saying it. */
export const FastingDays: React.FC<{ nested?: boolean }> = ({ nested }) => {
  const now = useNow();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
  const [fasting, setFasting] = useFasting();
  return (
    <>
      <SettingRow nested={nested} label={tr('Fasting today')} hint={tr('{day}: break it at Maghrib, no water until then.', { day: weekday(now) })}>
        <Switch on={fastsOn(fasting, now)} onChange={(on) => setFasting((f) => markFasting(f, on))} label={tr('Fasting today')} />
      </SettingRow>
      <SettingRow nested={nested} label={tr('Fasting tomorrow')} hint={tr('{day}: today goes on as it is, and you can write its suhoor ahead.', { day: weekday(tomorrow) })}>
        <Switch on={fastsOn(fasting, tomorrow)} onChange={(on) => setFasting((f) => markFasting(f, on, tomorrow))} label={tr('Fasting tomorrow')} />
      </SettingRow>
    </>
  );
};
