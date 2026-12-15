import React, { useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import type { GuestStatus, Invitation } from '@/domain/access';
import { GuestList } from '@/features/home/components/GuestList';
import { tr } from '@/lib/i18n';

const input = 'w-full font-mono-main outline-none transition-colors bg-ink/5 border border-ink/12 focus:border-ink text-ink rounded-full px-5 py-3 text-[14px]';

/**
 * The owner's guest list: who is invited to Haus, with a switch to turn someone off without
 * forgetting them. A guest signs in with the Google account of the email invited here.
 */
export const GuestsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  guests: readonly Invitation[];
  statuses?: Record<string, GuestStatus>;
  error: string;
  onInvite: (email: string) => Promise<void>;
  onSetActive: (guest: Invitation, active: boolean) => Promise<void>;
  onRemove: (email: string) => Promise<void>;
}> = ({ isOpen, onClose, guests, statuses = {}, error, onInvite, onSetActive, onRemove }) => {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setProblem('');
    try { await job(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };

  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => { await onInvite(email); setEmail(''); });
  };

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={tr('Guests')}>
      <p className="font-mono-main text-[10px] leading-relaxed text-ink-mute mb-5">
        {tr('A guest signs in with the Google account of the email you invite. They get their own water, focus and time — never your finance.')}
      </p>

      <form onSubmit={invite} className="flex flex-col gap-3 mb-6">
        <input className={input} type="email" placeholder={tr('Google email')} value={email} onChange={(e) => setEmail(e.target.value)} aria-label={tr('Guest\'s Google email')} />
        <Button type="submit" disabled={busy || !email.trim()} className="w-full">{tr('Invite')}</Button>
      </form>

      {(problem || error) && <p className="font-mono-main text-[10px] text-rust mb-4 break-words">{problem || error}</p>}

      <GuestList guests={guests} statuses={statuses} busy={busy}
        onToggle={(guest) => run(() => onSetActive(guest, !guest.active))} onRemove={(guest) => run(() => onRemove(guest.email))} />
    </AppModal>
  );
};
