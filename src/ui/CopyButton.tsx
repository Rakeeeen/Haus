import React, { useState } from 'react';
import { Button } from '@/ui/Button';

/** A button that puts `text` on the clipboard and then says it has. */
export const CopyButton: React.FC<{ text: string; label: string; copiedLabel: string; small?: boolean }> = ({ text, label, copiedLabel, small = false }) => {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = () => void navigator.clipboard.writeText(text).then(() => setCopied(text));
  return <Button tone="outline" size={small ? 'sm' : 'md'} className={small ? 'shrink-0' : 'w-full'} onClick={copy}>{copied === text ? copiedLabel : label}</Button>;
};
