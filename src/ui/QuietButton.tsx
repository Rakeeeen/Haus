import React from 'react';

/** A line that offers something without asking for attention ("Add icon", "Add a comment"): a small icon and words in faded ink. */
export const QuietButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ className = '', type = 'button', ...props }) => (
  <button
    type={type}
    {...props}
    className={`self-start flex items-center gap-2 h-8 px-2 rounded-[8px] font-sans-main text-[14px] text-ink-mute cursor-pointer transition-colors hover:bg-ink/6 hover:text-ink ${className}`}
  />
);
