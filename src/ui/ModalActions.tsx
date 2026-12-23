import React from 'react';

/** A dialog's last row: its buttons, at the end, pushing one another as they are pressed. */
export const ModalActions: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="spring-group flex gap-3 justify-end pt-2">{children}</div>
);
