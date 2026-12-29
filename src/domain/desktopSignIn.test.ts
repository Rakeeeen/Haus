import { describe, expect, it } from 'vitest';
import { desktopCallbackUrl, desktopSignInRequest, googleChooserUrl, googleReturn, signedInNotice } from '@/domain/desktopSignIn';

const STATE = '0123456789abcdef0123456789abcdef';

describe('desktopSignInRequest', () => {
  it('reads the port and state the app opened the page with', () => {
    expect(desktopSignInRequest(`?desktop-sign-in=51234&state=${STATE}`)).toEqual({ port: 51234, state: STATE });
  });

  it('is null on an ordinary visit', () => {
    expect(desktopSignInRequest('')).toBeNull();
  });

  it('refuses a port outside the ones an app can listen on', () => {
    expect(desktopSignInRequest(`?desktop-sign-in=80&state=${STATE}`)).toBeNull();
    expect(desktopSignInRequest(`?desktop-sign-in=70000&state=${STATE}`)).toBeNull();
    expect(desktopSignInRequest(`?desktop-sign-in=abc&state=${STATE}`)).toBeNull();
  });

  it('refuses a state that is not the app’s random hex', () => {
    expect(desktopSignInRequest('?desktop-sign-in=51234&state=short')).toBeNull();
    expect(desktopSignInRequest(`?desktop-sign-in=51234&state=${STATE}<script>`)).toBeNull();
  });
});

describe('desktopCallbackUrl', () => {
  const request = { port: 51234, state: STATE };

  it('sends the tokens to this Mac’s loopback address only', () => {
    const url = new URL(desktopCallbackUrl(request, { idToken: 'a.b+c', accessToken: 'ya29' }));
    expect(url.origin).toBe('http://127.0.0.1:51234');
    expect(url.pathname).toBe('/callback');
    expect(url.searchParams.get('state')).toBe(STATE);
    expect(url.searchParams.get('id_token')).toBe('a.b+c');
    expect(url.searchParams.get('access_token')).toBe('ya29');
  });

  it('leaves out an access token Google did not give', () => {
    expect(new URL(desktopCallbackUrl(request, { idToken: 'x' })).searchParams.has('access_token')).toBe(false);
  });

  it('can carry what went wrong instead', () => {
    const url = new URL(desktopCallbackUrl(request, { error: 'cancelled' }));
    expect(url.searchParams.get('error')).toBe('cancelled');
    expect(url.searchParams.has('id_token')).toBe(false);
  });
});

describe('straight to the account list', () => {
  const request = { port: 51234, state: STATE };

  it('asks Google for the accounts, to come back with the app’s request', () => {
    const url = new URL(googleChooserUrl('client-1', request, 'https://haus.rakeeeen.com/', 'n1'));
    expect(url.origin).toBe('https://accounts.google.com');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ client_id: 'client-1', redirect_uri: 'https://haus.rakeeeen.com/', prompt: 'select_account', nonce: 'n1', state: `51234.${STATE}` });
  });
  it('reads Google’s answer back, tokens or refusal', () => {
    expect(googleReturn(`#state=51234.${STATE}&id_token=abc&access_token=def`)).toEqual({ request, answer: { idToken: 'abc', accessToken: 'def' } });
    expect(googleReturn(`#error=access_denied&state=51234.${STATE}`)).toEqual({ request, answer: { error: 'cancelled' } });
  });
  it('is not every address with a mark in it', () => {
    expect(googleReturn('#/water')).toBeNull();
    expect(googleReturn('#id_token=abc&state=nonsense')).toBeNull();
    expect(googleReturn('')).toBeNull();
  });
});

describe('back from the sign-in, to the last page', () => {
  it('knows where the button asks the app to come up', () => {
    expect(signedInNotice(`?desktop-signed-in=51234&state=${STATE}`)).toEqual({ openUrl: `http://127.0.0.1:51234/open?state=${STATE}`, failed: false });
    expect(signedInNotice(`?desktop-signed-in=51234&state=${STATE}&failed=1`)?.failed).toBe(true);
  });
  it('is null for any other address, and never points anywhere but this Mac', () => {
    expect(signedInNotice('')).toBeNull();
    expect(signedInNotice(`?desktop-signed-in=evil.com&state=${STATE}`)).toBeNull();
  });
});
