import { tr } from '@/lib/i18n';
import { getApps, initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver, deleteUser, getAdditionalUserInfo, GoogleAuthProvider, inMemoryPersistence, initializeAuth, linkWithCredential,
  onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, unlink, updateProfile, type Auth, type User,
} from 'firebase/auth';
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore';
import { auth, db, firebaseConfig, googleProvider } from '@/data/firebase';

/** Who is signed in (Firebase Auth's user). Everything outside `data/` reaches sign-in through this file, never `firebase/auth`. */
export type AuthUser = User;

/** Changes the name Haus shows for the person signed in (their Google account is not touched). */
export const updateName = async (displayName: string): Promise<void> => { if (auth.currentUser) await updateProfile(auth.currentUser, { displayName }); };

export const signInWithGoogle = (): Promise<unknown> => signInWithPopup(auth, googleProvider);

/** Google's answer to a sign-in, as the Mac app carries it from the browser back to its own window. */
export interface GoogleTokens {
  idToken: string;
  accessToken?: string | null;
}

let helperAuth: Auth | null = null;
/** A second Firebase app that keeps nothing (in memory): for asking Google who, without touching who is signed in here. */
function helper(): Auth {
  if (!helperAuth) {
    const app = getApps().find((each) => each.name === 'desktop-sign-in') ?? initializeApp(firebaseConfig, 'desktop-sign-in');
    helperAuth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  }
  return helperAuth;
}

/**
 * The browser half of the Mac app's sign-in (`features/auth/DesktopSignIn.tsx`): Google's usual popup, on the second app
 * above, so it doesn't sign this browser itself in or out. Returns Google's tokens.
 */
export async function googleTokensByPopup(): Promise<GoogleTokens> {
  const result = await signInWithPopup(helper(), new GoogleAuthProvider());
  const credential = GoogleAuthProvider.credentialFromResult(result);
  await signOut(helper());
  if (!credential?.idToken) throw new Error(tr('Google sent no sign-in.'));
  return { idToken: credential.idToken, accessToken: credential.accessToken ?? null };
}

/** The Mac app's half: signs in with the tokens the browser sent back. */
export const signInWithGoogleTokens = ({ idToken, accessToken }: GoogleTokens): Promise<unknown> =>
  signInWithCredential(auth, GoogleAuthProvider.credential(idToken, accessToken ?? undefined));

/** The Google account that opens this Haus account: its address may not be the one the account was first made with. */
export const googleOf = (user: AuthUser) => user.providerData.find((p) => p.providerId === 'google.com') ?? null;

export type GoogleMove = 'changed' | 'same' | 'taken' | 'cancelled';

/**
 * Moves the signed-in person to another Google account and keeps everything: the Haus account (its uid, its data, the e-mail
 * it was invited with) stays, and only the Google account that opens it changes. `taken` when that Gmail already opens
 * another Haus account. The old Gmail can still sign in (the account's e-mail is its), which is also what gets someone back
 * if linking the new one fails half way.
 */
export async function changeGoogleAccount(): Promise<GoogleMove> {
  const user = auth.currentUser;
  if (!user) return 'cancelled';
  const chooser = new GoogleAuthProvider();
  chooser.setCustomParameters({ prompt: 'select_account' });
  const picked = await signInWithPopup(helper(), chooser).catch((error: { code?: string }) => {
    if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') return null;
    throw error;
  });
  if (!picked) return 'cancelled';
  const credential = GoogleAuthProvider.credentialFromResult(picked);
  if (!getAdditionalUserInfo(picked)?.isNewUser || !credential) {
    const same = picked.user.uid === user.uid;
    await signOut(helper());
    return same ? 'same' : 'taken';
  }
  // Asking just made an empty account for that Gmail: take it away, or it could not be given to this one.
  await deleteUser(picked.user);
  const before = googleOf(user)?.displayName;
  await unlink(user, 'google.com');
  await linkWithCredential(user, credential);
  const now = googleOf(user);
  // The picture and the name follow the new account, unless the name was chosen here.
  await updateProfile(user, { photoURL: now?.photoURL ?? null, ...(user.displayName === before && now?.displayName ? { displayName: now.displayName } : {}) });
  return 'changed';
}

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
