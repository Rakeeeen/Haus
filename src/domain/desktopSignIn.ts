/**
 * The Mac app signs in through the browser (`desktop/src-tauri/src/sign_in.rs` explains why and how). The app opens Haus's
 * site at `/?desktop-sign-in=<port>&state=<random>`; once Google has answered, the browser is sent to the app's one-time
 * address on this Mac, `http://127.0.0.1:<port>/callback`, with the same `state` and Google's tokens.
 */

export interface DesktopSignInRequest {
  /** The port the app is listening on, on 127.0.0.1. */
  port: number;
  /** The app's random check that the answer is for the sign-in it started. */
  state: string;
}

/** The app's request in this page's address (`location.search`), or null when there is none or it is malformed. */
export function desktopSignInRequest(search: string): DesktopSignInRequest | null {
  const params = new URLSearchParams(search);
  const port = Number(params.get('desktop-sign-in'));
  const state = params.get('state') ?? '';
  if (!Number.isInteger(port) || port < 1024 || port > 65535) return null;
  if (!/^[0-9a-f]{16,128}$/.test(state)) return null;
  return { port, state };
}

/** Where to send the browser with Google's tokens (or with what went wrong). Always this Mac's own loopback address. */
export function desktopCallbackUrl(
  request: DesktopSignInRequest,
  answer: { idToken: string; accessToken?: string | null } | { error: string },
): string {
  const params = new URLSearchParams({ state: request.state });
  if ('error' in answer) {
    params.set('error', answer.error);
  } else {
    params.set('id_token', answer.idToken);
    if (answer.accessToken) params.set('access_token', answer.accessToken);
  }
  return `http://127.0.0.1:${request.port}/callback?${params.toString()}`;
}
