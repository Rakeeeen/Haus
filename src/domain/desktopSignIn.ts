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

/**
 * Google's own account list, straight away: no page of Haus's asks "Continue with Google" first. Google sends the answer
 * back to `returnTo` (which must be listed for the client in Google Cloud), with the app's request carried in `state`.
 */
export function googleChooserUrl(clientId: string, request: DesktopSignInRequest, returnTo: string, nonce: string): string {
  const params = new URLSearchParams({
    client_id: clientId, redirect_uri: returnTo, response_type: 'id_token token', scope: 'openid email profile',
    prompt: 'select_account', state: `${request.port}.${request.state}`, nonce,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/** Google's answer in the address it came back to (`location.hash`), or null when the address is anything else. */
export function googleReturn(hash: string): { request: DesktopSignInRequest; answer: { idToken: string; accessToken: string | null } | { error: string } } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const [port, state] = (params.get('state') ?? '').split('.');
  const request = desktopSignInRequest(`?desktop-sign-in=${port}&state=${state ?? ''}`);
  if (!request) return null;
  const idToken = params.get('id_token');
  if (idToken) return { request, answer: { idToken, accessToken: params.get('access_token') } };
  return params.has('error') ? { request, answer: { error: 'cancelled' } } : null;
}

/**
 * The page the browser ends on, once the app has the answer (`/?desktop-signed-in=<port>&state=…`, sent there by the app):
 * where its button asks the app to come to the front. Null on any other visit.
 */
export function signedInNotice(search: string): { openUrl: string; failed: boolean } | null {
  const params = new URLSearchParams(search);
  const request = desktopSignInRequest(`?desktop-sign-in=${params.get('desktop-signed-in')}&state=${params.get('state') ?? ''}`);
  return request && { openUrl: `http://127.0.0.1:${request.port}/open?state=${request.state}`, failed: params.has('failed') };
}
