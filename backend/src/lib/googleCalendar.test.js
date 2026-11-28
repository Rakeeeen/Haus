import crypto from 'crypto';
import { describe, expect, it, vi } from 'vitest';
import { CalendarError, createCalendarClient, explainCalendarError, signedAssertion } from './googleCalendar.js';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const key = { client_email: 'bot@project.iam.gserviceaccount.com', private_key: privateKey };
const answer = (body, status = 200) => ({ ok: status < 400, status, statusText: 'x', json: async () => body });

describe('signedAssertion', () => {
  it('asks for read-only access, signed by the account', () => {
    const [head, claims, signature] = signedAssertion(key, 1000).split('.');
    expect(JSON.parse(Buffer.from(claims, 'base64url'))).toMatchObject({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/calendar.readonly', iat: 1000, exp: 4600 });
    expect(crypto.verify('RSA-SHA256', Buffer.from(`${head}.${claims}`), publicKey, Buffer.from(signature, 'base64url'))).toBe(true);
  });
});

describe('createCalendarClient', () => {
  it('signs in once and follows every page', async () => {
    const fetchImpl = vi.fn(async (url) => {
      if (url.includes('oauth2')) return answer({ access_token: 't', expires_in: 3600 });
      return url.includes('pageToken=next') ? answer({ items: [{ id: '2' }] }) : answer({ items: [{ id: '1' }], nextPageToken: 'next' });
    });
    const client = createCalendarClient({ key, calendarId: 'me@example.com', fetchImpl });
    const window = { timeMin: 'a', timeMax: 'b' };
    expect(await client.events(window)).toEqual([{ id: '1' }, { id: '2' }]);
    await client.events(window);
    expect(fetchImpl.mock.calls.filter(([url]) => url.includes('oauth2'))).toHaveLength(1);
    expect(fetchImpl.mock.calls[1][0]).toContain('/calendars/me%40example.com/events?');
    expect(fetchImpl.mock.calls[1][0]).toContain('singleEvents=true');
  });

  it('turns a refusal into an error with its status', async () => {
    const fetchImpl = vi.fn(async (url) => (url.includes('oauth2') ? answer({ access_token: 't' }) : answer({ error: { message: 'Not Found' } }, 404)));
    const client = createCalendarClient({ key, calendarId: 'x', fetchImpl });
    const error = await client.events({ timeMin: 'a', timeMax: 'b' }).catch((e) => e);
    expect(error).toBeInstanceOf(CalendarError);
    expect(explainCalendarError(error, key.client_email)).toContain(key.client_email);
  });
});
