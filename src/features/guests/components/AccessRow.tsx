import React, { useState } from 'react';
import type { Invitation } from '@/domain/access';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { tr } from '@/lib/i18n';

/** Last on the page: whether they may open Haus, and removing them. */
export const AccessRow: React.FC<{ guest: Invitation; setActive: (guest: Invitation, active: boolean) => Promise<void>; onRemove: () => void }> = ({
  guest, setActive, onRemove,
}) => {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <SettingGroup>
        <SettingRow label={tr('Let them open Haus')} hint={<bdi dir="ltr">{guest.email}</bdi>}>
          <span className="flex items-center gap-4">
            <Button tone="ghost" size="sm" onClick={() => setAsking(true)}>{tr('Remove')}</Button>
            <Switch on={guest.active} onChange={() => void setActive(guest, !guest.active)} label={tr('Let {email} in', { email: guest.email })} />
          </span>
        </SettingRow>
      </SettingGroup>
      <AppModal isOpen={asking} onClose={() => setAsking(false)} title={tr('Remove {email}', { email: guest.email })}
        confirm={{ message: tr('Their invitation goes to the trash, and they can’t open Haus.'), confirmText: tr('Remove'), cancelText: tr('Cancel'), onConfirm: () => { setAsking(false); onRemove(); } }} />
    </>
  );
};
