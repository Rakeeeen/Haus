// What the Worker does: tell of a task's change (asked by the app), and on the minute, keep the calendar blocks fresh and
// at nine in the morning tell of tasks that are late. `deps` carries the store, Slack and settings, so it can be tried
// against pretend ones.
import { sameBlocks, syncWindow, toBlocks } from './calendarBlocks.js';
import { assignedText, newlyGiven, overdueText, updateText } from './messages.js';
import { assigneesOf, cairoDay, cairoHour, overdueBy, overdueKey } from './taskRules.js';

const OWNER_KEY = 'owner';
const HEARTBEAT_MS = 60 * 60_000;

/** A person's name and e-mail, by their key in a task (Hamed's key, or a guest's uid). */
async function person(deps, key) {
  if (key === OWNER_KEY) return { name: deps.ownerName, email: deps.ownerEmail };
  const profile = await deps.store.get(`guest_profiles/${key}`);
  return profile?.email ? { name: profile.name?.split(' ')[0] ?? profile.email, email: profile.email } : null;
}

/** Whether this signed-in person may ask at all: Hamed, or a member who is switched on. */
export async function isAllowed(deps, who) {
  if (who.uid === deps.ownerUid) return true;
  const member = await deps.store.get(`members/${who.email}`);
  return member?.active === true;
}

/** A task was made or changed by `who`; `before` is what it was (null for a new one). */
export async function taskEvent(deps, who, { taskId, before = null }) {
  const task = await deps.store.get(`work_tasks/${taskId}`);
  if (!task) return { sent: 0 };
  const actorKey = who.uid === deps.ownerUid ? OWNER_KEY : who.uid;
  // Only someone on the task, or who made it, or Hamed, can have it announced.
  if (actorKey !== OWNER_KEY && task.createdByUid !== who.uid && !(task.viewerUids ?? []).includes(who.uid)) return { sent: 0 };
  const actor = (await person(deps, actorKey))?.name ?? 'حد من الفريق';
  let sent = 0;
  const given = newlyGiven(task, before, actorKey);
  if (given.length) {
    const projects = (await Promise.all((task.projectIds ?? []).map((id) => deps.store.get(`work_projects/${id}`)))).map((p) => p?.name).filter(Boolean);
    for (const key of given) {
      const to = await person(deps, key);
      if (!to) console.warn(`No Slack message: no e-mail on file for ${key}`);
      if (to && await deps.slack.dm(to.email, (mention) => assignedText(task, mention, projects, deps.appUrl), { fromOwner: actorKey === OWNER_KEY })) sent += 1;
    }
  }
  // The channel is the team's: a task that is Hamed's alone is never named there.
  const teams = (task.viewerUids ?? []).length > 0 || assigneesOf(task).some((key) => key !== OWNER_KEY);
  const line = teams ? updateText(task, before, actor) : null;
  if (line && deps.updatesChannel) { await deps.slack.post(deps.updatesChannel, line); sent += 1; }
  return { sent };
}

/** The calendar's next two weeks into `dashboard/calendar_blocks`, written only when they change (or hourly). */
export async function syncCalendar(deps, now = new Date()) {
  const blocks = toBlocks(await deps.calendar(syncWindow(now)));
  const saved = await deps.store.get('dashboard/calendar_blocks');
  if (saved?.value && sameBlocks(saved.value.blocks, blocks) && now.getTime() - Date.parse(saved.value.fetchedAt) < HEARTBEAT_MS) return false;
  await deps.store.set('dashboard/calendar_blocks', { value: { blocks, fetchedAt: now.toISOString() }, updatedAt: now.toISOString() });
  return true;
}

/** Once a day at nine (Cairo): each person hears of each task of theirs that has just become late, once. */
export async function tellOverdue(deps, now = new Date()) {
  if (cairoHour(now) !== 9) return 0;
  const today = cairoDay(now);
  const state = await deps.store.get('slack_state/overdue');
  if (state?.day === today) return 0;
  const since = state?.since ?? today;
  const told = new Set(state?.told ?? []);
  let sent = 0;
  for (const task of await deps.store.list('work_tasks')) {
    const late = overdueBy(task, today, since);
    if (late === null) continue;
    for (const key of assigneesOf(task)) {
      const id = overdueKey(task, key);
      if (told.has(id)) continue;
      const to = await person(deps, key);
      if (!to || !(await deps.slack.dm(to.email, (mention) => overdueText(task, mention, late, deps.appUrl), { now, fromOwner: true }))) continue;
      told.add(id);
      sent += 1;
    }
  }
  await deps.store.set('slack_state/overdue', { day: today, since, told: [...told].slice(-500) });
  return sent;
}
