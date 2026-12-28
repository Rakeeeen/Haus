// Haus's Worker (Cloudflare, free plan): the one thing that runs when no computer of Hamed's is on. The app asks it to tell
// Slack about a task (POST /task, with the person's Firebase ID token); every minute it keeps the calendar blocks fresh,
// brings in the watch's figures, and at nine it tells of late tasks.
// Secrets are set in Cloudflare, never in this repository (see worker/README.md).
import { firestore } from './firestore.js';
import { foodRequest, hasFoodKey } from './food.js';
import { serviceToken, verifyIdToken } from './google.js';
import { healthApi, healthToken, syncHealth } from './health.js';
import { egyptHijriDay } from './hijri.js';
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

async function food(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!(await hasFoodKey(request.headers.get('Authorization'), env.FOOD_KEY))) return new Response(null, { status: 401 });
  const input = await request.json().catch(() => null);
  const { store } = await dependencies(env);
  const answer = await foodRequest(store, input);
  return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'Content-Type': 'application/json' } });
}

export default {
  async fetch(request, env) {
    // The MCP server's writes come from a server, not a page: they are let in by their key alone.
    if (new URL(request.url).pathname === '/food') return food(request, env);
    const origin = request.headers.get('Origin') ?? '';
    if (!ORIGINS.test(origin)) return new Response(null, { status: 403 });
    if (request.method === 'OPTIONS') return reply(204, null, origin);
    // A public date, the same for everyone: no token asked.
    if (request.method === 'GET' && new URL(request.url).pathname === '/hijri') return reply(200, { day: await egyptHijriDay() }, origin);
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/task') return reply(404, null, origin);
    const who = await verifyIdToken((request.headers.get('Authorization') ?? '').replace(/^Bearer /, ''), env.FIREBASE_PROJECT);
    if (!who) return reply(401, null, origin);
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
