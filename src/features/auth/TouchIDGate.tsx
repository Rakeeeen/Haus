import { toLatinDigits } from '@/domain/digits';
import React, { useEffect, useState } from 'react';
import { Button } from '@/ui/Button';
import { signOutUser, type AuthUser } from '@/data/auth';
import {
  getStoredCredentialIds,
  registerTouchID,
  verifyTouchID,
  isBiometricSupported,
} from '@/data/webauthn';
import { requestDeviceCode, verifyDeviceCode } from '@/data/deviceAuth';
import { desktopCall, isDesktopApp } from '@/lib/desktopShell';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { FINGERPRINT_ICON } from '@/ui/sketchIcons.data';
import { ThemeButton } from '@/ui/ThemeButton';
import { tr } from '@/lib/i18n';

interface Props {
  user: AuthUser;
  onCleared: () => void;
}

type Stage = 'checking' | 'register' | 'verify' | 'get_code' | 'enter_code' | 'error';

// The hand-drawn fingerprint; its line boils while Touch ID is being asked for.
const FingerprintVector: React.FC<{ scanning?: boolean }> = ({ scanning = false }) => (
  <SketchSvg size={52}>
    <Boil frames={FINGERPRINT_ICON.frames} paused={!scanning} />
  </SketchSvg>
);

export const TouchIDGate: React.FC<Props> = ({ user, onCleared }) => {
  const [stage, setStage] = useState<Stage>('checking');
  const [credentialIds, setCredentialIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [codeInput, setCodeInput] = useState('');

  // The Mac app asks macOS for Touch ID itself (an app's web view has no passkeys): nothing to register, ask at once.
  const desktop = isDesktopApp();

  useEffect(() => {
    async function init() {
      if (desktop) {
        setStage('verify');
        return;
      }
      if (!isBiometricSupported()) {
        setErrorMsg(tr('This browser does not support Touch ID.'));
        setStage('error');
        return;
      }
      try {
        const ids = await getStoredCredentialIds(user.uid);
        setCredentialIds(ids);
        setStage(ids.length === 0 ? 'register' : 'verify');
      } catch {
        setErrorMsg(tr('Failed to connect. Check your connection.'));
        setStage('error');
      }
    }
    init();
  }, [user.uid, desktop]);

  const handleRegister = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await registerTouchID(user.uid, user.email ?? user.uid);
      onCleared();
    } catch (e) {
      setErrorMsg(
        (e as { name?: string })?.name === 'NotAllowedError'
          ? tr('Cancelled. Try again.')
          : tr('Registration failed. Make sure Touch ID is enabled.')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      if (desktop) {
        const ok = await desktopCall<boolean>('touch_id', { reason: tr('open Haus') }).catch(() => false);
        if (ok) onCleared();
        else setErrorMsg(tr('Not recognised. Try again.'));
        return;
      }
      const result = await verifyTouchID(credentialIds);
      if (result === 'ok') {
        onCleared();
      } else if (result === 'not_registered') {
        // No credential for this domain — switch to register mode
        setCredentialIds([]);
        setStage('register');
      } else {
        setErrorMsg(tr('Wrong fingerprint. Try again.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGetCode = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await requestDeviceCode(user.uid);
      setStage('enter_code');
    } catch {
      setErrorMsg(tr('Failed to request code. Check your connection.'));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!codeInput.trim()) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const valid = await verifyDeviceCode(user.uid, codeInput);
      if (valid) {
        setStage('register');
        setCodeInput('');
      } else {
        setErrorMsg(tr('Wrong or expired code. Try again.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOutUser();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-300">

      <ThemeButton tone="ghost" className="absolute top-5 end-5 z-20" />

      <div className="w-full max-w-md card p-10 md:p-12 relative z-10 text-center">

        {/* Animated fingerprint icon */}
        <div className="flex justify-center mb-8">
          <div
            className="w-14 h-14 flex items-center justify-center text-ink"
          >
            <FingerprintVector scanning={stage === 'verify' || stage === 'register' || busy} />
          </div>
        </div>

        {/* Title */}
        <div className="mb-10">
          <h1 className="text-silver mx-auto text-3xl font-black uppercase tracking-tight">
            {stage === 'checking'   && tr('CHECKING…')}
            {stage === 'register'   && tr('REGISTER TOUCH ID')}
            {stage === 'verify'     && tr('TOUCH ID REQUIRED')}
            {stage === 'get_code'   && tr('GET ACCESS CODE')}
            {stage === 'enter_code' && tr('ENTER CODE')}
            {stage === 'error'      && tr('ACCESS DENIED')}
          </h1>
        </div>

        {/* Error */}
        {errorMsg && (
          <div className="bg-rust/10 border border-rust text-rust text-[12px] font-black px-4 py-3 mb-8 rounded-box">
            {errorMsg}
          </div>
        )}

        {/* CTA */}
        {stage === 'checking' && (
          <div className="flex justify-center py-2">
            <div className="w-5 h-5 border-2 border-ink/20 border-t-ink rounded-full animate-spin" />
          </div>
        )}

        {(stage === 'register' || stage === 'verify') && (
          <Button onClick={stage === 'register' ? handleRegister : handleVerify} disabled={busy} className="w-full">
            {busy
              ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : stage === 'register' ? tr('REGISTER ON THIS DEVICE') : tr('AUTHENTICATE')
            }
          </Button>
        )}

        {stage === 'verify' && !busy && !desktop && (
          <Button tone="ghost" size="sm" onClick={() => { setStage('get_code'); setErrorMsg(''); }} className="mt-4">
            {tr('No passkey on this device? Get a code')}
          </Button>
        )}

        {stage === 'get_code' && (
          <>
            <p className="text-[12px] font-mono-main text-ink-mute mb-6 leading-relaxed">
              {tr('Open your trusted device (Mac), then click the button below. A 6-digit code will appear there.')}
            </p>
            <Button onClick={handleGetCode} disabled={busy} className="w-full">
              {busy
                ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : tr('SEND CODE TO MY MAC')
              }
            </Button>
          </>
        )}

        {stage === 'enter_code' && (
          <>
            <p className="text-[12px] font-mono-main text-ink-mute mb-4 leading-relaxed">
              {tr('Enter the 6-digit code shown on your Mac.')}
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={codeInput}
              onChange={e => setCodeInput(toLatinDigits(e.target.value).replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full border border-ink/14 focus:border-ink bg-transparent rounded-box text-center text-3xl font-black font-mono-main tracking-[0.3em] py-3 mb-4 outline-none"
            />
            <Button onClick={handleVerifyCode} disabled={busy || codeInput.length < 6} className="w-full">
              {busy
                ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : tr('VERIFY CODE')
              }
            </Button>
          </>
        )}

        {stage !== 'checking' && (
          <Button tone="ghost" size="sm" onClick={handleLogout} className="mt-6">
            {tr('Sign out')}
          </Button>
        )}
      </div>
    </div>
  );
};
