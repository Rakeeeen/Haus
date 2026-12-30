// What Claude may write for Hamed, and nothing else: his saved foods, what he ate, whether he is fasting, and taking back
// the last thing it wrote. The MCP server asks for these (mcp/src/write.js); the Worker does them with its own access, so
// the online server's Firebase key can stay read-only.

const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks', 'suhoor'];
// The same place and method the app asks for (src/data/usePrayer.ts).
const PRAYERS = 'https://api.aladhan.com/v1/timings?latitude=31.0379&longitude=31.3815&method=5';
const FALLBACK_FAJR = '04:30';
/** Fasting answers kept, as the app keeps them. */
const DAYS_KEPT = 3;
/** A write that found the value changed under it is tried again from the new one; several asked at once take turns. */
const TRIES = 12;

const cairo = (now) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
};
const shift = (day, by) => new Date(Date.parse(`${day}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
/** A day as the app's fasting answers are keyed: `Date.toDateString()`. */
const stored = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 12).toDateString(); };
const plain = (name) => name.trim().toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ');

async function fajr(fetchImpl) {
  try {
    const answer = await (await fetchImpl(PRAYERS)).json();
    return answer.data.timings.Fajr.slice(0, 5);
  } catch {
    return FALLBACK_FAJR;
  }
}

/** The food day turns at Fajr: before it, it is still yesterday's. */
export async function foodDayNow(now, fetchImpl = fetch) {
  const { day, time } = cairo(now);
  return time < await fajr(fetchImpl) ? shift(day, -1) : day;
}

/** Changes one saved value from what it holds now; a change made in between sends it round again. */
async function update(store, key, fallback, change, now) {
  const path = `dashboard/${key}`;
  for (let attempt = 1; ; attempt += 1) {
    const { fields, updateTime } = await store.getAt(path);
    const value = change(fields?.value ?? fallback);
    if (await store.setIf(path, { value, updatedAt: now.toISOString() }, updateTime)) return value;
    if (attempt === TRIES) throw new Error('It kept changing while being written: try again');
    await new Promise((done) => setTimeout(done, Math.random() * 40 * attempt));
  }
}

const number = (value, most) => (typeof value === 'number' && value > 0 && value <= most ? value : null);
const named = (value) => (typeof value === 'string' && value.trim() && value.trim().length <= 80 ? value.trim() : null);
const bad = (error) => ({ status: 400, body: { error } });

/** One of his foods, added or put right: one of each name, the newest first. */
async function saveFood(store, input, now) {
  const name = named(input.name);
  const kcal100 = number(input.kcal100, 900);
  const perServing = number(input.perServing, 5000);
  if (!name || (!kcal100 && !perServing)) return bad('Give a name and either kcal100 or perServing');
  const food = { id: crypto.randomUUID(), name, kcal100, ...(perServing ? { perServing } : {}) };
  await update(store, 'health_foods', [], (foods) => [food, ...foods.filter((other) => plain(other.name) !== plain(name))], now);
  return { status: 200, body: { saved: food } };
}

/** The entry for what was eaten, its calories worked out from the food as given or as saved. */
function entryFor(input, saved, meal, now) {
  const name = named(input.name);
  const grams = number(input.grams, 5000);
  const servings = number(input.servings, 100);
  const kcal100 = number(input.kcal100, 900) ?? saved?.kcal100 ?? null;
  const perServing = number(input.perServing, 5000) ?? saved?.perServing ?? null;
  const worked = grams && kcal100 ? (kcal100 * grams) / 100 : perServing ? perServing * (servings ?? 1) : null;
  const kcal = number(input.kcal, 8000) ?? worked;
  if (!name || kcal === null) return null;
  return { id: crypto.randomUUID(), meal, name: saved?.name ?? name, grams, ...(grams ? {} : { servings: servings ?? 1 }), kcal: Math.round(kcal), at: now.toISOString(), by: 'claude' };
}

async function logFood(store, input, now, day) {
  if (!MEALS.includes(input.meal)) return bad(`meal is one of: ${MEALS.join(', ')}`);
  const foods = (await store.getAt('dashboard/health_foods')).fields?.value ?? [];
  const entry = entryFor(input, foods.find((food) => plain(food.name) === plain(String(input.name ?? ''))), input.meal, now);
  if (!entry) return bad('I do not know its calories: give kcal, or kcal100 with grams, or perServing');
  const month = await update(store, `health_month_${day.slice(0, 4)}_${day.slice(5, 7)}`, {}, (saved) => ({ ...saved, [day]: { ...saved[day], items: [...(saved[day]?.items ?? []), entry] } }), now);
  return { status: 200, body: { day, added: entry, dayTotal: month[day].items.reduce((sum, item) => sum + item.kcal, 0) } };
}

/** Takes back the last thing Claude wrote on the day; what he wrote himself is left alone. */
async function undo(store, now, day) {
  let removed = null;
  await update(store, `health_month_${day.slice(0, 4)}_${day.slice(5, 7)}`, {}, (saved) => {
    const items = saved[day]?.items ?? [];
    const last = items.map((item) => item.by).lastIndexOf('claude');
    removed = last < 0 ? null : items[last];
    return removed ? { ...saved, [day]: { ...saved[day], items: items.filter((_, i) => i !== last) } } : saved;
  }, now);
  return removed ? { status: 200, body: { day, removed } } : bad('Nothing written by Claude on that day');
}

async function setFast(store, input, now) {
  if (!['today', 'tomorrow'].includes(input.day) || typeof input.on !== 'boolean') return bad('day is today or tomorrow, on is true or false');
  const day = shift(cairo(now).day, input.day === 'today' ? 0 : 1);
  await update(store, 'water_fasting', {}, (fasting) => {
    const days = { ...fasting.days, [stored(day)]: input.on };
    const latest = Object.keys(days).sort((a, b) => Date.parse(b) - Date.parse(a)).slice(0, DAYS_KEPT);
    return { ...fasting, days: Object.fromEntries(latest.map((key) => [key, days[key]])) };
  }, now);
  return { status: 200, body: { day, fasting: input.on } };
}

export async function foodRequest(store, input, now = new Date(), fetchImpl = fetch) {
  if (input?.action === 'save') return saveFood(store, input, now);
  if (input?.action === 'fast') return setFast(store, input, now);
  if (input?.action !== 'log' && input?.action !== 'undo') return bad('Unknown action');
  const day = await foodDayNow(now, fetchImpl);
  return input.action === 'log' ? logFood(store, input, now, day) : undo(store, now, day);
}

/** Whether the request carries the key; a missing or short one lets nobody in. */
export async function hasFoodKey(header, key) {
  if (!key || key.length < 32) return false;
  const given = /^Bearer (.+)$/i.exec(header ?? '')?.[1] ?? '';
  const digest = async (value) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
  const [a, b] = await Promise.all([digest(given), digest(key)]);
  return a.reduce((differs, byte, i) => differs | (byte ^ b[i]), 0) === 0;
}
