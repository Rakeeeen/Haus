import React, { useState } from 'react';
import { signInWithGoogle, signInWithGoogleTokens, type GoogleTokens } from '@/data/auth';
import { desktopCall, isDesktopApp } from '@/lib/desktopShell';
import { ThemeButton } from '@/ui/ThemeButton';
import { AuthError } from '@/features/auth/components/AuthError';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { tr } from '@/lib/i18n';

export const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      // Whether this account may come in is decided after sign-in (an invited guest, or the owner).
      // Google won't sign in inside the Mac app's own window, so the app does it through the browser (domain/desktopSignIn.ts).
      if (isDesktopApp()) await signInWithGoogleTokens(await desktopCall<GoogleTokens>('start_google_sign_in'));
      else await signInWithGoogle();
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : String(err);
      setError(message === 'cancelled' ? tr('Sign-in was cancelled.') : message === 'timeout' ? tr('The browser took too long. Try again.') : tr('Login failed: {message}', { message }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen title={tr('Vault gatekeeper')} gap="mb-10" corner={<ThemeButton tone="ghost" className="absolute top-5 end-5 z-20" />}>
      <AuthError message={error} />
      {/* In the Mac app it stays clickable while it waits: a browser tab closed by mistake is opened again. */}
      <GoogleButton onClick={handleGoogleLogin} busy={loading} disabled={loading && !isDesktopApp()} waiting={isDesktopApp() ? tr('FINISH IN YOUR BROWSER…') : undefined} />
    </AuthScreen>
  );
};
