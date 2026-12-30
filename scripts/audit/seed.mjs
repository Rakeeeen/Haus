// Fills the LOCAL emulators (never the real project) with a believable Haus for the screen audit: a test owner to sign in
// as, and tasks, projects, sprints, notes, water, focus and money. Run by `scripts/audit/run.mjs`; on its own:
//   node scripts/audit/seed.mjs        (with `firebase emulators:start --only firestore,auth --project demo-haus` running)
//
// It talks to the emulators' REST endpoints with the emulator-only `Bearer owner` key, so it needs no credentials and
// cannot reach the real database: the project is `demo-haus`, which Firebase keeps local by name.

const PROJECT = 'demo-haus';
const FS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const AUTH = 'http://127.0.0.1:9099';
const HEADERS = { 'Content-Type': 'application/json', Authorization: 'Bearer owner' };

/**
 * The audit's owner: the uid firestore.rules knows as Hamed's, so every screen opens as his, signed in through a fake
 * Google account that exists only in the Auth emulator. Test values only.
 */
export const OWNER = { uid: 'bPw2qdHsBJOwSmrNKMRtlZghfiU2', googleSub: 'haus-audit-owner', email: 'owner@haus.test', name: 'Hamed Audit' };
/** The unsigned Google token the Auth emulator accepts for that account (see `hausEmulatorSignIn` in data/firebase.ts). */
export const OWNER_GOOGLE_TOKEN = JSON.stringify({ sub: OWNER.googleSub, email: OWNER.email, email_verified: true, name: OWNER.name });
/** The moment every screen is taken at (Cairo): fixed, so two runs can be compared pixel for pixel. */
export const NOW = '2026-12-15T11:00:00+02:00';
const TODAY = '2026-12-15';

