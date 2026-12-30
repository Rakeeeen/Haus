import React, { useState } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { PLACES, PRAYER_PLACE_KEY, roundCoordinate, type PrayerPlace } from '@/domain/prayerPlace';
import { isDesktopApp } from '@/lib/desktopShell';
import { byLang, tr } from '@/lib/i18n';
import { SelectMenu } from '@/ui/SelectMenu';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';

/** The device can say where it is only in a browser: the Mac app's engine has no location of its own. */
const canAsk = () => !isDesktopApp() && 'geolocation' in navigator;

/** Which place the prayer times are for (SPEC 2.1): a city, or where this device is. */
export const PrayerPlaceRow: React.FC = () => {
  const [saved, setSaved] = useFirebaseSync<PrayerPlace | null>(PRAYER_PLACE_KEY, null);
  const [failed, setFailed] = useState(false);
  const options = [
    ...(canAsk() || saved?.id === 'here' ? [{ value: 'here', label: tr('Where I am now') }] : []),
    ...PLACES.map((p) => ({ value: p.id, label: byLang(p.en, p.ar) })),
  ];
  const pick = (id: string) => {
    setFailed(false);
    if (id !== 'here') { void setSaved({ id }); return; }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => void setSaved({ id, latitude: roundCoordinate(coords.latitude), longitude: roundCoordinate(coords.longitude) }),
      () => setFailed(true),
    );
  };

  return (
    <SettingGroup title={tr('Prayer times')}>
      <SettingRow label={tr('Where they are for')} hint={failed ? tr('The device didn’t say where it is. Pick a city.') : tr('The day’s rhythm follows them: the water, the night, the focus.')}>
        <div className="w-56 max-w-full">
          <SelectMenu ariaLabel={tr('Where they are for')} value={saved?.id ?? PLACES[0].id} options={options} onChange={pick} />
        </div>
      </SettingRow>
    </SettingGroup>
  );
};
