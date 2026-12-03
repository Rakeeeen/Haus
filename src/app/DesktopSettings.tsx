import { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { Field } from '@/ui/Form';
import { Segmented } from '@/ui/Segmented';
import { desktopCall, onDesktopEvent } from '@/lib/desktopShell';

/** The Mac app's own settings, kept by the app on this Mac (`desktop/src-tauri/src/settings.rs`), not in Haus's data. */
interface DesktopSettingsValue {
  openAtLogin: boolean;
  loginShowsWindow: boolean;
  showTime: boolean;
}

const ON_OFF = [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }] as const;
const AT_LOGIN = [{ value: 'window', label: 'Window' }, { value: 'menu', label: 'Menu bar' }] as const;
const CLOCK = [{ value: 'time', label: 'Clock + time' }, { value: 'clock', label: 'Clock only' }] as const;

/**
 * The Mac app's Settings (⌘, or "Settings…" in the menu bar mark): a dialog like every other one in Haus, out of sight until
 * asked for. Each change is saved as it is made. Mounted only inside the Mac app, signed in or not.
 */
export function DesktopSettings() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<DesktopSettingsValue | null>(null);

  useEffect(() => onDesktopEvent('settings', () => {
    setOpen(true);
    desktopCall<DesktopSettingsValue>('get_settings').then(setSettings).catch(() => {});
  }), []);

  const change = (patch: Partial<DesktopSettingsValue>) => {
    if (!settings) return;
    const wanted = { ...settings, ...patch };
    setSettings(wanted);
    // The app answers with what it really has (macOS can refuse a login item): that is what stays shown.
    desktopCall<DesktopSettingsValue>('set_settings', { settings: wanted }).then(setSettings).catch(() => setSettings(settings));
  };

  return (
    <AppModal isOpen={open} onClose={() => setOpen(false)} title="Settings" maxWidth="max-w-sm">
      {settings && (
        <div className="flex flex-col gap-6">
          <Field label="Open at login">
            <Segmented options={ON_OFF} value={settings.openAtLogin ? 'on' : 'off'} onChange={(v) => change({ openAtLogin: v === 'on' })} />
          </Field>
          {settings.openAtLogin && (
            <Field label="At login, show">
              <Segmented options={AT_LOGIN} value={settings.loginShowsWindow ? 'window' : 'menu'} onChange={(v) => change({ loginShowsWindow: v === 'window' })} />
            </Field>
          )}
          <Field label="Menu bar during focus">
            <Segmented options={CLOCK} value={settings.showTime ? 'time' : 'clock'} onChange={(v) => change({ showTime: v === 'time' })} />
          </Field>
        </div>
      )}
    </AppModal>
  );
}
