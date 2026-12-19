import React from 'react';
import { signOutUser, type AuthUser } from '@/data/auth';
import { toLatinDigits } from '@/domain/digits';
import { AuthError } from '@/features/auth/components/AuthError';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { useTouchIDGate, type GateStage } from '@/features/auth/useTouchIDGate';
import { Button } from '@/ui/Button';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { Spinner } from '@/ui/Spinner';
import { FINGERPRINT_ICON } from '@/ui/sketchIcons.data';
import { ThemeButton } from '@/ui/ThemeButton';
import { tr } from '@/lib/i18n';

const TITLE: Record<GateStage, string> = {
  checking: tr('CHECKING…'), register: tr('REGISTER TOUCH ID'), verify: tr('TOUCH ID REQUIRED'),
  get_code: tr('GET ACCESS CODE'), enter_code: tr('ENTER CODE'), error: tr('ACCESS DENIED'),
};
const NOTE = 'text-[12px] font-mono-main text-ink-mute leading-relaxed';

/** Hamed's fingerprint, asked before anything of his is shown (the steps: `useTouchIDGate`). */
export const TouchIDGate: React.FC<{ user: AuthUser; onCleared: () => void }> = ({ user, onCleared }) => {
  const { stage, errorMsg, busy, desktop, codeInput, setCodeInput, register, verify, askForCode, sendCode, verifyCode } = useTouchIDGate(user, onCleared);
  const asking = stage === 'verify' || stage === 'register';

  return (
    <AuthScreen
      title={TITLE[stage]}
      gap="mb-10"
      corner={<ThemeButton tone="ghost" className="absolute top-5 end-5 z-20" />}
      // The hand-drawn fingerprint; its line boils while Touch ID is being asked for.
      mark={<SketchSvg size={52}><Boil frames={FINGERPRINT_ICON.frames} paused={!(asking || busy)} /></SketchSvg>}
    >
      <AuthError message={errorMsg} />

      {stage === 'checking' && <div className="flex justify-center py-2"><Spinner tone="ink" /></div>}

      {asking && (
        <Button onClick={stage === 'register' ? register : verify} disabled={busy} className="w-full">
          {busy ? <Spinner /> : stage === 'register' ? tr('REGISTER ON THIS DEVICE') : tr('AUTHENTICATE')}
        </Button>
      )}

      {stage === 'verify' && !busy && !desktop && (
        <Button tone="ghost" size="sm" onClick={askForCode} className="mt-4">{tr('No passkey on this device? Get a code')}</Button>
      )}

      {stage === 'get_code' && (
        <>
          <p className={`${NOTE} mb-6`}>{tr('Open your trusted device (Mac), then click the button below. A 6-digit code will appear there.')}</p>
          <Button onClick={sendCode} disabled={busy} className="w-full">{busy ? <Spinner /> : tr('SEND CODE TO MY MAC')}</Button>
        </>
      )}

      {stage === 'enter_code' && (
        <>
          <p className={`${NOTE} mb-4`}>{tr('Enter the 6-digit code shown on your Mac.')}</p>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={codeInput}
            onChange={(e) => setCodeInput(toLatinDigits(e.target.value).replace(/\D/g, ''))}
            aria-label={tr('Enter the 6-digit code shown on your Mac.')}
            placeholder="000000"
            className="w-full border border-ink/14 focus:border-ink bg-transparent rounded-box text-center text-3xl font-black font-mono-main tracking-[0.3em] py-3 mb-4 outline-none"
          />
          <Button onClick={verifyCode} disabled={busy || codeInput.length < 6} className="w-full">{busy ? <Spinner /> : tr('VERIFY CODE')}</Button>
        </>
      )}

      {stage !== 'checking' && (
        <Button tone="ghost" size="sm" onClick={() => void signOutUser()} className="mt-6">{tr('Sign out')}</Button>
      )}
    </AuthScreen>
  );
};
