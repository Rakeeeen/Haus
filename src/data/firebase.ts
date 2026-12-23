import { initializeApp } from "firebase/app";
import { CACHE_SIZE_UNLIMITED, connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from "firebase/auth";

/**
 * The local emulators instead of the real project — only in a build made with `VITE_HAUS_EMULATOR=1` (the screen audit,
 * `scripts/audit/`). Vite replaces the flag when it builds, so the real site carries none of this.
 */
const EMULATOR = import.meta.env.VITE_HAUS_EMULATOR === '1';

/** Also used by `data/auth.ts` for the Mac app's sign-in helper, a second Firebase app with nothing kept on the device. */
export const firebaseConfig = {
  apiKey: "AIzaSyDpyaBASLG6ZgWXQND0J4gN6OoJFGhRmb4",
  authDomain: "rakeeen-home.firebaseapp.com",
  projectId: EMULATOR ? "demo-haus" : "rakeeen-home",
  storageBucket: "rakeeen-home.firebasestorage.app",
  messagingSenderId: "725227885738",
  appId: "1:725227885738:web:0d9c7bb3bce88735202cd3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// `experimentalForceLongPolling` bypasses the Firestore WebChannel transport, which
// is what throws "INTERNAL ASSERTION FAILED: Unexpected state (ca9/b815)" and then
// permanently wedges the client (the reason a full page reload was needed to recover).
//
// The cache is kept in the browser (IndexedDB), shared by this site's tabs. Without it every
// page load and refresh re-reads every document of every list — each one a billed read, and
// the free plan allows 50,000 a day. With it, a list opens from the copy on this device and the
// server sends only what changed (for a list watched again within about half an hour).
// Signing out wipes it (`signOutUser` in auth.ts), so the next person on this browser never sees
// what the last one had. useFirebaseSync still mirrors every value to localStorage for instant paint.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  // Never trimmed by size: the tasks and notes are read by their changes only (data/deltaSync.ts), which trusts this copy to
  // still hold every document it was given. (It is small — a few MB — and signing out wipes it.)
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager(), cacheSizeBytes: CACHE_SIZE_UNLIMITED }),
});
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Always ask which account.
googleProvider.setCustomParameters({ prompt: 'select_account' });

if (EMULATOR) {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  // The audit signs in as the seeded test owner (scripts/audit/seed.mjs). The Auth emulator takes an unsigned Google token,
  // so the rules see a Google sign-in, as they require, without Google.
  (window as unknown as { hausEmulatorSignIn: (googleToken: string) => Promise<unknown> }).hausEmulatorSignIn =
    (googleToken) => signInWithCredential(auth, GoogleAuthProvider.credential(googleToken));
}
