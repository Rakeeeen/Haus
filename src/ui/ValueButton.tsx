import React from 'react';

/** A number inside a sentence that is changed by pressing it: in the mark's colour, nothing drawn under it. */
export const ValueButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ className = '', type = 'button', ...props }) => (
  <button type={type} {...props} className={`font-mono-main font-bold text-sepia-mark cursor-pointer transition-opacity hover:opacity-70 ${className}`} />
);
