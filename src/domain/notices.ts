/**
 * Haus's notifications, as rules: what is worth telling someone, and what it says. Each has a key that names the thing that
 * happened, so it is told once. Nothing here reads or sends anything; `app/Notifier` does.
 */
import { byLang } from '@/lib/i18n';
import { readBankSms, smsKey } from '@/domain/finance/bankSms';
import { nextRenewal } from '@/domain/finance/subscriptions';
import type { FinanceBanks, PendingSms, Subscription } from '@/domain/finance/types';
import type { FocusNotification } from '@/domain/focus/session';
import { OWNER_KEY } from '@/domain/work/sharing';
import type { Task } from '@/domain/work/types';
import type { WaterPhase } from '@/domain/waterDay';

export type NoticeKind = 'focus' | 'water' | 'tasks' | 'money' | 'subscriptions';
/** What a guest can be told; Hamed also hears about his money and his subscriptions. */
export const GUEST_KINDS: readonly NoticeKind[] = ['focus', 'water', 'tasks'];
export const OWNER_KINDS: readonly NoticeKind[] = [...GUEST_KINDS, 'money', 'subscriptions'];

export interface Notice {
  key: string;
  kind: NoticeKind;
  title: string;
  body: string;
  /** Where pressing it goes. */
  to: string;
}

// ── Tasks ────────────────────────────────────────────────────────────────────────

/** What about a task, changed, is worth saying. */
const taskMark = (t: Task) => [t.status, t.title, t.date, t.endDate, t.priority, [...t.assigneeUids].sort().join()].join('|');
export const taskMarks = (tasks: readonly Task[]): Record<string, string> => Object.fromEntries(tasks.map((t) => [t.id, taskMark(t)]));

/** Whose doing a task's state is: `me` is Hamed's key or a guest's uid. Hamed's own changes leave no name on a task. */
const byAnother = (who: string | null | undefined, me: string) => (who ?? OWNER_KEY) !== me;

/**
 * New tasks given to `me`, and tasks someone else changed, against what was there before. Hamed hears of every change a guest
 * makes; a guest only of the tasks that are theirs. With nothing before (a first run), nothing is said.
 */
export function taskNotices(before: Record<string, string> | null, tasks: readonly Task[], me: string): Notice[] {
  if (!before) return [];
  return tasks.flatMap((task): Notice[] => {
    const mine = task.assigneeUids.includes(me);
    const was = before[task.id];
    const mark = taskMark(task);
    const to = 'work/tasks';
    if (was === undefined) {
      return mine && byAnother(task.createdByUid, me)
        ? [{ key: `task-new:${task.id}`, kind: 'tasks', title: byLang('You have a new task', 'عندك تاسك جديدة'), body: task.title, to }] : [];
    }
    if (was === mark || !byAnother(task.updatedByUid, me) || !(mine || me === OWNER_KEY)) return [];
    return [{ key: `task-change:${task.id}:${mark}`, kind: 'tasks', title: byLang('One of your tasks changed', 'في تعديل على تاسك ليك'), body: task.title, to }];
  });
}

/** The tasks whose state `me` changed since the last look: what a notice about them asked for has been seen to. */
export function tasksActedOn(before: Record<string, string> | null, tasks: readonly Task[], me: string): Set<string> {
  if (!before) return new Set();
  return new Set(tasks.filter((t) => before[t.id] !== undefined && before[t.id] !== taskMark(t) && !byAnother(t.updatedByUid, me)).map((t) => t.id));
}

/** Which task a task notice is about. */
export const noticeTask = (notice: Notice): string | null => (notice.kind === 'tasks' ? notice.key.split(':')[1] ?? null : null);

// ── Dealt with ───────────────────────────────────────────────────────────────────

/** Whether being at `path` is being where the notice points. */
export const visited = (notice: Notice, path: string): boolean => path === `/${notice.to}` || path.startsWith(`/${notice.to}/`);

/** A bank message that is no longer waiting was confirmed or dismissed. */
export const bankDealtWith = (notice: Notice, waiting: readonly PendingSms[]): boolean =>
  notice.kind === 'money' && !waiting.some((item) => notice.key === `money:${item.id}`);

// ── Water ────────────────────────────────────────────────────────────────────────

const HOUR = 3_600_000;
/** The first two hours after Fajr are left alone, as waking hours. */
const WAKING_MS = 2 * HOUR;

/** What a water reminder is judged on. */
interface WaterNow {
  now: Date; phase: Pick<WaterPhase, 'open' | 'late'>; fajr: number; maghrib: number; glasses: number; goal: number;
}

/** Water is asked for between two hours after Fajr and Maghrib, or through the open night of a fast, until the goal. */
const askable = ({ now, phase, fajr, maghrib, glasses, goal }: WaterNow): boolean =>
  phase.open && (phase.late || (now.getTime() >= fajr + WAKING_MS && now.getTime() < maghrib)) && glasses < goal;

/** The hourly water reminder, until the day's glasses are drunk. Never while water is shut. */
export function waterNotice({ lastAt, ...water }: WaterNow & { lastAt: number }): Notice | null {
  const { now, glasses, goal } = water;
  if (!askable(water) || now.getTime() - lastAt < HOUR) return null;
  return { key: `water:${now.toDateString()}:${now.getHours()}`, kind: 'water', title: byLang('Time for a glass of water', 'وقت كوباية مية'), body: glasses ? byLang(`${glasses} of ${goal} glasses today`, `شربت ${glasses} من ${goal} كوبايات النهاردة`) : byLang('No water yet today', 'لسه مفيش ولا كوباية النهاردة'), to: 'water' };
}

