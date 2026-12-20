import React, { useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { Segmented } from '@/ui/Segmented';
import { SelectMenu } from '@/ui/SelectMenu';
import { isValidEmail } from '@/domain/access';
import { sharedPageLink, type PageRole } from '@/domain/work/pageShare';
import type { Page } from '@/domain/work/types';
import { tr } from '@/lib/i18n';

const ROLES: ReadonlyArray<{ value: PageRole; label: string }> = [
  { value: 'read', label: tr('Can read') }, { value: 'comment', label: tr('Can comment') }, { value: 'edit', label: tr('Can edit') },
];

/** Who is invited to this page: invite an e-mail, change what each may do, take them off, copy the page's link. */
export const ShareModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  page: Page;
  onShare: (email: string, role: PageRole) => Promise<void>;
  onUnshare: (email: string) => Promise<void>;
}> = ({ isOpen, onClose, page, onShare, onUnshare }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PageRole>('read');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [copied, setCopied] = useState(false);
  const invited = Object.entries(page.guests ?? {}).sort(([a], [b]) => a.localeCompare(b));

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setProblem('');
    try { await job(); } catch (error) { setProblem(error instanceof Error ? error.message : String(error)); }
    setBusy(false);
  };
  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValidEmail(email)) void run(async () => { await onShare(email, role); setEmail(''); });
  };
  const copy = () => void navigator.clipboard.writeText(sharedPageLink(window.location.origin, page.id)).then(() => setCopied(true));

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={tr('Share')}>
      <p className="font-sans-main text-[14px] leading-relaxed text-ink-mute mb-5">{tr('They sign in with that Google e-mail and see this page and what is inside it, nothing else.')}</p>

      <form onSubmit={invite} className="flex flex-col gap-3 mb-6">
        <TextInput font="sans" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tr('Google email')} aria-label={tr('Google email')} />
        <Segmented options={ROLES} value={role} onChange={setRole} />
        <Button type="submit" disabled={busy || !isValidEmail(email)} className="w-full">{tr('Invite')}</Button>
      </form>

      {problem && <p className="font-sans-main text-[14px] text-rust mb-4 break-words">{problem}</p>}

      {invited.length > 0 && (
        <ul className="flex flex-col gap-2 mb-6">
          {invited.map(([address, what]) => (
            <li key={address} className="flex items-center gap-3">
              <span className="flex-1 min-w-0 truncate text-start font-sans-main text-[14px]"><bdi dir="ltr">{address}</bdi></span>
              <div className="w-32 shrink-0">
                <SelectMenu ariaLabel={tr('What they may do')} value={what} options={[...ROLES]} onChange={(next) => void run(() => onShare(address, next as PageRole))} />
              </div>
              <Button tone="ghost" size="sm" disabled={busy} onClick={() => void run(() => onUnshare(address))}>{tr('Remove')}</Button>
            </li>
          ))}
        </ul>
      )}

      <Button tone="outline" className="w-full" onClick={copy}>{copied ? tr('Link copied') : tr('Copy the page link')}</Button>
    </AppModal>
  );
};
