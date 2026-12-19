import React from 'react';
import { signOutUser, type AuthUser } from '@/data/auth';
import { Button } from '@/ui/Button';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { tr } from '@/lib/i18n';

/**
 * Signed in with Google, but not let in: either the owner hasn't invited this email, or the invitation
 * couldn't be checked right now (`error`). Nothing of the system has been loaded for this person.
 */
export const NoAccess: React.FC<{ user: AuthUser; error: boolean }> = ({ user, error }) => (
  <AuthScreen title={error ? tr('Can’t check access') : tr('Not invited')} gap="mb-6">
    <p className="font-mono-main text-[12px] leading-relaxed text-ink-mute mb-8 break-words">
      {error
        ? tr('Haus couldn’t check your invitation just now. Check your connection and try again.')
        : <>{user.email} {tr('isn’t on the guest list. Ask Hamed to invite this email, then sign in again.')}</>}
    </p>
    <div className="flex flex-col gap-3">
      {error && <Button onClick={() => window.location.reload()} className="w-full">{tr('Try again')}</Button>}
      <Button tone={error ? 'outline' : 'primary'} onClick={() => signOutUser()} className="w-full">{tr('Sign out')}</Button>
    </div>
  </AuthScreen>
);
