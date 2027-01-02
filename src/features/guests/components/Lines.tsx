import React from 'react';
import { ListRow } from '@/ui/ListRow';

export interface Line {
  key: string; title: string;
  /** A quiet line under the title; in red when `late`. */
  under?: string; late?: boolean;
  note?: string; figure?: string; onOpen?: () => void;
}

/** A list of lines: a title (with a quiet line under it), a note, a figure. One that opens is a button. */
export const Lines: React.FC<{ lines: readonly Line[]; empty: string }> = ({ lines, empty }) => (
  lines.length === 0 ? <p className="text-[14px] text-ink-mute">{empty}</p> : (
    <ul className="flex flex-col gap-1 -mx-3">
      {lines.map((line) => (
        <li key={line.key}>
          <ListRow disabled={!line.onOpen} onClick={line.onOpen} className="!rounded-box !px-3 !py-2.5 disabled:hover:!bg-transparent disabled:!cursor-default">
            <span className="min-w-0 flex-1 flex flex-col text-start">
              <span dir="auto" className="truncate max-sm:whitespace-normal max-sm:break-words text-[16px] font-semibold leading-relaxed text-ink">{line.title}</span>
              {line.under && <span dir="auto" className={`truncate text-[12px] ${line.late ? 'text-rust' : 'text-ink-mute'}`}>{line.under}</span>}
            </span>
            {line.note && <span className="shrink-0 text-[14px] text-ink-mute">{line.note}</span>}
            {line.figure && <span className="shrink-0 min-w-20 text-end font-mono-main text-[14px] text-ink tabular-nums">{line.figure}</span>}
          </ListRow>
        </li>
      ))}
    </ul>
  )
);
