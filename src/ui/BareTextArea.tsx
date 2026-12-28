import React from 'react';

/** Writing straight on the page: a text field with no box of its own, one line tall until its place makes it taller. */
export const BareTextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className = '', ...props }) => (
  <textarea rows={1} {...props} className={`resize-none overflow-hidden bg-transparent outline-none ${className}`} />
);
