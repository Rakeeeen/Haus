import { useEffect, useState } from 'react';
import type { AuthUser } from '@/data/auth';
import { requestDeviceCode, verifyDeviceCode } from '@/data/deviceAuth';
import { getStoredCredentialIds, isBiometricSupported, registerTouchID, verifyTouchID } from '@/data/webauthn';
import { desktopCall, isDesktopApp } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

export type GateStage = 'checking' | 'register' | 'verify' | 'get_code' | 'enter_code' | 'error';

/**
 * The fingerprint gate's steps: ask for the fingerprint (or register this device's first), or, on a device with none, get a code
 * on a trusted one and register after it.
 */
export function useTouchIDGate(user: AuthUser, onCleared: () => void) {
  const [stage, setStage] = useState<GateStage>('checking');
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

  /** One step at a time: the button spins, and the last error is cleared first. */
  const busyWith = async (step: () => Promise<void>) => {
    setBusy(true);
    setErrorMsg('');
    try {
      await step();
    } finally {
      setBusy(false);
    }
  };

  const register = () => busyWith(async () => {
    try {
      await registerTouchID(user.uid, user.email ?? user.uid);
      onCleared();
    } catch (e) {
      const cancelled = (e as { name?: string })?.name === 'NotAllowedError';
      setErrorMsg(cancelled ? tr('Cancelled. Try again.') : tr('Registration failed. Make sure Touch ID is enabled.'));
    }
  });

  const verify = () => busyWith(async () => {
    if (desktop) {
      const ok = await desktopCall<boolean>('touch_id', { reason: tr('open Haus') }).catch(() => false);
      if (ok) onCleared();
      else setErrorMsg(tr('Not recognised. Try again.'));
      return;
    }
    const result = await verifyTouchID(credentialIds);
    if (result === 'ok') onCleared();
    else if (result === 'not_registered') {
      // No credential for this domain — switch to register mode
      setCredentialIds([]);
      setStage('register');
    } else setErrorMsg(tr('Wrong fingerprint. Try again.'));
  });

  const askForCode = () => { setStage('get_code'); setErrorMsg(''); };

  const sendCode = () => busyWith(async () => {
    try {
      await requestDeviceCode(user.uid);
      setStage('enter_code');
    } catch {
      setErrorMsg(tr('Failed to request code. Check your connection.'));
    }
  });

  const verifyCode = async () => {
    if (!codeInput.trim()) return;
    await busyWith(async () => {
      if (await verifyDeviceCode(user.uid, codeInput)) {
        setStage('register');
        setCodeInput('');
      } else setErrorMsg(tr('Wrong or expired code. Try again.'));
    });
  };

  return { stage, errorMsg, busy, desktop, codeInput, setCodeInput, register, verify, askForCode, sendCode, verifyCode };
}
