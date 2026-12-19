import React from 'react';

/** What went wrong signing in, in a red box over the button that tries again. Nothing when there is nothing to say. */
export const AuthError: React.FC<{ message: string }> = ({ message }) => (
  message ? <div role="alert" className="bg-rust/10 border border-rust text-rust text-[12px] font-black px-4 py-3 mb-8 rounded-box">{message}</div> : null
);
