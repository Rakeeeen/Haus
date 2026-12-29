import React, { useEffect, useState } from 'react';
import { Button } from '@/ui/Button';
import { googleTokensByPopup } from '@/data/auth';
import { DIRECT_SIGN_IN_ORIGINS, GOOGLE_WEB_CLIENT_ID } from '@/constants/googleSignIn';
import { desktopCallbackUrl, googleChooserUrl, type DesktopSignInRequest, type googleReturn } from '@/domain/desktopSignIn';
import { AuthError } from '@/features/auth/components/AuthError';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { tr } from '@/lib/i18n';

/** Where to send the browser at once, without asking anything: Google's answer back to the app, or its account list. */
function onwards(request: DesktopSignInRequest, answer: NonNullable<ReturnType<typeof googleReturn>>['answer'] | undefined): string | null {
  if (answer) return desktopCallbackUrl(request, answer);
  const { origin } = window.location;
  return DIRECT_SIGN_IN_ORIGINS.includes(origin) ? googleChooserUrl(GOOGLE_WEB_CLIENT_ID, request, `${origin}/`, crypto.randomUUID()) : null;
}

/**
 * The browser half of the Mac app's sign-in (`domain/desktopSignIn.ts`): Google's sign-in, then the browser goes back to the
 * app with the answer. Nothing here signs this browser in; it only carries the answer to the app.
 */
export const DesktopSignIn: React.FC<{ request: DesktopSignInRequest; answer?: NonNullable<ReturnType<typeof googleReturn>>['answer'] }> = ({ request, answer }) => {
  const [next] = useState(() => onwards(request, answer));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Replaced, not visited: going back from Google does not land on this blank step.
  useEffect(() => { if (next) window.location.replace(next); }, [next]);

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
  if (next) return null;

  return (
    // The system's cursor is hidden on every page (global.css): this one draws Haus's, as the app does.
    <AuthScreen title={tr('Haus for Mac')} gap="mb-3">
      <p className="text-[12px] font-mono-main text-ink-mute mb-10">{tr('Sign in here, then go back to the app.')}</p>
      <AuthError message={error} />
      <GoogleButton onClick={signIn} busy={busy} disabled={busy} />
      <Button tone="ghost" size="sm" onClick={cancel} className="mt-6">{tr('Cancel')}</Button>
    </AuthScreen>
  );
};
