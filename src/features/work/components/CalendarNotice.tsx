import React from 'react';
import { useBlocks } from '@/data/useBlocks';
import { isCalendarStale } from '@/domain/work/blocks';

/** Says so when the blocks on screen may be old: the bot reads the calendar at least hourly while the Mac is on. */
export const CalendarNotice: React.FC<{ isOwner: boolean }> = ({ isOwner }) => {
  const { calendar } = useBlocks(isOwner);
  if (!calendar.fetchedAt || !isCalendarStale(calendar.fetchedAt)) return null;
  const when = new Date(calendar.fetchedAt).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  return <p className="font-mono-main text-[12px] text-rust">Calendar last read {when}. Check that the Mac and the bot are on.</p>;
};
