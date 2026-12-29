// The questions Claude can ask about Haus. Every one only reads.

import { buildReport } from './report.js';
import { blockOf, blocksOn, byBlock, coversDay, dayKey, isOpen, isOverdue, normalTask, resolveDay, shownBlock, shownTask } from './view.js';

/**
 * What the raw-records tool may open. The collections of sign-in (fingerprints, device and guest codes, approvals) and
 * the bot's own mail records are deliberately not here.
 */
const COLLECTIONS = ['dashboard', 'work_projects', 'work_projects_private', 'work_tasks', 'work_notes', 'note_edit_requests', 'activity_log', 'members', 'guest_profiles', 'system'];

/** Stored values that are keys: no tool ever shows them (`sms_key` lets its holder add a bank message). */
const SECRET_IDS = ['sms_key'];

const MAX_ROWS = 200;

/** The money log, newest first: the old document and the month ones (src/domain/finance/logBook.ts). */
const moneyLog = (values) => Object.entries(values)
  .filter(([id]) => id === 'finance_logs' || id.startsWith('finance_logs_'))
  .flatMap(([, lines]) => (Array.isArray(lines) ? lines : []))
  .sort((a, b) => String(b.timestamp ?? '').localeCompare(String(a.timestamp ?? '')));

/** Amounts to the piastre (they are changed by amounts, which leaves fractions behind). */
const toCents = (balances) => Object.fromEntries(Object.entries(balances ?? {}).map(([key, n]) => [key, Math.round(n * 100) / 100]));
const object = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const text = (description) => ({ type: 'string', description });
const number = (description) => ({ type: 'integer', description });
const safeId = (value) => {
  if (typeof value !== 'string' || !/^[\w.@+-]+$/.test(value) || value.startsWith('.')) throw new Error('That is not an id');
  return value;
};
const matches = (value, wanted) => String(value ?? '').toLowerCase().includes(String(wanted).trim().toLowerCase());
const cap = (wanted, usual) => Math.min(Math.max(Number(wanted) || usual, 1), MAX_ROWS);

