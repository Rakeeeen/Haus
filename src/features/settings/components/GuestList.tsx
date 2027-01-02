import React from 'react';
import type { Invitation } from '@/domain/access';
import { Avatar } from '@/ui/Avatar';
import { IconButton } from '@/ui/Button';
import { IconTrash2 as Trash2 } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { tr } from '@/lib/i18n';

/**
 * The invited people: a picture and a name, and a press goes to their page (where they are let in, switched off or
 * removed). One who has never signed in has no page yet, so is removed from here.
 */
export const GuestList: React.FC<{
  guests: readonly Invitation[];
  busy: boolean;
  onOpen: (uid: string) => void;
  onRemove: (guest: Invitation) => void;
}> = ({ guests, busy, onOpen, onRemove }) => {
  if (guests.length === 0) return <p className="py-6 text-center text-[14px] text-ink-mute">{tr('No guests yet.')}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {guests.map((guest) => (
        <li key={guest.email} className="flex items-center gap-2">
          <ListRow disabled={!guest.uid} onClick={() => guest.uid && onOpen(guest.uid)} className="flex-1 min-w-0 !p-2 !pe-4 disabled:hover:!bg-transparent disabled:!cursor-default">
            <Avatar name={guest.name || guest.email} photoUrl={guest.photoUrl} size={40} />
            <span dir="auto" className="truncate text-[16px] font-bold text-ink text-start">{guest.name || guest.email}</span>
            {!guest.uid && <span className="shrink-0 text-[12px] text-ink-mute">{tr('Invited, not signed in yet.')}</span>}
          </ListRow>
          {!guest.uid && (
            <IconButton size="sm" tone="ghost" aria-label={tr('Remove {email}', { email: guest.email })} data-tip={tr('Remove')} disabled={busy} onClick={() => onRemove(guest)}>
              <Trash2 size={14} />
            </IconButton>
          )}
        </li>
      ))}
    </ul>
  );
};
