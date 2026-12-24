import React from 'react';
import { IconBranch } from '@/ui/icons';

/** A card of settings that belong together, its rows parted by hairlines, with a quiet name over it. */
export const SettingGroup: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="flex flex-col gap-2">
    {title && <h3 className="px-4 text-[12px] font-bold text-ink-mute">{title}</h3>}
    <div className="flex flex-col divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-ink/[0.03]">{children}</div>
  </section>
);

/**
 * One setting: its mark, what it is (and a line about it), and its control; a wide control goes underneath on a phone.
 * A `nested` one hangs under the row above it, led by a branch arrow.
 */
export const SettingRow: React.FC<{ label: string; hint?: React.ReactNode; icon?: React.ReactNode; nested?: boolean; children?: React.ReactNode }> = ({ label, hint, icon, nested, children }) => (
  <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 min-h-14 px-4 py-3 ${nested ? 'ps-8' : ''}`}>
    {nested && <span aria-hidden className="shrink-0 grid place-items-center w-9 h-9 text-ink-mute rtl:-scale-x-100"><IconBranch size={20} /></span>}
    {icon && <span className="shrink-0 grid place-items-center w-9 h-9 rounded-full bg-ink/[0.07] text-ink-soft">{icon}</span>}
    <div className="min-w-0 flex-1 basis-40">
      <p className="text-[14px] font-bold text-ink">{label}</p>
      {hint && <p className="text-[12px] text-ink-mute">{hint}</p>}
    </div>
    {children && <div className="shrink-0 max-w-full ms-auto">{children}</div>}
  </div>
);
