import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { BANK_LABELS } from '@/features/finance/components/visuals';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePomodoro } from '@/data/usePomodoro';
import { usePrayer } from '@/data/usePrayer';
import { currentDayRole } from '@/data/dataScope';
import { useWaterTally } from '@/data/useWaterTally';
import { useSmsInbox } from '@/data/useSmsInbox';
import { useWork } from '@/data/useWork';
import { getDayMoments } from '@/domain/devotion/prayer';
import type { Subscription } from '@/domain/finance/types';
import type { FocusNotification } from '@/domain/focus/session';
import { bankDealtWith, focusNotice, moneyNotices, noticeTask, smsMarks, subscriptionNotices, taskMarks, tasksActedOn, taskNotices, visited, waterNag, waterNotice, type Notice } from '@/domain/notices';
import { WATER_GOAL } from '@/domain/water';
import { markRead, readMemory, tell, useNotices, writeMemory } from '@/lib/noticeStore';
import { playNotice } from '@/lib/sound';
import { showSystemBanner } from '@/lib/systemNotify';
import { trStored } from '@/lib/i18n';
import { useNow } from '@/ui/useNow';

/** Keeps what is new, sounds once for the lot, and shows the computer's banners. */
function deliver(notices: readonly Notice[]) {
  const fresh = tell(notices);
  if (!fresh.length) return;
  playNotice();
  fresh.slice(0, 3).forEach((n) => showSystemBanner(n.title, n.body));
}

/** Tasks, the focus timer and the water: what everyone in Haus hears about. Only Hamed is teased about his water. */
const CommonNotices: React.FC<{ teased: boolean }> = ({ teased }) => {
  const now = useNow();
  const work = useWork();
  const { times } = usePrayer();
  const [focus] = useFirebaseSync<FocusNotification | null>('focus_notification', null);
  const water = useWaterTally(currentDayRole(), times, now);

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

  // A glass drunk answers the reminder, wherever it was counted.
  const drunk = useRef<number | null>(null);
  useEffect(() => {
    if (!water.ready) return;
    if (drunk.current !== null && water.shown > drunk.current) markRead((n) => n.kind === 'water');
    drunk.current = water.shown;
  }, [water.shown, water.ready]);

  useEffect(() => {
    if (!water.ready || !times?.Fajr) return;
    const { fajr, maghrib } = getDayMoments(times, now);
    const state = { now, phase: water.phase, fajr, maghrib, glasses: water.shown, goal: WATER_GOAL };
    const askedAt = readMemory<number>('waterAt') ?? 0;
    const notice = waterNotice({ ...state, lastAt: askedAt });
    if (notice) {
      writeMemory('waterAt', now.getTime());
      writeMemory('waterHad', water.shown);
      deliver([notice]);
      return;
    }
    const nag = teased ? waterNag({ ...state, askedAt, had: readMemory<number>('waterHad') }) : null;
    if (nag) deliver([nag]);
  }, [now, times, water.shown, water.ready, water.phase.open, teased]);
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
    <CommonNotices teased={isOwner} />
    {isOwner && <OwnerNotices />}
    <VisitedNotices />
    <FocusAnswered />
  </>
);
