import { describe, expect, it } from 'vitest';
import { bankDealtWith, focusNotice, moneyNotices, noticeTask, smsMarks, subscriptionNotices, taskMarks, tasksActedOn, taskNotices, visited, waterNag, waterNotice, type Notice } from '@/domain/notices';
import type { Task } from '@/domain/work/types';

const task = (over: Partial<Task> = {}) => ({ id: 't', title: 'Design', status: 'todo', date: null, endDate: null, priority: null, assigneeUids: ['sara'], createdByUid: null, updatedByUid: null, ...over }) as unknown as Task;

describe('task notices', () => {
  const nothing = taskMarks([]);
  it('tell a guest of a task Hamed gave them, and nothing on a first run', () => {
    expect(taskNotices(null, [task()], 'sara')).toEqual([]);
    expect(taskNotices(nothing, [task()], 'sara')).toMatchObject([{ key: 'task-new:t', body: 'Design' }]);
    expect(taskNotices(nothing, [task({ createdByUid: 'sara' })], 'sara')).toEqual([]);
    expect(taskNotices(nothing, [task()], 'omar')).toEqual([]);
  });

  it('tell of a change made by someone else only', () => {
    const before = taskMarks([task()]);
    expect(taskNotices(before, [task({ status: 'done' })], 'sara')).toHaveLength(1);
    expect(taskNotices(before, [task({ status: 'done', updatedByUid: 'sara' })], 'sara')).toEqual([]);
    expect(taskNotices(before, [task({ status: 'done', updatedByUid: 'sara' })], 'owner')).toHaveLength(1);
    expect(taskNotices(before, [task({ status: 'done' })], 'owner')).toEqual([]);
    expect(taskNotices(before, [task()], 'sara')).toEqual([]);
  });
});

describe('water', () => {
  const day = (hour: number, minute = 0) => new Date(2026, 11, 23, hour, minute);
  const base = { phase: { open: true, late: false }, fajr: day(5).getTime(), maghrib: day(17).getTime(), goal: 12, glasses: 3, lastAt: 0 };
  it('is asked for hourly, from two hours after Fajr to Maghrib, until the goal', () => {
    expect(waterNotice({ ...base, now: day(6, 59) })).toBeNull();
    expect(waterNotice({ ...base, now: day(7) })?.body).toBe('3 of 12 glasses today');
    expect(waterNotice({ ...base, now: day(10), lastAt: day(9, 30).getTime() })).toBeNull();
    expect(waterNotice({ ...base, now: day(17) })).toBeNull();
    expect(waterNotice({ ...base, now: day(10), glasses: 12 })).toBeNull();
  });

  it('follows a fast: silent while water is shut, asked for through the open night', () => {
    expect(waterNotice({ ...base, phase: { open: false, late: false }, now: day(10) })).toBeNull();
    expect(waterNotice({ ...base, phase: { open: true, late: true }, now: day(17) })).not.toBeNull();
    expect(waterNotice({ ...base, phase: { open: true, late: true }, now: day(3) })).not.toBeNull();
  });

  const asked = day(9).getTime();
  const nag = (now: Date, glasses = 3, had: number | null = 3) => waterNag({ ...base, now, glasses, askedAt: asked, had });

  it('teases ten minutes after a reminder no glass answered, within that hour', () => {
    expect(nag(day(9, 9))).toBeNull();
    expect(nag(day(9, 10))?.kind).toBe('water');
    expect(nag(day(10))).toBeNull();
  });

  it('keeps quiet after a glass, or with no reminder to follow', () => {
    expect(nag(day(9, 15), 4)).toBeNull();
    expect(nag(day(9, 15), 3, null)).toBeNull();
  });

  it('is told once per reminder', () => {
    expect(nag(day(9, 10))?.key).toBe(nag(day(9, 40))?.key);
  });
});

describe('focus, money and subscriptions', () => {
  it('a focus event is news for two minutes', () => {
    const event = { id: 'e', type: 'focus_timer_up' as const, focusMinutes: 25, overtimeSeconds: 0, at: '2026-12-23T10:00:00Z' };
    expect(focusNotice(event, new Date('2026-12-23T10:01:00Z'))?.key).toBe('focus:e');
    expect(focusNotice(event, new Date('2026-12-23T10:03:00Z'))).toBeNull();
  });

  it('a new bank message says how much and where', () => {
    const items = [{ id: '1', text: 'تم إضافة تحويل لحظي لحسابكم رقم 1111 بمبلغ 40.00 جم من SARA ALI رقم مرجعي 100000000002 يوم 12-10 الساعة 16:08 للمزيد اتصل بـ 19623' }];
    expect(moneyNotices(new Set(), items, () => 'NBE')).toMatchObject([{ title: 'Money reached your account', body: 'EGP 40, NBE' }]);
    expect(moneyNotices(new Set(smsMarks(items)), items, () => 'NBE')).toEqual([]);
    expect(moneyNotices(null, items, () => 'NBE')).toEqual([]);
  });

  it('tells the same words again once the first was cleared, under its own key', () => {
    const again = [{ id: '2', text: 'تم إضافة تحويل لحظي لحسابكم رقم 1111 بمبلغ 40.00 جم من SARA ALI رقم مرجعي 100000000002 يوم 12-10 الساعة 16:08 للمزيد اتصل بـ 19623' }];
    expect(moneyNotices(new Set(smsMarks([])), again, () => 'NBE')).toMatchObject([{ key: 'money:2' }]);
  });

  it('a subscription is told on its day, from its reminder time', () => {
    const sub = { id: 's', name: 'Music', cost: 90, renewalDay: 23, reminderTime: '09:00', bank: 'cib', intervalMonths: 1 };
    expect(subscriptionNotices([sub], new Date(2026, 11, 23, 8, 59))).toEqual([]);
    expect(subscriptionNotices([sub], new Date(2026, 11, 23, 15, 0))).toMatchObject([{ title: 'Music renews today' }]);
    expect(subscriptionNotices([sub], new Date(2026, 11, 24, 15, 0))).toEqual([]);
  });
});

describe('a notification that was dealt with', () => {
  const notice = (over: Partial<Notice>): Notice => ({ key: 'k', kind: 'tasks', title: 't', body: 'b', to: 'work/tasks', ...over });

  it('is one whose page was visited', () => {
    expect(visited(notice({}), '/work/tasks')).toBe(true);
    expect(visited(notice({}), '/work')).toBe(false);
  });

  it('is a bank message no longer waiting', () => {
    const money = notice({ kind: 'money', key: 'money:a', to: 'finance' });
    expect(bankDealtWith(money, [{ id: 'a', text: 'x' }] as never)).toBe(false);
    expect(bankDealtWith(money, [])).toBe(true);
  });

  it('is about a task you changed yourself', () => {
    const before = taskMarks([task()]);
    expect([...tasksActedOn(before, [task({ status: 'done' })], 'owner')]).toEqual(['t']);
    expect(tasksActedOn(before, [task({ status: 'done', updatedByUid: 'sara' })], 'owner').size).toBe(0);
    expect(noticeTask(notice({ key: 'task-change:t:x' }))).toBe('t');
  });
});
