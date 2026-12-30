// Questions about the work: the day, its blocks, tasks and projects.

import { buildReport } from './report.js';
import { reportInput } from './reportInput.js';
import { MAX_ROWS, cap, matches, number, object, safeId, text } from './schema.js';
import { blockOf, blocksOn, byBlock, coversDay, dayKey, isOpen, isOverdue, normalTask, resolveDay, shownBlock, shownTask } from './view.js';

const mineOnly = (task, everyone) => everyone || task.assigneeUids.includes('owner');

/** `dashboard` reads the stored values by name; `now` is the clock. */
// audit-disable-line fn-size — the tools declared one after another, over one reading of the work
export function workTools(source, dashboard, now) {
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
  ];
}
