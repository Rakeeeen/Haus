import React, { useEffect, useState } from 'react';
import { isPushOn, keepPushKinds, pushSupport, turnPushOff, turnPushOn } from '@/data/pushDevice';
import { useNotices } from '@/lib/noticeStore';
import { SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { tr } from '@/lib/i18n';

const failed = (error: unknown) => console.warn('Notifications while closed:', error instanceof Error ? error.message : error);

/** "While Haus is closed": this device asks to be sent notifications, for the kinds chosen above. Nothing where it can't. */
export const ClosedNoticesRow: React.FC = () => {
  const support = pushSupport();
  const { off } = useNotices();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (support === 'yes') isPushOn().then(setOn).catch(failed); }, [support]);
  useEffect(() => { if (on) keepPushKinds(off).catch(failed); }, [on, off]);
  if (support === 'no') return null;

  const change = (wanted: boolean) => {
    setBusy(true);
    const done = wanted ? turnPushOn(off) : turnPushOff().then(() => false);
    done.then(setOn).catch(failed).finally(() => setBusy(false));
  };

  return (
    <SettingRow label={tr('While Haus is closed')} hint={support === 'install-first' ? tr('On an iPhone, add Haus to the Home Screen first.') : tr('This device is told even when Haus isn’t open.')}>
      <Switch on={on} disabled={busy || support !== 'yes'} onChange={change} label={tr('While Haus is closed')} />
    </SettingRow>
  );
};
