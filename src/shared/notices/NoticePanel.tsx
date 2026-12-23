import React, { useState } from 'react';
import { useNotices, type ToldNotice } from '@/lib/noticeStore';
import { locale } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import { NOTICE_ICON } from '@/shared/notices/noticeIcons';

const when = (at: number) => new Date(at).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });

/** One notification: its kind's mark, what it says, and when; tinted while it hadn't been read on opening. */
const Line: React.FC<{ notice: ToldNotice; fresh: boolean; onGo: (to: string) => void }> = ({ notice, fresh, onGo }) => {
  const Mark = NOTICE_ICON[notice.kind];
  return (
    <li>
      <button type="button" onClick={() => onGo(notice.to)} // audit-disable-line raw-element — a whole row that is pressed
        className="w-full flex items-start gap-3 px-4 py-3 text-start cursor-pointer transition-colors hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05] outline-none">
        <span className={`shrink-0 grid place-items-center w-9 h-9 rounded-full ${fresh ? 'bg-sepia text-white' : 'bg-ink/[0.07] text-ink-mute'}`}><Mark size={16} /></span>
        <span className="min-w-0 flex-1 flex flex-col gap-0.5">
          <span className="flex items-baseline justify-between gap-3">
            <span dir="auto" className="min-w-0 truncate text-[14px] font-bold text-ink">{notice.title}</span>
            <time className="shrink-0 text-[12px] text-ink-faint">{when(notice.at)}</time>
          </span>
          <span dir="auto" className="line-clamp-2 text-[14px] text-ink-mute">{notice.body}</span>
        </span>
      </button>
    </li>
  );
};

/** The list of what Haus has said lately, newest first; what it may say is in the settings. */
export const NoticePanel: React.FC<{ onGo: (to: string) => void }> = ({ onGo }) => {
  const { list } = useNotices();
  // What was unread when the list opened stays marked while it is open.
  const [fresh] = useState(() => new Set(list.filter((n) => !n.read).map((n) => n.key)));
  return (
    <div className="flex flex-col font-sans-main">
      {list.length ? (
        <ul className="flex flex-col divide-y divide-ink/10 border-y border-ink/10 max-h-[min(360px,50dvh)] overflow-y-auto overscroll-contain">
          {list.map((n) => <Line key={n.key} notice={n} fresh={fresh.has(n.key)} onGo={onGo} />)}
        </ul>
      ) : <p className="border-y border-ink/10 px-4 py-10 text-center text-[14px] text-ink-mute">{tr('Nothing yet')}</p>}
      <button type="button" onClick={() => onGo('settings/notifications')} // audit-disable-line raw-element — the list's last line
        className="h-12 text-[14px] font-bold text-ink-mute cursor-pointer transition-colors hover:text-ink hover:bg-ink/[0.05]">{tr('Notification settings')}</button>
    </div>
  );
};
