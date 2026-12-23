// What the Slack messages say, and who gets which. Egyptian, plain, no emoji. No network here.
import { assigneesOf, deadlineOf } from './taskRules.js';

const STATUS = { todo: 'لسه', doing: 'شغالين عليها', hold: 'متوقفة', done: 'خلصت', dropped: 'اتلغت' };
/** The changes worth a line in the updates channel; a title being typed is not one. */
const WATCHED = ['status', 'date', 'endDate', 'priority'];

/** The line a day's private messages hang under, written the way the team dates its own ("Wed 23 Dec", Cairo's day). */
export function dayLabel(now) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.weekday} ${parts.day} ${parts.month}`;
}

const link = (appUrl) => `<${appUrl.replace(/\/+$/, '')}/#/work/tasks|افتحها في هاوس>`;
const when = (task) => (deadlineOf(task) ? `الميعاد: ${deadlineOf(task)}` : '');

export const assignedText = (task, name, projects, appUrl) =>
  [`نزلت لك تاسك جديدة يا ${name}`, `*${task.title}*`, [projects.length ? `المشروع: ${projects.join('، ')}` : '', when(task)].filter(Boolean).join(' · '), link(appUrl)]
    .filter(Boolean).join('\n');

export const overdueText = (task, name, daysLate, appUrl) =>
  [`تاسك متأخرة يا ${name}`, `*${task.title}*`, `كان ميعادها ${deadlineOf(task)} (من ${daysLate} يوم)`, link(appUrl)].join('\n');

const same = (a, b) => (a ?? null) === (b ?? null);

/** What stands between the sentences of a channel line (Hamed's choice). */
const GAP = ' ... ';

/** One line for the updates channel, or null when nothing worth saying changed. `before` is null for a new task. */
export function updateText(task, before, actor) {
  if (!before) return `*${actor}* ضاف تاسك${GAP}*${task.title}*`;
  const changed = WATCHED.filter((field) => !same(before[field], task[field]));
  const moved = [...assigneesOf(before)].sort().join() !== [...assigneesOf(task)].sort().join();
  if (!changed.length && !moved) return null;
  const parts = [
    changed.includes('status') ? `الحالة بقت ${STATUS[task.status] ?? task.status}` : '',
    changed.includes('date') || changed.includes('endDate') ? when(task) || 'من غير ميعاد' : '',
    changed.includes('priority') ? 'الأولوية اتغيرت' : '',
    moved ? 'اتغير مين شغال عليها' : '',
  ].filter(Boolean);
  return `تحديث من *${actor}* على *${task.title}*${GAP}${parts.join(GAP)}`;
}

/** Who newly has this task, apart from whoever gave it (they know). */
export function newlyGiven(task, before, actorKey) {
  const had = new Set(before ? assigneesOf(before) : []);
  return assigneesOf(task).filter((uid) => !had.has(uid) && uid !== actorKey);
}
