import React, { useState } from 'react';
import { Button } from '@/ui/Button';
import { googleTokensByPopup } from '@/data/auth';
import { desktopCallbackUrl, type DesktopSignInRequest } from '@/domain/desktopSignIn';
import { AuthError } from '@/features/auth/components/AuthError';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { CustomCursor } from '@/ui/CustomCursor';
import { tr } from '@/lib/i18n';

/**
 * The browser half of the Mac app's sign-in (`domain/desktopSignIn.ts`): Google's usual sign-in, then the browser goes back
 * to the app with the answer. Nothing here signs this browser in; it only carries the answer to the app.
 */
export const DesktopSignIn: React.FC<{ request: DesktopSignInRequest }> = ({ request }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const signIn = async () => {
    setBusy(true);
    setError('');
    try {
      const tokens = await googleTokensByPopup();
      window.location.replace(desktopCallbackUrl(request, tokens));
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  const cancel = () => window.location.replace(desktopCallbackUrl(request, { error: 'cancelled' }));

  return (
    // The system's cursor is hidden on every page (global.css): this one draws Haus's, as the app does.
    <AuthScreen title={tr('Haus for Mac')} gap="mb-3" corner={<CustomCursor />}>
      <p className="text-[12px] font-mono-main text-ink-mute mb-10">{tr('Sign in here, then go back to the app.')}</p>
      <AuthError message={error} />
      <GoogleButton onClick={signIn} busy={busy} disabled={busy} />
      <Button tone="ghost" size="sm" onClick={cancel} className="mt-6">{tr('Cancel')}</Button>
    </AuthScreen>
  );
};
