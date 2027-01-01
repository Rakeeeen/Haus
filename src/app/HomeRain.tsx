import React, { useMemo } from 'react';
import { usePrayer } from '@/data/usePrayer';
import { getDayMoments } from '@/domain/devotion/prayer';
import { Rain } from '@/ui/rain/Rain';

/** The rain, told where the day's prayers fall: its weather is weighed by them (ui/rain/rainWeather). */
export const HomeRain: React.FC<{ on: boolean }> = ({ on }) => {
  const { times } = usePrayer();
  const day = useMemo(() => {
    const midnight = new Date().setHours(0, 0, 0, 0);
    const minute = (at: number) => Math.round((at - midnight) / 60_000);
    const { fajr, sunrise, dhuhr, asr, isha } = getDayMoments(times);
    return { fajr: minute(fajr), sunrise: minute(sunrise), dhuhr: minute(dhuhr), asr: minute(asr), isha: minute(isha) };
  }, [times]);
  return <Rain on={on} day={day} />;
};
