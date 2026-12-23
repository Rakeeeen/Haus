// What a closed Haus still has to say, looked for on the minute: a focus session or break that just ran out, a bank
// message that arrived, and on the hour the water and the subscriptions due. Only for people with a subscribed device, and
// each thing once (`push_state/*` remembers what was told).
import { pushTo, subscriptions } from './push.js';
import { cairoDay, cairoHour } from './taskRules.js';

const WATER_GOAL = 12;
const HOUR = 3_600_000;
/** A session that ran out longer ago than this is old news. */
const FRESH_MS = 10 * 60_000;

const docOf = (deps, uid, key) => (uid === deps.ownerUid ? `dashboard/${key}` : `users/${uid}/data/${key}`);

/** Remembers `key` under `name`; false when it was already there. */
async function firstTime(deps, name, key) {
  const told = (await deps.store.get(`push_state/${name}`))?.told ?? [];
  if (told.includes(key)) return false;
  await deps.store.set(`push_state/${name}`, { told: [...told, key].slice(-200) });
  return true;
}

export async function focusEnded(deps, devices, now = new Date()) {
  for (const uid of new Set(devices.map((d) => d.uid))) {
    const timer = (await deps.store.get(docOf(deps, uid, 'pomodoro_checkpoint')))?.value;
    if (!timer?.running || timer.isOvertime || !timer.at) continue;
    const ends = timer.at + timer.timeLeft * 1000;
    if (ends > now.getTime() || now.getTime() - ends > FRESH_MS) continue;
    // To the nearest 10 s: each heartbeat says the same end again.
    const key = `focus:${uid}:${Math.round(ends / 10_000)}`;
    if (!(await firstTime(deps, 'focus', key))) continue;
    const rest = timer.mode === 'break';
    await pushTo(deps, uid, { kind: 'focus', key, to: 'pomodoro', title: rest ? 'الراحة خلصت' : 'وقت التركيز خلص', body: rest ? 'ممكن نبدأ جلسة جديدة' : 'جه وقت الراحة' }, devices);
  }
}

async function bankMessages(deps, devices) {
  if (!devices.some((d) => d.uid === deps.ownerUid)) return;
  const waiting = await deps.store.list('sms_inbox');
  const seen = (await deps.store.get('push_state/sms'))?.seen;
  const fresh = seen ? waiting.filter((m) => !seen.includes(m.id)) : [];
  if (!seen || fresh.length || seen.length !== waiting.length) await deps.store.set('push_state/sms', { seen: waiting.map((m) => m.id) });
  for (const message of fresh) {
    await pushTo(deps, deps.ownerUid, { kind: 'money', key: `money:${message.id}`, to: 'finance', title: 'رسالة من البنك', body: 'دوس عشان تراجعها' }, devices);
  }
}

/** From two hours after Fajr to Maghrib, once an hour, until the day's glasses are drunk. */
export async function water(deps, devices, now = new Date()) {
  const { fajr, maghrib } = await deps.prayers(now);
  if (now.getTime() < fajr + 2 * HOUR || now.getTime() >= maghrib) return;
  const today = cairoDay(now);
  for (const uid of new Set(devices.map((d) => d.uid))) {
    const saved = await deps.store.get(docOf(deps, uid, 'hydration_glasses'));
    // A count last written before today is yesterday's: the app zeroes it when it is next opened.
    const glasses = saved && cairoDay(new Date(saved.updatedAt)) === today ? saved.value ?? 0 : 0;
    const key = `water:${uid}:${today}:${cairoHour(now)}`;
    if (glasses >= WATER_GOAL || !(await firstTime(deps, 'water', key))) continue;
    const body = glasses ? `شربت ${glasses} من ${WATER_GOAL} كوبايات النهاردة` : 'لسه مفيش ولا كوباية النهاردة';
    await pushTo(deps, uid, { kind: 'water', key, to: 'water', title: 'وقت كوباية مية', body }, devices);
  }
}

/** Whether a subscription renews on the day "YYYY-MM-DD". */
export function renewsOn(sub, day) {
  const [year, month, date] = day.split('-').map(Number);
  if (sub.renewalDay !== date) return false;
  const [startYear, startMonth] = sub.startDate ? sub.startDate.split('-').map(Number) : [year, month];
  const months = year * 12 + month - (startYear * 12 + startMonth);
  return months >= 0 && months % (sub.intervalMonths ?? 1) === 0;
}

async function renewals(deps, devices, now = new Date()) {
  if (!devices.some((d) => d.uid === deps.ownerUid)) return;
  const today = cairoDay(now);
  const list = (await deps.store.get('dashboard/finance_subscriptions'))?.value ?? [];
  for (const sub of list) {
    if (!renewsOn(sub, today) || cairoHour(now) < Number((sub.reminderTime || '09:00').split(':')[0])) continue;
    const key = `subscription:${sub.id}:${today}`;
    if (!(await firstTime(deps, 'subscriptions', key))) continue;
    await pushTo(deps, deps.ownerUid, { kind: 'subscriptions', key, to: 'finance', title: `${sub.name} بيتجدد النهاردة`, body: `هيتخصم ${Number(sub.cost).toLocaleString('en-US')} جنيه` }, devices);
  }
}

/** The minute's round. Nobody with a subscribed device: one read and done. */
export async function remind(deps, now = new Date()) {
  const devices = await subscriptions(deps);
  if (!devices.length) return;
  const onTheHour = now.getUTCMinutes() === 0;
  const jobs = [focusEnded(deps, devices, now), bankMessages(deps, devices), ...(onTheHour ? [water(deps, devices, now), renewals(deps, devices, now)] : [])];
  const failed = (await Promise.allSettled(jobs)).filter((r) => r.status === 'rejected');
  failed.forEach((r) => console.error(r.reason?.message ?? r.reason));
}
