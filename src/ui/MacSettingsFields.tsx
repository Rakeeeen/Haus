import { useEffect, useState } from 'react';
import { Field } from '@/ui/Form';
import { Segmented } from '@/ui/Segmented';
import { desktopCall } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

/** The Mac app's own settings, kept by the app on this Mac (`desktop/chrome/src/settings.js`), not in Haus's data. */
interface DesktopSettingsValue {
  openAtLogin: boolean;
  loginShowsWindow: boolean;
}

const ON_OFF = [{ value: 'on', label: tr('On') }, { value: 'off', label: tr('Off') }] as const;

/** The Mac app's own settings, each saved as it is changed. */
export function MacSettingsFields() {
  const [settings, setSettings] = useState<DesktopSettingsValue | null>(null);
  useEffect(() => { desktopCall<DesktopSettingsValue>('get_settings').then(setSettings).catch(() => { /* an older app: the fields stay hidden */ }); }, []);

  const change = (patch: Partial<DesktopSettingsValue>) => {
    if (!settings) return;
    const wanted = { ...settings, ...patch };
    setSettings(wanted);
    // The app answers with what it really has (macOS can refuse a login item): that is what stays shown.
    desktopCall<DesktopSettingsValue>('set_settings', { settings: wanted }).then(setSettings).catch(() => setSettings(settings));
  };

  if (!settings) return null;
  return (
    <div className="flex flex-col gap-6">
      <Field label={tr('Open at login')}>
        <Segmented options={ON_OFF} value={settings.openAtLogin ? 'on' : 'off'} onChange={(v) => change({ openAtLogin: v === 'on' })} />
      </Field>
      {settings.openAtLogin && (
        <Field label={tr('Open the window at login')}>
          <Segmented options={ON_OFF} value={settings.loginShowsWindow ? 'on' : 'off'} onChange={(v) => change({ loginShowsWindow: v === 'on' })} />
        </Field>
      )}
    </div>
  );
}
