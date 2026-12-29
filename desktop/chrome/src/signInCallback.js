// What a request to the loopback address means (the pure half of signIn.js). Only a callback carrying the `state` this
// sign-in began with is listened to: it is what stops any other page from handing the app someone else's sign-in.

/** `target` is the request's path with its query. `end` is set when the wait is over: with tokens, or with an error. */
function readCallback(target, state) {
  const url = new URL(target, 'http://127.0.0.1');
  if (url.pathname !== '/callback') return { status: 404, kind: 'missing' };
  if (url.searchParams.get('state') !== state) return { status: 400, kind: 'stranger' };
  const error = url.searchParams.get('error');
  if (error) return { status: 200, kind: 'failed', end: { error } };
  const idToken = url.searchParams.get('id_token');
  if (!idToken) return { status: 400, kind: 'failed' };
  return { status: 200, kind: 'done', end: { tokens: { idToken, accessToken: url.searchParams.get('access_token') || null } } };
}

/** Haus's own last page (features/auth/DesktopSignedIn), where the browser is sent once the app has the answer. */
const lastPage = (home, port, state, kind) => `${home}/?desktop-signed-in=${port}&state=${state}${kind === 'done' ? '' : '&failed=1'}`;

module.exports = { readCallback, lastPage };
