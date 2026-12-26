import React from 'react';
import { LIST_ROW } from '@/ui/menuStyle';

/** A line of content that can be pressed: what someone wrote stays as written (no capitals, no tracking), in a round line. */
export const ListRow: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ className = '', type = 'button', ...props }) => (
  <button type={type} {...props} className={`${LIST_ROW} flex items-center gap-3 font-sans-main cursor-pointer ${className}`} />
);
