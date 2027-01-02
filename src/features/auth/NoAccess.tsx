import React from 'react';
import { useLocation } from 'react-router-dom';
import { useMyPageRequest } from '@/data/pageRequests';
import { linkCode } from '@/domain/work/pageShare';
import { signOutUser, type AuthUser } from '@/data/auth';
import { Button } from '@/ui/Button';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { tr } from '@/lib/i18n';

/**
 * Signed in with Google, but not let in: either the owner hasn't invited this email, or the invitation
 * couldn't be checked right now (`error`). Someone who came by a page's link can ask to see it: the page then opens here
 * by itself once Hamed says yes. A guest of Haus, or someone with another page, gets it too, with a way back (`onHome`).
 */
export const NoAccess: React.FC<{ user: AuthUser; error: boolean; onHome?: () => void }> = ({ user, error, onHome }) => {
  const code = linkCode(useLocation().pathname);
  const request = useMyPageRequest(user, error ? null : code);
  const words = error
    ? tr('Haus couldn’t check your invitation just now. Check your connection and try again.')
    : request.sent ? tr('Asked. The page opens here by itself once Hamed says yes.')
      : code ? <>{user.email} {tr('isn’t on this page’s list.')}</>
        : <>{user.email} {tr('isn’t on the guest list. Ask Hamed to invite this email, then sign in again.')}</>;
  return (
    <AuthScreen title={error ? tr('Can’t check access') : onHome ? tr('Not shared with you') : tr('Not invited')} gap="mb-6">
      <p className="font-mono-main text-[12px] leading-relaxed text-ink-mute mb-8 break-words">{words}</p>
      <div className="flex flex-col gap-3">
        {error && <Button onClick={() => window.location.reload()} className="w-full">{tr('Try again')}</Button>}
        {!error && code && !request.sent && <Button onClick={() => void request.send()} className="w-full">{tr('Ask for access')}</Button>}
        {onHome && <Button tone="outline" onClick={onHome} className="w-full">{tr('Home')}</Button>}
        <Button tone={error || onHome || (code && !request.sent) ? 'outline' : 'primary'} onClick={() => signOutUser()} className="w-full">{tr('Sign out')}</Button>
      </div>
    </AuthScreen>
  );
};
