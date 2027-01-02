import React, { useState } from 'react';
import { updateName } from '@/data/auth';
import { sharpPhoto } from '@/domain/googlePhoto';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { SettingGroup } from '@/ui/SettingRow';
import { MoneyLockRows } from '@/features/settings/components/MoneyLockRows';
import { SigningInGroup } from '@/features/settings/components/SigningInGroup';
import { tr } from '@/lib/i18n';

/** Who is signed in, the name Haus uses, how Haus opens, and the money's lock (Hamed's alone). */
export const AccountSection: React.FC<{ name: string; email: string; photoUrl: string | null; isOwner: boolean }> = ({ name, email, photoUrl, isOwner }) => {
  const [draft, setDraft] = useState(name);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next = draft.trim();
    if (next && next !== name) void updateName(next).then(() => window.location.reload());
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 rounded-2xl border border-ink/10 bg-ink/[0.03] p-4">
        <Avatar name={name} photoUrl={photoUrl && sharpPhoto(photoUrl)} size={64} />
        <div className="min-w-0 flex flex-col">
          <span dir="auto" className="truncate text-[20px] font-black text-ink">{name}</span>
          <bdi dir="ltr" className="truncate text-[14px] text-ink-mute">{email}</bdi>
        </div>
      </div>

      <SettingGroup title={tr('Your name')}>
        <form onSubmit={save} className="flex items-center gap-2 p-3">
          <TextInput font="sans" dir="auto" className="flex-1 min-w-0 !h-12" value={draft} maxLength={40} onChange={(e) => setDraft(e.target.value)} aria-label={tr('Name')} />
          <Button type="submit" className="!h-12 shrink-0" disabled={!draft.trim() || draft.trim() === name}>{tr('Save')}</Button>
        </form>
      </SettingGroup>

      <SigningInGroup email={email} />
      {isOwner && <MoneyLockRows />}
    </div>
  );
};