/** `source` reads the records (see source.js); `now` is the clock. */
export function createTools(unfiltered, now = () => new Date()) {
  const source = { ...unfiltered, list: async (name) => (await unfiltered.list(name)).filter((d) => !SECRET_IDS.includes(d.id)) };
  const dashboard = async () => Object.fromEntries((await source.list('dashboard')).map((d) => [d.id, d.value]));

  /** Tasks, projects and the people they are for, with the blocks: what most answers need. */
  async function work() {
    const [tasks, projects, guests, values] = await Promise.all([source.list('work_tasks'), source.list('work_projects'), source.list('guest_profiles'), dashboard()]);
    return {
      tasks: tasks.map(normalTask),
      projects,
      guests: guests.map((g) => ({ uid: g.id, name: g.name || g.email })),
      calendar: values.calendar_blocks ?? { blocks: [], fetchedAt: null },
      links: values.block_links ?? { tasks: {} },
      values,
    };
  }

  const mineOnly = (task, everyone) => everyone || task.assigneeUids.includes('owner');

  async function schedule({ day: wanted, everyone = false } = {}) {
    const at = now();
    const day = resolveDay(wanted, at);
    const data = await work();
    const blocks = blocksOn(data.calendar.blocks ?? [], day);
    const ofDay = data.tasks.filter((t) => isOpen(t) && coversDay(t, day) && mineOnly(t, everyone));
    return {
      day,
      calendarReadAt: data.calendar.fetchedAt,
      blocks: blocks.map((b) => shownBlock(b, at)),
      tasksInOrder: byBlock(ofDay, day, blocks, data.links).map(({ task, block }) => shownTask(task, { ...data, block })),
    };
  }

  return [
    {
      name: 'haus_today',
      description: "Hamed's day in Haus: today's time blocks, today's open tasks in block order, what is overdue, and today's water and focus.",
      inputSchema: object(),
      run: async () => {
        const at = now();
        const today = await schedule({ day: 'today' });
        const data = await work();
        const report = buildReport(reportInput(data.values), at);
        const late = data.tasks.filter((t) => isOverdue(t, dayKey(at)) && mineOnly(t, false));
        return { ...today, time: at.toString(), overdueCount: late.length, overdue: late.slice(0, 30).map((t) => shownTask(t, data)), water: report.water, focus: report.focus };
      },
    },
    {
      name: 'haus_schedule',
      description: 'The time blocks of one day and its open tasks in the order of those blocks.',
      inputSchema: object({ day: text('"today", "tomorrow" or YYYY-MM-DD'), everyone: { type: 'boolean', description: "Include tasks that are only for guests (otherwise Hamed's own)" } }),
      run: schedule,
    },
    {
      name: 'haus_tasks',
      description: 'Tasks, filtered. By default every open task of everyone.',
      inputSchema: object({
        status: { type: 'string', enum: ['open', 'todo', 'doing', 'hold', 'done', 'dropped', 'all'] },
        day: text('"today", "tomorrow", "overdue", "undated" or YYYY-MM-DD'),
        project: text('Part of a project name'),
        search: text('Part of a title or description'),
        limit: number(`At most ${MAX_ROWS}, 50 by default`),
      }),
      run: async ({ status = 'open', day, project, search, limit } = {}) => {
        const at = now();
        const data = await work();
        const wanted = project ? new Set(data.projects.filter((p) => matches(p.name, project)).map((p) => p.id)) : null;
        const dayWanted = day && day !== 'overdue' && day !== 'undated' ? resolveDay(day, at) : null;
        const found = data.tasks.filter((t) => (status === 'all' || (status === 'open' ? isOpen(t) : t.status === status))
          && (!dayWanted || coversDay(t, dayWanted)) && (day !== 'overdue' || isOverdue(t, dayKey(at))) && (day !== 'undated' || t.date === null)
          && (!wanted || t.projectIds.some((id) => wanted.has(id))) && (!search || matches(t.title, search) || matches(t.description, search)));
        // Newest work first when looking back; soonest first otherwise.
        found.sort((a, b) => (status === 'done' ? String(b.doneAt ?? '').localeCompare(String(a.doneAt ?? '')) : String(a.date ?? '9').localeCompare(String(b.date ?? '9'))));
        const blocks = dayWanted ? blocksOn(data.calendar.blocks ?? [], dayWanted) : null;
        return {
          total: found.length,
          tasks: found.slice(0, cap(limit, 50)).map((t) => shownTask(t, { ...data, ...(blocks ? { block: blockOf(t, dayWanted, blocks, data.links) } : {}) })),
        };
      },
    },
    {
      name: 'haus_task',
      description: 'One task in full, with its description and comments. Give its number or its id.',
      inputSchema: object({ no: number('The task number'), id: text('The task id') }),
      run: async ({ no, id } = {}) => {
        const data = await work();
        const task = data.tasks.find((t) => (id ? t.id === id : no && t.no === Number(no)));
        if (!task) throw new Error('There is no such task');
        const comments = await source.list(`work_tasks/${safeId(task.id)}/comments`);
        return {
          ...shownTask(task, data), description: task.description ?? '', createdAt: task.createdAt, updatedAt: task.updatedAt, doneAt: task.doneAt ?? null,
          comments: comments.sort((a, b) => String(a.at).localeCompare(String(b.at))).map((c) => ({ author: c.author, at: c.at, text: c.text })),
        };
      },
    },
    {
      name: 'haus_projects',
      description: 'Every project: client, status, dates and how many tasks are open and done.',
      inputSchema: object(),
      run: async () => {
        const [data, privates] = await Promise.all([work(), source.list('work_projects_private')]);
        return data.projects.map((p) => {
          const mine = data.tasks.filter((t) => t.projectIds.includes(p.id));
          return {
            id: p.id, name: p.name, status: p.status, priority: p.priority ?? null, client: privates.find((x) => x.id === p.id)?.client ?? null, lead: p.lead ?? null,
            date: p.date ?? null, endDate: p.endDate ?? null,
            openTasks: mine.filter(isOpen).length, doneTasks: mine.filter((t) => t.status === 'done').length,
          };
        });
      },
    },
    {
      name: 'haus_notes',
      description: "The notes and Hamed's pages (titles only; open one with haus_note). A page (kind 'page') can sit inside another (parentId).",
      inputSchema: object({ search: text('Part of a title or of the text'), project: text('Part of a project name') }),
      run: async ({ search, project } = {}) => {
        const [notes, projects] = await Promise.all([source.list('work_notes'), source.list('work_projects')]);
        const nameOf = (id) => projects.find((p) => p.id === id)?.name ?? null;
        return notes
          .filter((n) => (!search || matches(n.title, search) || matches(n.markdown, search)) && (!project || matches(nameOf(n.projectId), project)))
          .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
          .slice(0, MAX_ROWS)
          .map((n) => ({ id: n.id, kind: n.kind === 'page' ? 'page' : 'note', title: n.title, project: nameOf(n.projectId), ...(n.kind === 'page' ? { parentId: n.parentId ?? null } : {}), updatedAt: n.updatedAt }));
      },
    },
    {
      name: 'haus_note',
      description: "One note's or page's text, as Markdown.",
      inputSchema: object({ id: text('From haus_notes') }, ['id']),
      run: async ({ id } = {}) => {
        const note = (await source.list('work_notes')).find((n) => n.id === id);
        if (!note) throw new Error('There is no such note');
        return { id: note.id, title: note.title, markdown: note.markdown, updatedAt: note.updatedAt };
      },
    },
    {
      name: 'haus_finance',
      description: "Money in Haus, in Egyptian pounds: the summary (banks, buckets, gold, Payit subscriptions, debts, the Future fund) and the latest entries of the log.",
      inputSchema: object({ logEntries: number('How many of the latest log entries, 30 by default') }),
      run: async ({ logEntries } = {}) => {
        const values = await dashboard();
        const log = moneyLog(values);
        return {
          summary: buildReport(reportInput(values), now()).finance,
          banks: toCents(values.finance_banks), buckets: toCents(values.finance_buckets), debts: values.finance_debts ?? [],
          subscriptions: values.finance_subscriptions ?? [], gold: values.finance_gold ?? [],
          latestLog: log.slice(0, cap(logEntries, 30)),
        };
      },
    },
    {
      name: 'haus_records',
      description: `Anything else Haus keeps, as stored. Without "key" it lists the ids in a collection. Collections: ${COLLECTIONS.join(', ')}. In "dashboard" each id is one value (water, focus, journal, finance, blocks…). "activity_log" is what guests did. A guest's own water and focus are in "guest_data" with their uid as "key".`,
      inputSchema: object({ collection: { type: 'string', enum: [...COLLECTIONS, 'guest_data'] }, key: text('A document id'), limit: number('For activity_log: how many of the latest, 50 by default') }, ['collection']),
      run: async ({ collection, key, limit } = {}) => {
        if (collection === 'guest_data') return source.list(`users/${safeId(key)}/data`);
        if (!COLLECTIONS.includes(collection)) throw new Error('That collection cannot be read');
        if (collection === 'activity_log') return source.latest(collection, 'at', cap(limit, 50));
        const documents = await source.list(collection);
        if (!key) return documents.map((d) => d.id);
        const found = documents.find((d) => d.id === key);
        if (!found) throw new Error('There is no such record');
        return found;
      },
    },
  ];
}

/** The dashboard values under the names the report builder reads (the same list as features/report/collect.js). */
function reportInput(values) {
  const get = (key, fallback) => values[key] ?? fallback;
  return {
    glasses: get('hydration_glasses', 0), waterGoal: get('water_goal', null), hydrationHistory: get('hydration_history', {}), dailyHistory: get('daily_history', {}),
    pomodoroWeek: get('pomodoro_week', null), pomodoroHistory: get('pomodoro_history', {}), pomodoroLogs: get('pomodoro_logs', []),
    banks: get('finance_banks', {}), buckets: get('finance_buckets', {}), gold: get('finance_gold', []), goldPrices: get('gold_prices', null),
    thndr: get('finance_thndr', []), thndrFlows: get('finance_thndr_flows', []), subscriptions: get('finance_subscriptions', []),
    debts: get('finance_debts', []), logs: moneyLog(values), salary: get('finance_salary', null), bucketList: get('finance_bucket_list', null),
  };
}