const day = (offset) => { const d = new Date(`${TODAY}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); };
const stamp = (offset, hour = 10) => `${day(offset)}T${String(hour).padStart(2, '0')}:00:00.000Z`;

/** A JS value as a Firestore REST value. */
function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toValue(x)])) } };
}

async function put(path, data) {
  const fields = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, toValue(v)]));
  const res = await fetch(`${FS}/${path}`, { method: 'PATCH', headers: HEADERS, body: JSON.stringify({ fields }) });
  if (!res.ok) throw new Error(`seed ${path}: ${res.status} ${await res.text()}`);
}

const value = (key, v) => put(`dashboard/${key}`, { value: v, updatedAt: stamp(0, 8) });

// ── Work ──────────────────────────────────────────────────────────────────────────────────────────────
const base = { createdAt: stamp(-20), updatedAt: stamp(-1), memberUids: [], guestsSeeAll: false, adminUids: [], memberProfiles: {} };
const projects = [
  { id: 'p-hawlaha', name: 'حولها', status: 'active', priority: 'high', lead: 'حامد', date: day(-30), endDate: day(45) },
  { id: 'p-haus', name: 'Haus', status: 'active', priority: 'medium', lead: 'حامد', date: day(-90), endDate: null },
  { id: 'p-long', name: 'تطوير الهوية البصرية الكاملة لمتجر القهوة المختصة في التجمع الخامس', status: 'planning', priority: 'low', lead: null, date: day(7), endDate: day(60) },
  { id: 'p-done', name: 'Portfolio 2026', status: 'done', priority: null, lead: 'حامد', date: day(-120), endDate: day(-10) },
].map((p) => ({ ...base, ...p }));

const sprints = [
  { id: 's-1', projectId: 'p-hawlaha', no: 3, name: 'سبرنت الإطلاق', goal: 'نخلّص صفحة الهبوط ونجرّبها على ٥ مستخدمين', start: day(-4), end: day(10), status: 'active', learned: '', result: null, closedAt: null },
  { id: 's-0', projectId: 'p-hawlaha', no: 2, name: 'Research', goal: 'مقابلات مع العملاء', start: day(-20), end: day(-6), status: 'done', learned: 'الناس عايزة البحث بالحي مش بالمدينة', result: { done: 9, total: 11, minutes: 840 }, closedAt: stamp(-6) },
].map((s) => ({ ...s, viewerUids: [], createdAt: stamp(-20), updatedAt: stamp(-1) }));

const T = (no, title, status, extra = {}) => ({
  no, title, status, priority: null, date: null, endDate: null, projectId: null, projectIds: [], sprintId: null,
  assignee: null, assigneeUid: null, assigneeUids: [], createdByUid: OWNER.uid, viewerUids: [], tags: [], description: '',
  createdAt: stamp(-10 + no % 7), updatedAt: stamp(-1, 8 + no % 10), doneAt: status === 'done' ? stamp(-1) : null, ...extra,
});
const tasks = [
  T(1, 'راجع تصميم الصفحة الرئيسية', 'doing', { priority: 'high', date: TODAY, projectId: 'p-hawlaha', projectIds: ['p-hawlaha'], sprintId: 's-1' }),
  T(2, 'كلّم المطوّر بخصوص الـAPI بتاع الخرايط', 'todo', { priority: 'medium', date: TODAY, projectId: 'p-hawlaha', projectIds: ['p-hawlaha'], sprintId: 's-1' }),
  T(3, 'Fix the Safari scroll bug on the dock', 'todo', { priority: 'low', date: day(1), projectId: 'p-haus', projectIds: ['p-haus'] }),
  T(4, 'اكتب محتوى صفحة "مين إحنا" بشكل يحكي قصة المشروع من أول فكرة لحد النهاردة، ومعاها صور الفريق والمكتب', 'todo', { date: day(2), projectId: 'p-hawlaha', projectIds: ['p-hawlaha'], tags: ['محتوى', 'copy'] }),
  T(5, 'ادفع فاتورة النت', 'done', { date: TODAY }),
  T(6, 'جهّز عرض العميل ١٢ شريحة', 'hold', { priority: 'high', date: day(-2), projectId: 'p-long', projectIds: ['p-long'] }),
  T(7, 'Ship v2.4 to the Mac app', 'done', { projectId: 'p-haus', projectIds: ['p-haus'] }),
  T(8, 'رتّب الإيميلات', 'dropped', {}),
  T(9, 'اختبر نموذج التسجيل على الموبايل', 'todo', { date: day(3), projectId: 'p-hawlaha', projectIds: ['p-hawlaha'], sprintId: 's-1' }),
  T(10, 'Supercalifragilisticexpialidocious-long-unbroken-English-token-to-stress-layout', 'todo', { date: day(5) }),
];

const notes = [
  { id: 'n-1', title: 'مراحل مشروع حولها', projectId: 'p-hawlaha', markdown: '## المرحلة الأولى\n\nبحث ومقابلات مع **١٢ عميل** في القاهرة والجيزة.\n\n- صفحة الهبوط\n- نموذج التسجيل\n- لوحة التحكم\n\n> الناس عايزة تدوّر بالحي، مش بالمدينة.\n\n## المرحلة التانية\n\nنبني الـMVP على Next.js ونطلقه في يناير.' },
  { id: 'n-2', title: 'Weekly review — Dec', projectId: null, markdown: 'What went well: focus mornings.\n\nWhat to change: fewer meetings after Asr.' },
  { id: 'n-3', title: 'أفكار لتطوير هاوس بعد ما نخلّص المرحلة الجاية من الشغل على العربي', projectId: 'p-haus', markdown: 'صفحات زي نوشن، وأيقونات لكل صفحة.' },
].map((n) => ({ ...n, authorUid: OWNER.uid, authorName: 'حامد', viewerUids: [], editorUids: [], createdAt: stamp(-8), updatedAt: stamp(-1) }));

// ── Daily values ──────────────────────────────────────────────────────────────────────────────────────
/** `AUDIT_ZERO=1`: the day before anything is done — no glass, no focus — to see the cards at zero. */
const ZERO = process.env.AUDIT_ZERO === '1';
const values = {
  hydration_glasses: ZERO ? 0 : 5,
  system_last_reset_date: TODAY,
  // Without it the app closes last night's focus as it opens, and today's sessions are taken off the count with it.
  system_focus_night_closed: day(-1),
  pomodoro_sessions: ZERO ? 0 : 4,
  pomodoro_week: [
    { day: 'Sat', sessions: 4, minutes: 110 }, { day: 'Sun', sessions: 6, minutes: 175 }, { day: 'Mon', sessions: 2, minutes: 50 },
    { day: 'Tue', sessions: ZERO ? 0 : 4, minutes: ZERO ? 0 : 110 }, { day: 'Wed', sessions: 0, minutes: 0 }, { day: 'Thu', sessions: 0, minutes: 0 }, { day: 'Fri', sessions: 0, minutes: 0 },
  ],
  pomodoro_logs: [
    { time: '10:05 AM', duration: 25 }, { time: '9:35 AM', duration: 25, taskId: 'task-1' }, { time: '9:00 AM', duration: 35, taskId: 'task-2' }, { time: '8:10 AM', duration: 25, taskId: 'task-1' },
  ],
  focus_task_time: { 'task-1': { minutes: 60, sessions: 2 }, 'task-2': { minutes: 35, sessions: 1 } },
  health_settings: { budget: 1750, steps: 10000 },
  health_done: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [day(-1 - i), true])),
  health_foods: [
    { id: 'f-1', name: 'العيش البلدي', kcal100: 270, last: 70 },
    { id: 'f-2', name: 'البيض المقلي', kcal100: 195, last: 150 },
    { id: 'f-3', name: 'الرز الأبيض', kcal100: 100, last: 150 },
    { id: 'f-4', name: 'شوكولاتة Elit', kcal100: null, perServing: 21 },
  ],
  [`health_month_${TODAY.slice(0, 4)}_${TODAY.slice(5, 7)}`]: ZERO ? {} : {
    [TODAY]: { items: [
      { id: 'e-1', meal: 'breakfast', name: 'البيض المقلي', grams: 150, kcal: 293 },
      { id: 'e-2', meal: 'breakfast', name: 'العيش البلدي', grams: 70, kcal: 189 },
      { id: 'e-3', meal: 'lunch', name: 'الرز الأبيض', grams: 150, kcal: 150 },
      { id: 'e-4', meal: 'snacks', name: 'شوكولاتة Elit', grams: null, servings: 2, kcal: 42 },
    ] },
    ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [day(-1 - i), { items: [
      { id: `p-${i}-1`, meal: 'breakfast', name: 'البيض المقلي', grams: 150, kcal: 293 },
      { id: `p-${i}-2`, meal: 'lunch', name: 'الرز الأبيض', grams: 250, kcal: 900 + (i % 3) * 150 },
      { id: `p-${i}-3`, meal: 'dinner', name: 'العيش البلدي', grams: 35 + (i % 2) * 35, kcal: 500 + (i % 2) * 200 },
    ] }])),
  },
  health_watch: {
    workouts: [
      { start: stamp(0, 7), type: 'WALKING', name: 'Walking', minutes: 32, kcal: 140, metres: 2400 },
      { start: stamp(-2, 15), type: 'RUNNING', name: 'Running', minutes: 18, kcal: 180, metres: 2900 },
    ],
    readAt: stamp(0, 10), heart: { bpm: 74, at: stamp(0, 10), recent: [72, 73, 75, 90, 104, 96, 80, 74], trend: [72, 70, 92, 108, 86, 71, 69, 80, 96, 76] }, resting: 66, hrv: 70,
    nights: [-8, -7, -6, -5, -4, -3, -2, -1, 0].map((d, i) => ({
      start: `${day(d - 1)}T${['23:30', '23:50', '22:40', '21:10', '23:10', '22:00', '23:40', '22:20', '23:00'][i]}:00+02:00`,
      end: `${day(d)}T0${[7, 6, 5, 4, 8, 7, 6, 7, 6][i]}:30:00+02:00`, asleep: [430, 380, 390, 400, 500, 520, 370, 470, 410][i],
      stages: [['LIGHT', 90], ['DEEP', 80], ['LIGHT', 60], ['REM', 50], ['AWAKE', 15], ['LIGHT', 70], ['DEEP', 40], ['REM', 45]].map(([type, minutes]) => ({ type, minutes })),
    })),
    days: Object.fromEntries([-13, -12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0].map((d, i) => [day(d), { steps: [3100, 5200, 9100, 2400, 6100, 8300, 4200, 2900, 7600, 10400, 3300, 5100, 6800, 2100][i], burn: 2300 + i * 40, resting: d === 0 ? 68 : 61 + (i % 3), hrv: d === 0 ? 52 : 68 + (i % 4), temp: d === 0 ? 0.4 : 0.1 }])),
  },
  // Made-up figures: the repository is public.
  health_weights: [['2024-01-15', 88], ['2024-09-06', 81], ['2025-09-06', 84], ['2026-02-08', 89], ['2026-05-15', 91.4], ['2026-08-24', 88], ['2026-11-24', 88], ['2026-12-10', 87.2]].map(([date, kg]) => ({ date, kg })),
  health_inbody: [{ date: '2026-05-15', kg: 91.4, fatPercent: 24.6, muscleKg: 37.2, visceral: 9 }],
  health_profile: { goalKg: 78, heightCm: 178 },
  health_waist: [{ date: '2026-10-15', cm: 101 }, { date: '2026-12-10', cm: 97 }],
  // As the calendar Worker leaves it: his sleep block, and an exam tomorrow.
  calendar_blocks: { fetchedAt: '2026-12-15T09:00:00.000Z', blocks: [
    { id: 'c-sleep', title: 'Sleep', start: '2026-12-15T21:00:00+02:00', end: '2026-12-16T04:00:00+02:00' },
    { id: 'c-exam', title: 'امتحان', start: '2026-12-16T11:00:00+02:00', end: '2026-12-16T13:00:00+02:00' },
  ] },
  finance_banks: { cib: 48250.5, ahly_main: 12800, ahly_meeza: 1350, bm: 230000 },
  finance_buckets: { tawarr2: 30000, mustaqbal: 185000, basmala: 72400.5, sadaqa: 5000 },
  finance_gold: [{ id: 'g-1', quantity: 10, carat: 21, purchasePrice: 3650, notes: 'سبيكة' }],
  finance_subscriptions: [
    { id: 'sub-1', name: 'Claude Max', cost: 5100, renewalDay: 18, reminderTime: '10:00', bank: 'CIB', intervalMonths: 1 },
    { id: 'sub-2', name: 'فودافون — النت المنزلي', cost: 650, renewalDay: TODAY.slice(8) * 1, reminderTime: '09:00', bank: 'Ahly Main', intervalMonths: 1 },
    { id: 'sub-3', name: 'Apple Developer Program', cost: 4950, renewalDay: 3, reminderTime: '09:00', bank: 'CIB', intervalMonths: 12, startDate: '2026-03-03' },
  ],
  finance_debts: [
    { id: 'd-1', personName: 'علي', amount: 1500, type: 'owed_to_me', notes: 'فلوس العشا' },
    { id: 'd-2', personName: 'Mostafa Abdelrahman El-Sayed', amount: 320, type: 'owed_by_me' },
  ],
  finance_logs: [
    { id: 'l-1', type: 'deposit', amount: 7000, bank: 'cib', mode: 'split', category: 'Salary', timestamp: stamp(-14) },
    { id: 'l-2', type: 'withdraw', amount: 650, bank: 'ahly_main', bucket: 'tawarr2', mode: 'manual', timestamp: stamp(-2) },
    { id: 'l-3', type: 'withdraw', amount: 1205, bank: 'cib', bucket: 'basmala', mode: 'manual', fee: 5, timestamp: stamp(-1, 19) },
  ],
};

async function reset() {
  for (const url of [`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, `${AUTH}/emulator/v1/projects/${PROJECT}/accounts`]) {
    const res = await fetch(url, { method: 'DELETE' });
    if (!res.ok) throw new Error(`reset ${url}: ${res.status}`);
  }
}

