import React, { useRef } from 'react';
import { useDismiss } from '@/ui/useDismiss';
import { LIST_PANEL } from '@/ui/menuStyle';
import { tr } from '@/lib/i18n';

/** The icons a page can take: a short, useful set rather than every emoji there is. */
const ICONS = [
  '📄', '📝', '📌', '📎', '📚', '📖', '🗂️', '📁', '📊', '📈', '🧭', '🎯',
  '✅', '💡', '🧠', '🔍', '🛠️', '⚙️', '🧪', '🚀', '🏁', '⭐', '🔥', '💼',
  '💰', '🏠', '🌱', '☕', '🎨', '🎬', '🎵', '📷', '✈️', '🗺️', '🕌', '🤝',
  '💬', '📣', '❓', '❗', '🔒', '🗓️', '⏰', '🧩', '🏗️', '🧾', '❤️', '🌙',
] as const;

/** The grid an icon is picked from, under what opened it; "Remove" takes the page's icon away. Closes on a click outside or Escape. */
export const IconPicker: React.FC<{ value: string; onPick: (icon: string) => void; onClose: () => void }> = ({ value, onPick, onClose }) => {
  const root = useRef<HTMLDivElement>(null);
  useDismiss(true, onClose, [root]);
  const pick = (icon: string) => { onPick(icon); onClose(); };
  return (
    <div ref={root} role="dialog" aria-label={tr('Page icon')} className={`absolute top-full start-0 mt-2 z-40 w-[332px] max-w-[calc(100vw-48px)] ${LIST_PANEL} shadow-[0_16px_40px_rgba(0,0,0,0.2)] !p-3`}>
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="font-sans-main text-[14px] font-semibold text-ink-mute">{tr('Page icon')}</span>
        {value && <button type="button" onClick={() => pick('')} className="font-sans-main text-[14px] text-ink-mute hover:text-ink rounded-[8px] px-2 py-1 hover:bg-ink/6">{tr('Remove')}</button>}
      </div>
      <div className="grid grid-cols-8 gap-0.5">
        {ICONS.map((icon) => (
          <button
            key={icon} type="button" onClick={() => pick(icon)} aria-label={icon} aria-pressed={icon === value}
            className={`h-9 rounded-[8px] text-[22px] leading-none transition-colors hover:bg-ink/8 ${icon === value ? 'bg-ink/10' : ''}`}
          >{icon}</button>
        ))}
      </div>
    </div>
  );
};
