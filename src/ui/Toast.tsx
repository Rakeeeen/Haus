import React from 'react';
import { motion } from 'framer-motion';
import { SPRING } from '@/ui/springPose';

/**
 * The small card that rises at the bottom for a moment: an icon (hand-drawn, with its own little motion), a heading, what it is
 * about, and — where there is one — a button. A thin line along its foot runs down with the time it has left. The caller puts it
 * in an AnimatePresence and keys it, so a new one replaces the old. `corner` is for news that comes by itself (a
 * notification): on a wide screen it stands in the corner, on a phone above the place the others take, so neither covers one.
 */
export const Toast: React.FC<{
  icon: React.ReactNode;
  caption?: string;
  text: string;
  /** A second, quieter line. */
  note?: string;
  corner?: boolean;
  /** While the pointer or focus is on it, and after. */
  onHold?: () => void;
  onRelease?: () => void;
  /** Dimmed, for "nothing to do" and failures. */
  dim?: boolean;
  action?: { label: string; hint?: string; onClick: () => void };
  /** A quiet second button, to say no. */
  dismiss?: { label: string; onClick: () => void };
  /** How long it stays, for the line along its foot; omit for none. */
  ms?: number;
  /** A line that fills over `ms` while `on` (keys being held), and empties when let go. */
  fill?: { on: boolean; ms: number };
}> = ({ icon, caption, text, note, corner = false, onHold, onRelease, dim = false, action, dismiss, ms, fill }) => (
  <div className={`fixed inset-x-0 z-[10001] flex justify-center px-4 pointer-events-none ${corner ? 'bottom-[calc(max(24px,env(safe-area-inset-bottom))+88px)] sm:bottom-6 sm:justify-end sm:px-6' : 'bottom-[max(24px,env(safe-area-inset-bottom))]'}`}>
    <motion.div
      role="status"
      onPointerEnter={onHold}
      onPointerLeave={onRelease}
      onFocus={onHold}
      onBlur={onRelease}
      initial={{ opacity: 0, y: 28, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] } }}
      transition={{ ...SPRING, opacity: { duration: 0.18 } }}
      className="pointer-events-auto relative flex items-center gap-3.5 min-w-[260px] max-w-[min(92vw,440px)] ps-2.5 pe-5 py-2.5 rounded-lg bg-paper-dark border border-ink/14 text-ink shadow-[0_18px_48px_rgba(0,0,0,0.22),0_2px_6px_rgba(0,0,0,0.08)] overflow-hidden"
    >
      <span className="shrink-0 grid place-items-center w-12 h-12 rounded-md bg-ink/5">{icon}</span>
      <span className="min-w-0 flex-1">
        {caption && <span className="block font-mono-main text-[10px] font-bold uppercase tracking-[0.22em] text-ink-mute">{caption}</span>}
        {/* A question (there is a no to it) is read whole; a passing word keeps to its line. */}
        <span dir="auto" className={`block font-sans-main text-[16px] font-semibold leading-snug ${dismiss ? '' : 'truncate'} ${dim ? 'text-ink-mute' : ''}`}>{text}</span>
        {note && <span dir="auto" className="block truncate font-sans-main text-[14px] text-ink-mute">{note}</span>}
      </span>
      {dismiss && (
        <button type="button" onClick={dismiss.onClick} className="shrink-0 rounded-md px-2 py-2 font-mono-main text-[12px] font-bold uppercase tracking-[0.18em] text-ink-mute hover:text-ink transition-colors cursor-pointer">
          {dismiss.label}
        </button>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0 -me-2 rounded-md px-4 py-2 font-mono-main text-[12px] font-bold uppercase tracking-[0.18em] bg-ink text-paper hover:opacity-85 transition-opacity cursor-pointer"
        >
          {action.label}{action.hint && <span className="ms-2 opacity-50 normal-case tracking-normal font-medium">{action.hint}</span>}
        </button>
      )}
      {fill && (
        <motion.span
          aria-hidden
          initial={{ scaleX: 0 }}
          animate={{ scaleX: fill.on ? 1 : 0 }}
          transition={fill.on ? { duration: fill.ms / 1000, ease: 'linear' } : { duration: 0.25, ease: 'easeOut' }}
          className="absolute start-0 end-0 bottom-0 h-[3px] bg-ink origin-left rtl:origin-right"
        />
      )}
      {ms !== undefined && (
        <motion.span
          aria-hidden
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: ms / 1000, ease: 'linear' }}
          className="absolute start-0 end-0 bottom-0 h-[2px] bg-ink/20 origin-left rtl:origin-right"
        />
      )}
    </motion.div>
  </div>
);

/** An icon that swings into place when it appears — back for undo (`from` negative), forward for redo — on the system's spring. */
export const SwingIn: React.FC<{ from: number; children: React.ReactNode }> = ({ from, children }) => (
  <motion.span
    initial={{ rotate: from, scale: 0.7, opacity: 0 }}
    animate={{ rotate: 0, scale: 1, opacity: 1 }}
    transition={{ type: 'spring', stiffness: 260, damping: 15, mass: 0.9, opacity: { duration: 0.15 } }}
    className="grid place-items-center"
  >
    {children}
  </motion.span>
);
