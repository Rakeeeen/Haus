import React, { useState } from 'react';
import { useGuests } from '@/data/useMembers';
import { useSystemStatus } from '@/data/useSystemStatus';
import { pageOf } from '@/domain/paging';
import { closeSettings } from '@/lib/settingsDialog';
import { Button } from '@/ui/Button';
import { CopyButton } from '@/ui/CopyButton';
import { TextInput } from '@/ui/Form';
import { Pagination } from '@/ui/Pagination';
import { SettingGroup, SettingRow } from '@/ui/SettingRow';
import { Switch } from '@/ui/Switch';
import { GuestList } from '@/features/settings/components/GuestList';
import { PauseModal } from '@/features/settings/components/PauseModal';
import { tr } from '@/lib/i18n';

const PER_PAGE = 5;

/** Hamed's guests, a page at a time: invite an e-mail, go to someone's own page, or pause Haus for all. */
export const GuestsSection: React.FC<{ onGo: (to: string) => void }> = ({ onGo }) => {
  const { guests, error, invite, remove } = useGuests(true);
  const system = useSystemStatus(true);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [pausing, setPausing] = useState(false);
  const [page, setPage] = useState(0);
  const shown = pageOf(guests, page, PER_PAGE);

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setProblem('');
    try { await job(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => { await invite(email); setEmail(''); });
  };

  return (
    <div className="flex flex-col gap-6">
      <SettingGroup title={tr('Invite')}>
        <form onSubmit={submit} className="flex items-center gap-2 p-3">
          <TextInput font="sans" type="email" className="flex-1 min-w-0 !h-12" placeholder={tr('Google email')} value={email} onChange={(e) => setEmail(e.target.value)} aria-label={tr('Guest\'s Google email')} />
          <Button type="submit" className="!h-12 shrink-0" disabled={busy || !email.trim()}>{tr('Invite')}</Button>
        </form>
        {(problem || error) && <p className="px-4 py-2 text-[14px] text-rust break-words">{problem || error}</p>}
      </SettingGroup>

      <SettingGroup title={guests.length ? tr('{n} invited', { n: guests.length }) : tr('Guests')}>
        <div className="p-2">
          <GuestList guests={shown.items} busy={busy} onOpen={(uid) => { closeSettings(); onGo(`guests/${uid}`); }}
            onRemove={(guest) => void run(() => remove(guest.email))} />
        </div>
        {guests.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3">
            <CopyButton small text={window.location.origin} label={tr('Copy the link to send them')} copiedLabel={tr('Link copied')} />
            <Pagination page={shown.page} pages={shown.pages} onPage={setPage} back={tr('Previous')} forward={tr('Next')} where={tr('{n} of {of}', { n: shown.page + 1, of: shown.pages })} />
          </div>
        )}
      </SettingGroup>

      <SettingGroup>
        <SettingRow label={tr('Pause for guests')} hint={tr('They see a resting page until you switch it off.')}>
          <Switch on={system.paused} onChange={(on) => (on ? setPausing(true) : void system.setPaused(false))} label={tr('Pause for guests')} />
        </SettingRow>
      </SettingGroup>
      <PauseModal isOpen={pausing} onClose={() => setPausing(false)} onPause={(message) => system.setPaused(true, message)} />
    </div>
  );
};
