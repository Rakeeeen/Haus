// What the rules of a task's days and people say, without any network: used by the Worker's Slack messages (and by the
// Mac bot's email until it is retired).

const OWNER_KEY = 'owner';

/** Everyone a task is for (older tasks have only `assigneeUid`; none at all means Hamed). */
export function assigneesOf(task) {
  if (Array.isArray(task.assigneeUids) && task.assigneeUids.length) return task.assigneeUids;
  return task.assigneeUid ? [task.assigneeUid] : [OWNER_KEY];
}

/** Whether a task is still worth telling someone about. */
const isOpenTask = (task) => task.status !== 'done' && task.status !== 'dropped';

/** A task's last day: its end, or its day when it has no end. Null for a task with no date. */
export const deadlineOf = (task) => {
  if (!task.date) return task.endDate || null;
  return task.endDate && task.endDate > task.date ? task.endDate : task.date; // an end before the start counts for nothing (as in the app)
};

/** Today's date in Cairo, "YYYY-MM-DD" (the day Haus's people live by). */
export function cairoDay(now) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** The hour in Cairo, 0–23. */
export const cairoHour = (now) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', hourCycle: 'h23' }).format(now));

/** `now` as a Date whose own fields read Cairo's wall clock, for rules written in local time (the app's day rules). */
export function cairoWall(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map((part) => [part.type, Number(part.value)]));
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Whole days from `from` to `to` (both "YYYY-MM-DD"). */
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/**
 * How many days late a task is, when it is to be told about: still open, its last day passed, and that day no earlier than `since`
 * (what was already late when this began is not announced). Null otherwise.
 */
export function overdueBy(task, today, since) {
  const deadline = deadlineOf(task);
  if (!deadline || !isOpenTask(task) || deadline >= today || deadline < since) return null;
  return daysBetween(deadline, today);
}

/** The id an overdue notice to one person is kept under: once per task, per last day, per person. */
export const overdueKey = (task, who) => `overdue:${task.id}:${deadlineOf(task)}:${who}`.replace(/\//g, '_');
