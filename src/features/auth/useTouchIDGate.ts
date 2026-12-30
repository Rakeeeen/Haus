import { useEffect, useRef, useState } from 'react';
import type { AuthUser } from '@/data/auth';
import { requestDeviceCode, verifyDeviceCode } from '@/data/deviceAuth';
import { Cancelled, keysHere } from '@/data/deviceKey';
import { moneyLockAvailable, prepareChallenge, readMoneyLock, sendOpening, signForMoney } from '@/data/moneyLock';
import { getStoredCredentialIds, isBiometricSupported, registerTouchID, verifyTouchID } from '@/data/webauthn';
import { desktopCall, isDesktopApp } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';
import { byFace } from '@/shared/account/biometric';

export type GateStage = 'checking' | 'register' | 'verify' | 'get_code' | 'enter_code' | 'error';

const notRecognised = () => byFace(tr('Face ID didn’t recognise you. Try again.'), tr('Not recognised. Try again.'));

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
  // With the money locked and a key for it here, the one fingerprint opens both (SPEC 3.7).
  const moneyKeys = useRef<string[]>([]);

  useEffect(() => {
    if (!moneyLockAvailable()) return;
    void readMoneyLock().then(async (lock) => {
      if (!lock.keys.length) return;
      moneyKeys.current = await keysHere(lock.keys, true);
      if (moneyKeys.current.length) await prepareChallenge();
    }).catch((error) => console.warn('Money lock not read:', error));
  }, [user.uid]);

  useEffect(() => {
    async function init() {
      if (desktop) {
        setStage('verify');
        return;
      }
      if (!isBiometricSupported()) {
        setErrorMsg(byFace(tr('This browser does not support Face ID.'), tr('This browser does not support Touch ID.')));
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
      setErrorMsg(cancelled ? tr('Cancelled. Try again.') : byFace(tr('Registration failed. Make sure Face ID is on.'), tr('Registration failed. Make sure Touch ID is enabled.')));
    }
  });

  /** True once the money's key has let them in (or they said no to it): the ordinary check is not asked too. */
  const byMoneyKey = async (): Promise<boolean> => {
    if (!moneyKeys.current.length) return false;
    try {
      const signed = await signForMoney(moneyKeys.current, tr('open Haus'));
      onCleared();
      void sendOpening(signed).catch((error) => console.warn('Money not opened:', error));
      return true;
    } catch (error) {
      if (error instanceof Cancelled) { setErrorMsg(notRecognised()); return true; }
      return false; // no network, or the key is gone: the screen still opens by the ordinary check
    }
  };

  const verify = () => busyWith(async () => {
    if (await byMoneyKey()) return;
    if (desktop) {
      const ok = await desktopCall<boolean>('touch_id', { reason: tr('open Haus') }).catch(() => false);
      if (ok) onCleared();
      else setErrorMsg(notRecognised());
      return;
    }
    const result = await verifyTouchID(credentialIds);
    if (result === 'ok') onCleared();
    else if (result === 'not_registered') {
      // No credential for this domain — switch to register mode
      setCredentialIds([]);
      setStage('register');
    } else setErrorMsg(byFace(notRecognised(), tr('Wrong fingerprint. Try again.')));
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