// Hamed's pages (domain/work/pages.ts): kept with the notes, a top page with three inside it, and one inside those.
// Pages under حولها are about the project; most have an icon, as Notion pages do.
const ICONS = { 'pg-1': '🧭', 'pg-2': '📝', 'pg-3': '✅', 'pg-5': '❓', 'pg-6': '📚' };
const page = (id, title, parentId, day, markdown = '') => ({ id,
  kind: 'page', title, icon: ICONS[id] ?? '', markdown, parentId, projectId: id === 'pg-6' ? null : 'p-hawlaha', viewerUids: [], editorUids: [],
  createdAt: `2026-12-0${day}T09:00:00.000Z`, updatedAt: `2026-12-1${day}T09:00:00.000Z`,
});
const pages = [
  page('pg-1', 'حولها', null, 1, '[ملخص الملخص](haus-page:pg-2)\n\n---\n\n[القرارات](haus-page:pg-3)\n\n---\n\n[حاجات مش مفهومة](haus-page:pg-4)'),
  page('pg-2', 'ملخص الملخص', 'pg-1', 2, '> محفظة إلكترونية بيستخدمها تاجر وفرد عشان يحوّلوا ويستقبلوا فلوس.\n\n### السياق\n\n- تاجر عنده آلاف العمليات في اليوم\n- فرد بيحوّل من وقت للتاني\n- Real-time transactions\n\nThe merchant keeps the app open all day.\n\n### المخرجات\n\n- [ ] المشكلة في جملة واحدة\n- [x] الـuser flow\n- [ ] الـprototype'),
  page('pg-3', 'القرارات', 'pg-1', 3),
  page('pg-4', 'حاجات مش مفهومة', 'pg-1', 4, 'إيه اللي يحصل لو التحويل اتأخر؟\n\n[أسئلة للعميل](haus-page:pg-5)'),
  page('pg-5', 'أسئلة للعميل', 'pg-4', 5),
  page('pg-6', 'قراءات', null, 6),
];

export async function seed() {
  await reset();
  const res = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:batchCreate`, {
    method: 'POST', headers: HEADERS,
    body: JSON.stringify({ users: [{
      localId: OWNER.uid, email: OWNER.email, emailVerified: true, displayName: OWNER.name,
      providerUserInfo: [{ providerId: 'google.com', rawId: OWNER.googleSub, email: OWNER.email, displayName: OWNER.name }],
    }] }),
  });
  if (!res.ok) throw new Error(`owner: ${res.status} ${await res.text()}`);
  for (const p of projects) await put(`work_projects/${p.id}`, p);
  await put('work_projects_private/p-long', { client: 'Specialty Coffee Co.' });
  for (const s of sprints) await put(`work_sprints/${s.id}`, s);
  for (const t of tasks) await put(`work_tasks/task-${t.no}`, t);
  for (const n of notes) await put(`work_notes/${n.id}`, n);
  for (const pg of pages) await put(`work_notes/${pg.id}`, pg);
  for (const [key, v] of Object.entries(values)) await value(key, v);
  return { projects: projects.length, tasks: tasks.length, notes: notes.length, values: Object.keys(values).length };
}

if (import.meta.url === `file://${process.argv[1]}`) console.log('seeded', await seed());
