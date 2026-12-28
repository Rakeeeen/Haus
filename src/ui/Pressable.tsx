import React from 'react';

/** A thing that is pressed and looks like what it holds: a row, a tile, a drawing. (A button that looks like one is `Button`.) */
export const Pressable = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className = '', type = 'button', ...props }, ref) => <button ref={ref} type={type} {...props} className={`cursor-pointer text-start disabled:cursor-default ${className}`} />,
);
Pressable.displayName = 'Pressable';
