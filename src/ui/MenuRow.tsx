import React from 'react';
import { MENU_ROW, MENU_TONE } from '@/ui/menuStyle';

/** One line of a list inside a menu, in the dropdowns' dress: an icon and its words. `active` is the one in use now. */
export const MenuRow: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }> = ({ active, type = 'button', className = '', ...props }) => (
  <button type={type} aria-pressed={active} {...props} className={`${MENU_ROW} !justify-start !gap-3 shrink-0 ${MENU_TONE.plain} ${active ? 'bg-ink/10' : ''} ${className}`} />
);
