import { describe, expect, it } from 'vitest';
import { desktopCallbackUrl, desktopSignInRequest } from '@/domain/desktopSignIn';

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
