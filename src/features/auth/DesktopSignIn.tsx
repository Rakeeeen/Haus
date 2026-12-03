import React, { useEffect, useState } from 'react';
import { Button } from '@/ui/Button';
import { googleTokensByPopup } from '@/data/auth';
import { desktopCallbackUrl, type DesktopSignInRequest } from '@/domain/desktopSignIn';
import { IconLogin } from '@/ui/icons';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { LOCK_ICON } from '@/ui/sketchIcons.data';
import { CustomCursor } from '@/ui/CustomCursor';
import { rememberMacApp } from '@/lib/desktopShell';

/**
 * The browser half of the Mac app's sign-in (`domain/desktopSignIn.ts`): Google's usual sign-in, then the browser goes back
 * to the app with the answer. Nothing here signs this browser in; it only carries the answer to the app.
 */
export const DesktopSignIn: React.FC<{ request: DesktopSignInRequest }> = ({ request }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Only the Mac app opens this page, so the app is on this Mac: the site stops offering it in this browser.
  useEffect(rememberMacApp, []);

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
    <div className="min-h-screen flex items-center justify-center p-6">
      {/* The system's cursor is hidden on every page (global.css): this one draws Haus's, as the app does. */}
      <CustomCursor />
      <div className="w-full max-w-md card p-10 md:p-12 text-center">
        <div className="flex justify-center mb-8 text-ink">
          <SketchSvg size={52}><Boil frames={LOCK_ICON.frames} /></SketchSvg>
        </div>
        <h1 className="text-silver mx-auto text-3xl font-black uppercase tracking-tight mb-3">Haus for Mac</h1>
        <p className="text-[12px] font-mono-main text-ink/50 mb-10">Sign in here, then go back to the app.</p>

        {error && (
          <div className="bg-rust/10 border border-rust text-rust text-[11px] font-black px-4 py-3 mb-8 rounded-box">{error}</div>
        )}

        <Button onClick={signIn} disabled={busy} className="w-full">
          {busy ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <IconLogin size={20} />
              <span>CONTINUE WITH GOOGLE</span>
            </>
          )}
        </Button>
        <Button tone="ghost" size="sm" onClick={cancel} className="mt-6">Cancel</Button>
      </div>
    </div>
  );
};
