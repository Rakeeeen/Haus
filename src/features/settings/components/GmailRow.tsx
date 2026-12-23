import React, { useState } from 'react';
import { changeGoogleAccount, type GoogleMove } from '@/data/auth';
import { isDesktopApp } from '@/lib/desktopShell';
import { Button } from '@/ui/Button';
import { SettingRow } from '@/ui/SettingRow';
import { tr } from '@/lib/i18n';

const SAID: Record<Exclude<GoogleMove, 'changed' | 'cancelled'>, () => string> = {
  same: () => tr('That is the account you are already using.'),
  taken: () => tr('That Gmail already has its own Haus account.'),
};

/** The Google account that opens Haus, and moving to another one with everything kept. */
export const GmailRow: React.FC<{ email: string }> = ({ email }) => {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const change = async () => {
    setBusy(true);
    setSaid('');
    try {
      const result = await changeGoogleAccount();
      if (result === 'changed') { window.location.reload(); return; }
      if (result !== 'cancelled') setSaid(SAID[result]());
    } catch (error) {
      console.warn('Changing the Google account:', error);
      setSaid(tr('It could not be changed. Your old account still opens Haus.'));
    }
    setBusy(false);
  };
  // The Mac app signs in through the browser, so this is done there.
  const inApp = isDesktopApp();
  return (
    <SettingRow label={tr('Gmail account')} hint={<><bdi dir="ltr">{email}</bdi>{(said || inApp) && <span className="block">{said || tr('Change it from the website.')}</span>}</>}>
      {!inApp && <Button tone="outline" size="sm" disabled={busy} onClick={() => void change()}>{tr('Change')}</Button>}
    </SettingRow>
  );
};
