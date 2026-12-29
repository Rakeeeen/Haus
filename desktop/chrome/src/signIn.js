// Signing in with Google from the app, as desktop/src-tauri/src/sign_in.rs did: Google won't sign in inside an app's own
// window, so it happens in the Mac's browser and comes back to a port only this Mac can reach (RFC 8252). The browser is
// sent on to a page of Haus's own whose button brings the app up.
const http = require('node:http');
const crypto = require('node:crypto');
const { shell } = require('electron');
const { HOME } = require('./site');
const { readCallback, lastPage } = require('./signInCallback');
const { showWindow } = require('./window');

/** How long the app waits for the browser. */
const WAIT_MS = 5 * 60_000;
/** How long the last page's button is still answered. */
const LINGER_MS = 60_000;

function signIn() {
  return new Promise((resolve, reject) => {
    const state = crypto.randomBytes(16).toString('hex');
    let timer = 0;
    let answered = false;
    const close = () => { clearTimeout(timer); server.close(); };
    const reply = (response, status, headers = {}) => { response.writeHead(status, { 'Cache-Control': 'no-store', Connection: 'close', ...headers }); response.end(); };
    const server = http.createServer((request, response) => {
      const url = new URL(request.url, 'http://127.0.0.1');
      // The last page's button. Nothing to show for it, so the browser stays on that page.
      if (url.pathname === '/open' && answered && url.searchParams.get('state') === state) {
        showWindow();
        return reply(response, 204);
      }
      const { status, kind, end } = readCallback(request.url, state);
      if (!end || answered) return reply(response, status === 200 ? 204 : status);
      answered = true;
      clearTimeout(timer);
      timer = setTimeout(close, LINGER_MS);
      // On to Haus's own page, which also takes Google's tokens out of the address.
      reply(response, 302, { Location: lastPage(HOME, server.address().port, state, kind) });
      if (end.error) reject(new Error(end.error));
      else resolve(end.tokens);
    });
    server.on('error', (error) => { close(); reject(error); });
    timer = setTimeout(() => { close(); reject(new Error('timeout')); }, WAIT_MS);
    server.listen(0, '127.0.0.1', () => {
      void shell.openExternal(`${HOME}/?desktop-sign-in=${server.address().port}&state=${state}`);
    });
  });
}

module.exports = { signIn };
