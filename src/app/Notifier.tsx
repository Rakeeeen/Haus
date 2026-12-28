import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { BANK_LABELS } from '@/features/finance/components/visuals';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePomodoro } from '@/data/usePomodoro';
import { useSmsInbox } from '@/data/useSmsInbox';
import { useWork } from '@/data/useWork';
import type { Subscription } from '@/domain/finance/types';
import type { FocusNotification } from '@/domain/focus/session';
import { bankDealtWith, focusNotice, moneyNotices, noticeTask, smsMarks, subscriptionNotices, taskMarks, tasksActedOn, taskNotices, visited } from '@/domain/notices';
import { deliver } from '@/app/deliverNotices';
import { WaterNotices } from '@/app/WaterNotices';
import { markRead, readMemory, useNotices, writeMemory } from '@/lib/noticeStore';
import { trStored } from '@/lib/i18n';
import { useNow } from '@/ui/useNow';

/** Tasks and the focus timer: what everyone in Haus hears about, beside their water (WaterNotices). */
const CommonNotices: React.FC = () => {
  const work = useWork();
  const [focus] = useFirebaseSync<FocusNotification | null>('focus_notification', null);

  useEffect(() => {
    if (!work.ready) return;
    const before = readMemory<Record<string, string>>('tasks');
    const acted = tasksActedOn(before, work.tasks, work.me);
    markRead((n) => acted.has(noticeTask(n) ?? ''));
    deliver(taskNotices(before, work.tasks, work.me));
    writeMemory('tasks', taskMarks(work.tasks));
  }, [work.ready, work.tasks, work.me]);

  useEffect(() => {
    const notice = focusNotice(focus, new Date());
    if (notice) deliver([notice]);
  }, [focus]);
  return null;
};

/** Money in and out (the phone's bank messages) and subscriptions due: Hamed's alone. */
const OwnerNotices: React.FC = () => {
  const now = useNow();
  const inbox = useSmsInbox();
  const [subscriptions] = useFirebaseSync<Subscription[]>('finance_subscriptions', []);

  useEffect(() => {
    if (!inbox.ready) return;
    const seen = readMemory<string[]>('sms');
    markRead((n) => bankDealtWith(n, inbox.items));
    deliver(moneyNotices(seen && new Set(seen), inbox.items, (bank) => trStored(BANK_LABELS[bank])));
    writeMemory('sms', smsMarks(inbox.items));
  }, [inbox.ready, inbox.items]);

  useEffect(() => { deliver(subscriptionNotices(subscriptions, now)); }, [subscriptions, now]);
  return null;
};

/** Being where a notification points answers it: nothing to open in the bell. */
const VisitedNotices: React.FC = () => {
  const { pathname } = useLocation();
  const { list } = useNotices();
  useEffect(() => { markRead((n) => visited(n, pathname)); }, [pathname, list]);
  return null;
};

/** How long a focus notice is news before starting something counts as having answered it. */
const SEEN_MS = 3000;

/** Starting a session or a break answers what the timer said before it. */
const FocusAnswered: React.FC = () => {
  const { running, mode } = usePomodoro();
  const was = useRef({ running, mode });
  useEffect(() => {
    const started = running && (!was.current.running || was.current.mode !== mode);
    was.current = { running, mode };
    if (started) markRead((n) => n.kind === 'focus' && Date.now() - n.at > SEEN_MS);
  }, [running, mode]);
  return null;
};

/** Watches for what is worth telling while Haus is open, and for what has been seen to (domain/notices.ts holds the rules). */
export const Notifier: React.FC<{ isOwner: boolean }> = ({ isOwner }) => (
  <>
    <CommonNotices />
    <WaterNotices teased={isOwner} />
    {isOwner && <OwnerNotices />}
    <VisitedNotices />
    <FocusAnswered />
  </>
);
