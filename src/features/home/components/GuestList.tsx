import React, { useEffect, useState } from 'react';
import { Button, IconButton } from '@/ui/Button';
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

/** One guest: who they are, whether they are here right now, their invitation's state, and its switches. */
const GuestRow: React.FC<RowProps> = ({ guest, status, presence, now, busy, onToggle, onRemove }) => {
  const online = !!presence && isOnline(presence.at, now);
  return (
    <li className="flex flex-wrap items-center gap-3 py-3 border-t border-ink/10">
      <span className="relative shrink-0">
        <Avatar name={guest.name || guest.email} photoUrl={guest.photoUrl} size={30} />
        <span aria-hidden className={`absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--paper-dark)] ${online ? 'bg-forest' : 'bg-ink/25'}`} />
      </span>
      <div className="min-w-0 flex-1">
        <p dir="auto" className="font-mono-main text-[12px] truncate text-ink text-start">{guest.name || guest.email}</p>
        {guest.name && <p className="font-mono-main text-[10px] text-ink-mute truncate">{guest.email}</p>}
        <p className={`font-mono-main text-[10px] font-bold truncate ${online ? 'text-forest' : 'text-ink-mute'}`}>{presenceLine(presence, now)}</p>
      </div>
      {/* A line of their own on a phone; beside the name on a wider screen. */}
      <div className="flex items-center gap-3 shrink-0 max-sm:w-full max-sm:justify-between max-sm:ps-[42px]">
        {/* Their invitation's state, then the switches (side by side, so a pressed one pushes its neighbour). */}
        {status && <Chip tone={status === 'in' ? 'forest' : status === 'off' ? 'neutral' : 'sepia'} className="shrink-0 !text-[10px]">{GUEST_STATUS_LABEL[status]}</Chip>}
        <div className="spring-group flex items-center gap-2 shrink-0">
          <Button size="sm" tone={guest.active ? 'ink' : 'outline'} disabled={busy} onClick={onToggle}>{guest.active ? tr('On') : tr('Off')}</Button>
          <IconButton size="sm" tone="outline" aria-label={tr('Remove {email}', { email: guest.email })} data-tip={tr('Remove')} disabled={busy} onClick={onRemove}>
            <Trash2 size={14} />
          </IconButton>
        </div>
      </div>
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
  if (guests.length === 0) return <p className="font-mono-main text-[12px] text-ink-mute">{tr('No guests yet.')}</p>;
  return (
    <ul className="flex flex-col sm:max-h-[max(150px,calc(100dvh-31rem))] sm:overflow-y-auto sm:overscroll-contain sm:pe-1">
      {guests.map((guest) => (
        <GuestRow key={guest.email} guest={guest} status={statuses[guest.email]} presence={guest.uid ? presence[guest.uid] : undefined} now={now} busy={busy}
          onToggle={() => onToggle(guest)} onRemove={() => onRemove(guest)} />
      ))}
    </ul>
  );
};
