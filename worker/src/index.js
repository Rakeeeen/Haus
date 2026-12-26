// Haus's Worker (Cloudflare, free plan): the one thing that runs when no computer of Hamed's is on. The app asks it to tell
// Slack about a task (POST /task) or to pull his watch now (POST /health/sync), both with the person's Firebase ID token.
// Every minute it keeps the calendar blocks fresh and brings in the watch's figures, and at nine it tells of late tasks.
// Secrets are set in Cloudflare, never in this repository (see worker/README.md).
import { firestore } from './firestore.js';
import { serviceToken, verifyIdToken } from './google.js';
import { healthApi, healthToken, syncHealth } from './health.js';
import { isAllowed, syncCalendar, taskEvent, tellOverdue } from './jobs.js';
import { slack } from './slack.js';

const SCOPES = ['https://www.googleapis.com/auth/datastore', 'https://www.googleapis.com/auth/calendar.readonly'];
const ORIGINS = /^(https:\/\/haus\.rakeeeen\.com|http:\/\/localhost(:\d+)?)$/;

async function dependencies(env) {
  const key = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const token = await serviceToken(key, SCOPES);
  const events = async ({ timeMin, timeMax }) => {
    const query = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
    const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(env.CALENDAR_ID)}/events?${query}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error(`Calendar ${response.status}`);
    return (await response.json()).items ?? [];
  };
  const store = firestore(env.FIREBASE_PROJECT, token);
  return {
    store,
    slack: slack({ token: env.SLACK_BOT_TOKEN, userToken: env.SLACK_USER_TOKEN, emails: JSON.parse(env.SLACK_EMAILS || '{}'), store }),
    calendar: events,
    ownerUid: env.OWNER_UID,
    ownerName: env.OWNER_NAME,
    ownerEmail: env.OWNER_EMAIL,
    appUrl: env.APP_URL,
    updatesChannel: env.UPDATES_CHANNEL,
  };
}

const corsFor = (origin) => ({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' });
const reply = (status, body, origin) => new Response(body ? JSON.stringify(body) : null, { status, headers: { 'Content-Type': 'application/json', ...corsFor(origin) } });

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    if (!ORIGINS.test(origin)) return new Response(null, { status: 403 });
    if (request.method === 'OPTIONS') return reply(204, null, origin);
    const path = new URL(request.url).pathname;
    if (request.method !== 'POST' || (path !== '/task' && path !== '/health/sync')) return reply(404, null, origin);
    const who = await verifyIdToken((request.headers.get('Authorization') ?? '').replace(/^Bearer /, ''), env.FIREBASE_PROJECT);
    if (!who) return reply(401, null, origin);
    // Hamed asking for his watch now: everything is asked for at once, without waiting for the quarter hour.
    if (path === '/health/sync') {
      if (who.uid !== env.OWNER_UID || !env.GOOGLE_HEALTH_REFRESH_TOKEN) return reply(403, null, origin);
      const [deps, token] = await Promise.all([dependencies(env), healthToken(env)]);
      return reply(200, { changed: await syncHealth({ store: deps.store, api: healthApi(token) }, Date.now(), { everything: true }) }, origin);
    }
    const event = await request.json().catch(() => null);
    if (!event || typeof event.taskId !== 'string' || !/^[\w-]{1,64}$/.test(event.taskId)) return reply(400, null, origin);
    const deps = await dependencies(env);
    if (!(await isAllowed(deps, who))) return reply(403, null, origin);
    return reply(200, await taskEvent(deps, who, event), origin);
  },

  async scheduled(_event, env) {
    const deps = await dependencies(env);
    // The watch joins once Hamed has signed in to Google Health (health-signin.mjs).
    const watch = env.GOOGLE_HEALTH_REFRESH_TOKEN ? [healthToken(env).then((token) => syncHealth({ store: deps.store, api: healthApi(token) }))] : [];
    const results = await Promise.allSettled([syncCalendar(deps), tellOverdue(deps), ...watch]);
    results.filter((r) => r.status === 'rejected').forEach((r) => console.error(r.reason?.message ?? r.reason));
  },
};
