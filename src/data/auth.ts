import { tr } from '@/lib/i18n';
import { getApps, initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver, GoogleAuthProvider, inMemoryPersistence, initializeAuth, onAuthStateChanged, signInWithCredential,
  signInWithPopup, signOut, type Auth, type User,
} from 'firebase/auth';
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore';
import { auth, db, firebaseConfig, googleProvider } from '@/data/firebase';

/** Who is signed in (Firebase Auth's user). Everything outside `data/` reaches sign-in through this file, never `firebase/auth`. */
export type AuthUser = User;

export const signInWithGoogle = (): Promise<unknown> => signInWithPopup(auth, googleProvider);

/** Google's answer to a sign-in, as the Mac app carries it from the browser back to its own window. */
export interface GoogleTokens {
  idToken: string;
  accessToken?: string | null;
}

let helperAuth: Auth | null = null;
/**
 * The browser half of the Mac app's sign-in (`features/auth/DesktopSignIn.tsx`): Google's usual popup, on a second
 * Firebase app that keeps nothing (in-memory), so it doesn't sign this browser itself in or out. Returns Google's tokens.
 */
export async function googleTokensByPopup(): Promise<GoogleTokens> {
  if (!helperAuth) {
    const helper = getApps().find((app) => app.name === 'desktop-sign-in') ?? initializeApp(firebaseConfig, 'desktop-sign-in');
    helperAuth = initializeAuth(helper, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  }
  const result = await signInWithPopup(helperAuth, new GoogleAuthProvider());
  const credential = GoogleAuthProvider.credentialFromResult(result);
  await signOut(helperAuth);
  if (!credential?.idToken) throw new Error(tr('Google sent no sign-in.'));
  return { idToken: credential.idToken, accessToken: credential.accessToken ?? null };
}

/** The Mac app's half: signs in with the tokens the browser sent back. */
export const signInWithGoogleTokens = ({ idToken, accessToken }: GoogleTokens): Promise<unknown> =>
  signInWithCredential(auth, GoogleAuthProvider.credential(idToken, accessToken ?? undefined));

/**
 * Signs out, wipes the copy of the data kept on this device (it belongs to whoever just left — the next person on this browser
 * must not be shown it) and reloads, so Firestore starts again clean.
 */
export async function signOutUser(): Promise<void> {
  await signOut(auth);
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch (error) {
    console.warn('Could not clear the data kept on this device:', error);
  }
  window.location.reload();
}

/** Calls `listener` with the signed-in user (or null) now and whenever it changes; returns how to stop listening. */
export const watchAuthUser = (listener: (user: AuthUser | null) => void | Promise<void>): (() => void) => onAuthStateChanged(auth, listener);
