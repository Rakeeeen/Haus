import { describe, expect, it } from 'vitest';
import { lastPage, readCallback } from './signInCallback';

describe('the sign-in callback', () => {
  it('takes the tokens of its own sign-in', () => {
    const read = readCallback('/callback?state=ab12&id_token=x.y%2Bz&access_token=ya29', 'ab12');
    expect(read.end).toEqual({ tokens: { idToken: 'x.y+z', accessToken: 'ya29' } });
  });
  it("ignores another page's state", () => {
    const read = readCallback('/callback?state=other&id_token=x', 'ab12');
    expect(read.status).toBe(400);
    expect(read.end).toBeUndefined();
  });
  it('is not every path', () => {
    expect(readCallback('/favicon.ico', 'ab12').status).toBe(404);
  });
  it('ends with the reason when Google did not finish', () => {
    expect(readCallback('/callback?state=ab12&error=cancelled', 'ab12').end).toEqual({ error: 'cancelled' });
  });
  it('leaves the browser on Haus, with nothing of Google in the address', () => {
    expect(lastPage('https://haus.rakeeeen.com', 5000, 'ab', 'done')).toBe('https://haus.rakeeeen.com/?desktop-signed-in=5000&state=ab');
    expect(lastPage('https://haus.rakeeeen.com', 5000, 'ab', 'failed')).toContain('&failed=1');
  });
});
