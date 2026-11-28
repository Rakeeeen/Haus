// Reading a Google Calendar with the bot's own service account (the key it already has for Firestore). The calendar's owner
// shares it with that account, read-only; nothing secret is typed anywhere and the bot can't change an event.

import crypto from 'crypto';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://www.googleapis.com/calendar/v3/calendars';
const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';
const TIMEOUT_MS = 20_000;

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** The signed request for an access token (a service account's own sign-in: a JWT signed with its private key). */
export function signedAssertion(key, nowSeconds) {
  const body = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: key.client_email, scope: SCOPE, aud: TOKEN_URL, iat: nowSeconds, exp: nowSeconds + 3600 })}`;
  return `${body}.${crypto.sign('RSA-SHA256', Buffer.from(body), key.private_key).toString('base64url')}`;
}

export class CalendarError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'CalendarError';
    this.status = status;
  }
}

/** What went wrong in words that say what to do about it. */
export function explainCalendarError(error, accountEmail) {
  const message = error?.message || String(error);
  if (/has not been used|is disabled|accessNotConfigured/i.test(message)) return `the Google Calendar API is not enabled for the Firebase project. ${message}`;
  if (error?.status === 404) return `the calendar was not found. Share it with ${accountEmail} ("See all event details") and check CALENDAR_ID in backend/.env.`;
  if (error?.status === 403) return `access was refused. Share the calendar with ${accountEmail} ("See all event details"). ${message}`;
  return message;
}

async function readJson(response) {
  const body = await response.json().catch(() => ({}));
  if (response.ok) return body;
  const detail = body.error?.message || body.error_description || body.error || response.statusText;
  throw new CalendarError(response.status, String(detail));
}

/** A reader of one calendar. `events(window)` returns every event in it, repeats already laid out one by one. */
export function createCalendarClient({ key, calendarId, fetchImpl = fetch, now = () => Date.now() }) {
  let token = null;
  let expiresAt = 0;

  async function accessToken() {
    if (token && now() < expiresAt) return token;
    const body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: signedAssertion(key, Math.floor(now() / 1000)) });
    const got = await readJson(await fetchImpl(TOKEN_URL, { method: 'POST', body, signal: AbortSignal.timeout(TIMEOUT_MS) }));
    token = got.access_token;
    // Renewed five minutes early.
    expiresAt = now() + (Number(got.expires_in || 3600) - 300) * 1000;
    return token;
  }

  async function events({ timeMin, timeMax }) {
    const found = [];
    let pageToken = '';
    do {
      const query = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250', ...(pageToken ? { pageToken } : {}) });
      const response = await fetchImpl(`${API}/${encodeURIComponent(calendarId)}/events?${query}`, {
        headers: { Authorization: `Bearer ${await accessToken()}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const page = await readJson(response);
      found.push(...(page.items ?? []));
      pageToken = page.nextPageToken ?? '';
    } while (pageToken);
    return found;
  }

  return { events };
}
