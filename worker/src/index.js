// Haus's Worker (Cloudflare, free plan): the one thing that runs when no computer of Hamed's is on. The app asks it to tell
// Slack about a task (POST /task, with the person's Firebase ID token), to open the money's lock (POST /lock/…) and to note
// what broke (POST /crash); every minute it keeps the calendar blocks fresh,
// closes the day when its time has come, brings in the watch's figures, and at nine it tells of late tasks.
// Secrets are set in Cloudflare, never in this repository (see worker/README.md).
import { firestore } from './firestore.js';
import { claudeRequest } from './claude.js';
import { closeDays } from './dayClose.js';
import { recordCrash } from './crash.js';
import { goldPrices } from './gold.js';
import { foodRequest, hasFoodKey } from './food.js';
import { serviceToken, verifyIdToken } from './google.js';
import { healthApi, healthToken, syncHealth } from './health.js';
import { egyptHijriDay } from './hijri.js';
import { isAllowed, syncCalendar, taskEvent, tellOverdue } from './jobs.js';
import { moneyLockRequest } from './moneyLock.js';
import { slack } from './slack.js';
import rules from '@/constants/dayRules.json';
import { placeOf, PRAYER_PLACE_KEY } from '@/domain/prayerPlace';

const SCOPES = ['https://www.googleapis.com/auth/datastore', 'https://www.googleapis.com/auth/calendar.readonly'];
const ORIGINS = /^(https:\/\/haus\.rakeeeen\.com|http:\/\/localhost(:\d+)?)$/;

/** How long another service may take before the job gives up and tries at its next turn. */
const TIMEOUT_MS = 10_000;

async function dependencies(env) {
  const key = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const token = await serviceToken(key, SCOPES);
  const events = async ({ timeMin, timeMax }) => {
    const query = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
    const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(env.CALENDAR_ID)}/events?${query}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Calendar ${response.status}`);
    return (await response.json()).items ?? [];
  };
  const store = firestore(env.FIREBASE_PROJECT, token);
  /** The app's prayer times, for `date` ("YYYY-MM-DD"), where Hamed said he is. */
  const prayer = async (date) => {
    const { latitude, longitude } = placeOf((await store.get(`dashboard/${PRAYER_PLACE_KEY}`))?.value);
    const { method } = rules.prayer;
    const day = date.split('-').reverse().join('-');
    const response = await fetch(`https://api.aladhan.com/v1/timings/${day}?latitude=${latitude}&longitude=${longitude}&method=${method}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = await response.json();
    if (body.code !== 200) throw new Error(`Prayer times ${response.status}`);
    return body.data.timings;
  };
  return {
    store,
    prayer,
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

/** The money's lock (moneyLock.js): Hamed's alone, asked with his own token. */
async function lock(env, who, path, input, origin) {
  if (who.uid !== env.OWNER_UID) return reply(403, null, origin);
  const deps = await dependencies(env);
  const answer = await moneyLockRequest({ store: deps.store, secret: env.FIREBASE_SERVICE_ACCOUNT, origins: ORIGINS }, who, path.slice('/lock/'.length), input ?? {});
  return reply(answer.status, answer.body, origin);
}

/** Claude's writes, from the MCP server: his food and fasting at /food, the rest at /write. */
async function claude(request, env, path) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!(await hasFoodKey(request.headers.get('Authorization'), env.FOOD_KEY))) return new Response(null, { status: 401 });
  const input = await request.json().catch(() => null /* not JSON: refused below */);
  const deps = await dependencies(env);
  const answer = path === '/food' ? await foodRequest(deps.store, input) : await claudeRequest(deps, input);
  return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'Content-Type': 'application/json' } });
}

export default {
  async fetch(request, env) {
    // The MCP server's writes come from a server, not a page: they are let in by their key alone.
    const { pathname } = new URL(request.url);
    if (pathname === '/food' || pathname === '/write') return claude(request, env, pathname);
    const origin = request.headers.get('Origin') ?? '';
    if (!ORIGINS.test(origin)) return new Response(null, { status: 403 });
    if (request.method === 'OPTIONS') return reply(204, null, origin);
    // A public date, the same for everyone: no token asked.
    if (request.method === 'GET' && pathname === '/hijri') return reply(200, { day: await egyptHijriDay() }, origin);
    if (request.method !== 'POST' || (!['/task', '/crash', '/gold'].includes(pathname) && !pathname.startsWith('/lock/'))) return reply(404, null, origin);
    const who = await verifyIdToken((request.headers.get('Authorization') ?? '').replace(/^Bearer /, ''), env.FIREBASE_PROJECT);
    if (!who) return reply(401, null, origin);
    if (pathname === '/gold') {
      if (who.uid !== env.OWNER_UID) return reply(403, null, origin);
      const answer = await goldPrices(env.GOLD_API_KEY);
      return reply(answer.status, answer.body, origin);
    }
    const event = await request.json().catch(() => null /* not JSON: refused below */);
    if (pathname.startsWith('/lock/')) return lock(env, who, pathname, event, origin);
    if (pathname === '/crash') {
      const deps = await dependencies(env);
      if (!(await isAllowed(deps, who))) return reply(403, null, origin);
      const answer = await recordCrash(deps, event);
      return reply(answer.status, answer.body, origin);
    }
    if (!event || typeof event.taskId !== 'string' || !/^[\w-]{1,64}$/.test(event.taskId)) return reply(400, null, origin);
    const deps = await dependencies(env);
    if (!(await isAllowed(deps, who))) return reply(403, null, origin);
    return reply(200, await taskEvent(deps, who, event), origin);
  },

  async scheduled(_event, env) {
    const deps = await dependencies(env);
    // The watch joins once Hamed has signed in to Google Health (health-signin.mjs).
    const watch = env.GOOGLE_HEALTH_REFRESH_TOKEN ? [healthToken(env).then((token) => syncHealth({ store: deps.store, api: healthApi(token) }))] : [];
    const results = await Promise.allSettled([syncCalendar(deps), tellOverdue(deps), closeDays(deps), ...watch]);
    const failed = results.filter((r) => r.status === 'rejected').map((r) => String(r.reason?.message ?? r.reason));
    failed.forEach((message) => console.error(message));
    // One a run: each costs a few of the free plan's requests, and the next minute brings the rest.
    if (failed.length) await recordCrash(deps, { message: failed[0], device: 'Worker' }).catch((error) => console.error(error.message));
  },
};
