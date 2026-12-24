import React, { useState } from 'react';
import { GUEST_KINDS, OWNER_KINDS, type NoticeKind } from '@/domain/notices';
import { preview, setKind, setSound, useNotices } from '@/lib/noticeStore';
import { playNotice } from '@/lib/sound';
import { allowSystemBanners, systemBanners } from '@/lib/systemNotify';
import { Button } from '@/ui/Button';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { NOTICE_ICON } from '@/shared/notices/noticeIcons';
import { FastingRows } from '@/features/settings/components/FastingRows';
import { tr } from '@/lib/i18n';

const KINDS: Record<NoticeKind, { name: () => string; hint: () => string }> = {
  focus: { name: () => tr('Focus'), hint: () => tr('When a session or a break ends.') },
  water: { name: () => tr('Water'), hint: () => tr('Every hour, until the day’s glasses are done.') },
  tasks: { name: () => tr('Tasks'), hint: () => tr('A new task for you, or one that is late.') },
  money: { name: () => tr('Money'), hint: () => tr('Money in or out, from the bank’s messages.') },
  subscriptions: { name: () => tr('Subscriptions'), hint: () => tr('A payment that is coming up.') },
};

const tryOne = () => {
  preview({ key: `preview:${Date.now()}`, kind: 'tasks', title: tr('A test notification'), body: tr('This is how it arrives.'), to: 'settings/notifications' });
  playNotice();
};

/** What Haus may tell this device about, how it sounds, and the computer's own banners. */
export const NotificationsSection: React.FC<{ isOwner: boolean }> = ({ isOwner }) => {
  const { off, muted } = useNotices();
  const [banners, setBanners] = useState(systemBanners);
  return (
    <div className="flex flex-col gap-4">
      <SettingGroup title={tr('What to tell me')}>
        {(isOwner ? OWNER_KINDS : GUEST_KINDS).map((kind) => {
          const Mark = NOTICE_ICON[kind];
          return (
            <React.Fragment key={kind}>
              <SettingRow icon={<Mark size={16} />} label={KINDS[kind].name()} hint={KINDS[kind].hint()}>
                <Switch on={!off.includes(kind)} onChange={(on) => setKind(kind, on)} label={KINDS[kind].name()} />
              </SettingRow>
              {kind === 'water' && <FastingRows />}
            </React.Fragment>
          );
        })}
      </SettingGroup>
      <SettingGroup title={tr('How it arrives')}>
        <SettingRow label={tr('Sound')} hint={tr('A soft guitar note.')}>
          <span className="flex items-center gap-3">
            <Button tone="outline" size="sm" onClick={tryOne}>{tr('Try it')}</Button>
            <Switch on={!muted} onChange={setSound} label={tr('Sound')} />
          </span>
        </SettingRow>
        {banners !== 'off' && (
          <SettingRow label={tr('Computer notifications')} hint={tr('While Haus is behind other windows.')}>
            {banners === 'ask'
              ? <Button tone="outline" size="sm" onClick={() => void allowSystemBanners().then(setBanners)}>{tr('Allow')}</Button>
              : <span className="text-[14px] text-ink-mute">{tr('On')}</span>}
          </SettingRow>
        )}
      </SettingGroup>
    </div>
  );
};
