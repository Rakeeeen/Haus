import React, { useEffect, useState } from 'react';
import { IconButton } from '@/ui/Button';
import { Switch } from '@/ui/Switch';
import { IconTrash2 as Trash2 } from '@/ui/icons';
import { GUEST_STATUS_LABEL, type GuestStatus, type Invitation } from '@/domain/access';
import { usePresence } from '@/data/presence';
import { presenceLine, isOnline, type Presence } from '@/domain/presence';
import { Avatar } from '@/ui/Avatar';
import { Chip } from '@/ui/Chip';
import { tr } from '@/lib/i18n';

const REFRESH_MS = 30_000;

type RowProps = {
  guest: Invitation;
  status: GuestStatus | undefined;
  presence: Presence | undefined;
  now: Date;
  busy: boolean;
  onToggle: () => void;
  onRemove: () => void;
};

/** One guest on one row: who, whether they are here now, where their invitation stands, on or off, and remove. */
const GuestRow: React.FC<RowProps> = ({ guest, status, presence, now, busy, onToggle, onRemove }) => {
  const online = !!presence && isOnline(presence.at, now);
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="relative shrink-0">
        <Avatar name={guest.name || guest.email} photoUrl={guest.photoUrl} size={36} />
        <span aria-hidden className={`absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--paper-dark)] ${online ? 'bg-forest' : 'bg-ink/25'}`} />
      </span>
      <div className="min-w-0 flex-1">
        <p dir="auto" className="text-[14px] font-bold truncate text-ink text-start">{guest.name || guest.email}</p>
        <p className="text-[12px] text-ink-mute truncate text-start">
          <bdi dir="ltr">{guest.name ? guest.email : ''}</bdi>{guest.name ? ' · ' : ''}<span className={online ? 'text-forest' : ''}>{presenceLine(presence, now)}</span>
        </p>
      </div>
      {status && status !== 'off' && <Chip tone={status === 'in' ? 'forest' : 'sepia'} className="shrink-0 !text-[12px] max-sm:hidden">{GUEST_STATUS_LABEL[status]}</Chip>}
      <Switch on={guest.active} disabled={busy} onChange={onToggle} label={tr('Let {email} in', { email: guest.email })} />
      <IconButton size="sm" tone="ghost" aria-label={tr('Remove {email}', { email: guest.email })} data-tip={tr('Remove')} disabled={busy} onClick={onRemove}>
        <Trash2 size={14} />
      </IconButton>
    </li>
  );
};

/** The invited people. Only rendered while the list is on screen, so who is here is only read then. */
export const GuestList: React.FC<{
  guests: readonly Invitation[];
  statuses: Record<string, GuestStatus>;
  busy: boolean;
  onToggle: (guest: Invitation) => void;
  onRemove: (guest: Invitation) => void;
}> = ({ guests, statuses, busy, onToggle, onRemove }) => {
  const presence = usePresence();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);
  if (guests.length === 0) return <p className="py-6 text-center text-[14px] text-ink-mute">{tr('No guests yet.')}</p>;
  return (
    <ul className="flex flex-col divide-y divide-ink/10">
      {guests.map((guest) => (
        <GuestRow key={guest.email} guest={guest} status={statuses[guest.email]} presence={guest.uid ? presence[guest.uid] : undefined} now={now} busy={busy}
          onToggle={() => onToggle(guest)} onRemove={() => onRemove(guest)} />
      ))}
    </ul>
  );
};