/** How long a reminder is given before it is followed up. */
const NAG_MS = 10 * 60_000;
const NAGS: (() => [string, string])[] = [
  () => [byLang('Really?', 'إيه يا جدع؟'), byLang('Ten minutes, and the glass hasn’t moved.', 'فاتت 10 دقايق والكوباية لسه مكانها.')],
  () => [byLang('Still waiting', 'لسه مستني إيه؟'), byLang('That water won’t drink itself.', 'المية مش هتشرب نفسها يا باشا.')],
  () => [byLang('Talking to myself?', 'هو أنا بكلم نفسي؟'), byLang('One glass. I believe in you.', 'كوباية واحدة بس، وأنا واثق فيك.')],
  () => [byLang('Are you a cactus?', 'انت صبّارة ولا إيه؟'), byLang('Even a cactus drinks now and then.', 'حتى الصبار بيشرب كل فين وفين.')],
];

/**
 * The teasing follow-up: a reminder asked at `askedAt`, with `had` glasses drunk by then, and not one more ten minutes
 * later. Its key names the reminder, so each is followed up once.
 */
export function waterNag({ askedAt, had, ...water }: WaterNow & { askedAt: number; had: number | null }): Notice | null {
  const since = water.now.getTime() - askedAt;
  if (!askable(water) || had === null || water.glasses > had || since < NAG_MS || since >= HOUR) return null;
  const [title, body] = NAGS[Math.floor(askedAt / HOUR) % NAGS.length]();
  return { key: `water-nag:${askedAt}`, kind: 'water', title, body, to: 'water' };
}

// ── Focus ────────────────────────────────────────────────────────────────────────

const FRESH_MS = 2 * 60_000;
const FOCUS_TITLES: Record<FocusNotification['type'], () => [string, string]> = {
  focus_timer_up: () => [byLang('Focus time is up', 'وقت التركيز خلص'), byLang('Time for a break', 'جه وقت الراحة')],
  focus_complete: () => [byLang('Your session is saved', 'جلسة التركيز اتحفظت'), byLang('Good work', 'شغل ممتاز')],
  break_complete: () => [byLang('Your break is over', 'الراحة خلصت'), byLang('Ready for another session', 'ممكن نبدأ جلسة جديدة')],
};

/** What the focus timer just did, while it is still news. */
export function focusNotice(event: FocusNotification | null, now: Date = new Date()): Notice | null {
  if (!event?.id || now.getTime() - Date.parse(event.at) > FRESH_MS) return null;
  const [title, body] = FOCUS_TITLES[event.type]();
  return { key: `focus:${event.id}`, kind: 'focus', title, body, to: 'pomodoro' };
}

// ── Money ────────────────────────────────────────────────────────────────────────

/**
 * What is waiting now, to tell what is new against next time. Only what is waiting: a message cleared and then sent again
 * is news again, while the same one sent twice over is one thing (`useSmsInbox` shows it once).
 */
export const smsMarks = (items: readonly PendingSms[]): string[] => items.map((item) => smsKey(item.text));

/** A bank message the phone's Shortcut just sent: money out or in, to be confirmed on the Finance page. */
export function moneyNotices(seen: ReadonlySet<string> | null, items: readonly PendingSms[], bankName: (bank: keyof FinanceBanks) => string): Notice[] {
  if (!seen) return [];
  return items.filter((item) => !seen.has(smsKey(item.text))).map((item) => {
    const sms = readBankSms(item.text);
    const title = !sms ? byLang('A message from your bank', 'رسالة من البنك') : sms.type === 'withdraw' ? byLang('Money left your account', 'فلوس خرجت من حسابك') : byLang('Money reached your account', 'فلوس دخلت حسابك');
    const body = sms ? byLang(`EGP ${sms.amount.toLocaleString('en-US')}, ${bankName(sms.bank)}`, `${sms.amount.toLocaleString('en-US')} جنيه في ${bankName(sms.bank)}`) : byLang('Press to check it', 'دوس عشان تراجعها');
    // Told once per delivery (its own id), not once per wording: the bank's words can repeat.
    return { key: `money:${item.id}`, kind: 'money', title, body, to: 'finance' };
  });
}

// ── Subscriptions ────────────────────────────────────────────────────────────────

/** A subscription that renews today, from its own reminder time on. */
export function subscriptionNotices(subs: readonly Subscription[], now: Date = new Date()): Notice[] {
  // Counted from the start of today, so a renewal whose time has already passed today is still today's.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return subs.flatMap((sub): Notice[] => {
    const due = nextRenewal(sub, today);
    const [hours, minutes] = (sub.reminderTime || '09:00').split(':').map(Number);
    if (due.toDateString() !== now.toDateString() || now.getHours() * 60 + now.getMinutes() < hours * 60 + minutes) return [];
    return [{ key: `subscription:${sub.id}:${due.toDateString()}`, kind: 'subscriptions', title: byLang(`${sub.name} renews today`, `${sub.name} بيتجدد النهاردة`), body: byLang(`EGP ${sub.cost.toLocaleString('en-US')} will be charged`, `هيتخصم ${sub.cost.toLocaleString('en-US')} جنيه`), to: 'finance' }];
  });
}
