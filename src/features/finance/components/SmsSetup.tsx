import React, { useState } from 'react';
import { SMS_INBOX_URL, useSmsKey } from '@/data/useSmsInbox';
import { ActionButton } from '@/features/finance/components/ActionButton';
import { captionLabel } from '@/features/finance/components/labels';

const CopyRow: React.FC<{ label: string; value: string; shown?: string }> = ({ label, value, shown = value }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className={captionLabel}>{label}</p>
        <p dir="auto" className="mt-1 break-all font-mono-main text-[11px] text-ink">{shown}</p>
      </div>
      <ActionButton onClick={copy} disabled={!value} aria-label={`Copy ${label}`}>{copied ? 'Copied' : 'Copy'}</ActionButton>
    </div>
  );
};

const Details: React.FC = () => {
  const key = useSmsKey();
  return (
    <div className="flex flex-col gap-4 border-t border-ink/12 pt-4">
      <CopyRow label="Address" value={SMS_INBOX_URL} />
      {/* Shown only in part: whoever holds it can add a message to this list (and nothing else). */}
      <CopyRow label="Key" value={key} shown={key ? `${key.slice(0, 6)}••••••` : 'Making one…'} />
    </div>
  );
};

/** The two things the iPhone's Shortcut needs, to copy; folded away once it is set up. */
export const SmsSetup: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <div className="card mt-6 flex flex-col gap-4 px-5 py-5 sm:px-8 sm:py-6">
      <div className="flex items-center justify-between gap-4">
        <p className="font-sans-main text-[13px] font-black uppercase tracking-widest text-ink">iPhone Shortcut</p>
        <ActionButton onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? 'Hide' : 'Show'}</ActionButton>
      </div>
      {open && <Details />}
    </div>
  );
};
