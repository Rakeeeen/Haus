/** The web client Google made for this Firebase project. Public: it is part of every sign-in address. */
export const GOOGLE_WEB_CLIENT_ID = '725227885738-t2ecr62au6bm23bg4ckch8g4dac8d389.apps.googleusercontent.com';

/**
 * The addresses of Haus listed as "Authorised redirect URIs" of that client in Google Cloud. From these the Mac app's
 * sign-in opens straight on Google's account list; from any other it shows the "Continue with Google" button first.
 * Add one there before adding it here, or Google refuses it (`redirect_uri_mismatch`).
 */
export const DIRECT_SIGN_IN_ORIGINS: readonly string[] = ['https://haus.rakeeeen.com', 'http://localhost:5190'];
