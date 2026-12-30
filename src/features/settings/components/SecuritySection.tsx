import React, { useState } from 'react';
import { signOutUser } from '@/data/auth';
import { usePomodoro } from '@/data/usePomodoro';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { GmailRow } from '@/features/settings/components/GmailRow';
import { MoneyLockRows } from '@/features/settings/components/MoneyLockRows';
import { tr } from '@/lib/i18n';

/** Who can get in: the Gmail account that opens Haus, logging out, and the money's lock (Hamed's alone). */
export const SecuritySection: React.FC<{ email: string; isOwner: boolean }> = ({ email, isOwner }) => {
  const [asking, setAsking] = useState(false);
  const timer = usePomodoro();
  // Signing out stops a running focus session, so it asks first.
  const leave = () => (timer.running ? setAsking(true) : void signOutUser());

  return (
    <div className="flex flex-col gap-4">
      <SettingGroup title={tr('Signing in')}>
        <GmailRow email={email} />
        <SettingRow label={tr('Log out')} hint={tr('From this device only.')}>
          <Button tone="danger" size="sm" onClick={leave}>{tr('Log out')}</Button>
        </SettingRow>
      </SettingGroup>

      {isOwner && <MoneyLockRows />}

      <AppModal isOpen={asking} onClose={() => setAsking(false)} title={tr('Timer is running')}
        confirm={{ message: tr('You have an active Pomodoro session. Logging out will stop your timer and unsaved progress will be lost.'), confirmText: tr('Log out'), cancelText: tr('Stay'), onConfirm: () => { setAsking(false); void signOutUser(); } }} />
    </div>
  );
};
